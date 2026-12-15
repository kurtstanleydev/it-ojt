-- ============================================================================
-- Production Hardening & Atomic Guards (Additive Migration)
-- 1. Fix photo approval trigger when admin reverts a photo back to 'pending'
-- 2. Tighten ojt_documents INSERT RLS key regex (blocks '..' / path traversal)
-- 3. Fix check_rate_limit concurrent DELETE deadlock (SKIP LOCKED bounded prune)
-- 4. Atomic last-admin guard trigger on public.profiles (prevents 0-admin race)
-- 5. Atomic JSONB merge RPC for profiles.ui_preferences (prevents lost updates)
-- ============================================================================

-- 1. Fix admin revert-to-pending clearing reviewed_by / reviewed_at / review_note
create or replace function private.enforce_photo_approval_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('postgres', 'service_role', 'supabase_admin') then
    return new;
  end if;

  if (select private.is_workspace_admin()) then
    if new.status is distinct from old.status then
      if new.status = 'pending' then
        new.reviewed_by := null;
        new.reviewed_at := null;
        new.review_note := '';
      else
        new.reviewed_by := (select auth.uid());
        new.reviewed_at := now();
        if new.status = 'approved' then
          new.review_note := '';
        end if;
      end if;
    end if;
    return new;
  end if;

  -- Non-admin owner may resubmit a rejected photo back to pending after editing.
  if old.status = 'rejected' and new.status = 'pending' then
    new.reviewed_by := null;
    new.reviewed_at := null;
    new.review_note := '';
    return new;
  end if;

  if new.status is distinct from old.status
     or new.reviewed_by is distinct from old.reviewed_by
     or new.reviewed_at is distinct from old.reviewed_at
     or new.review_note is distinct from old.review_note then
    raise exception 'Only workspace admins can change photo approval status'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

-- 2. Tighten ojt_documents INSERT RLS policy against '..' and non-UUID keys
drop policy if exists "ojt_documents_insert_own_prefix" on public.ojt_documents;
create policy "ojt_documents_insert_own_prefix"
  on public.ojt_documents
  for insert
  to authenticated
  with check (
    (select private.is_workspace_member())
    and (select auth.uid()) = user_id
    and storage_key ~ ('^docs/' || (select auth.uid())::text || '/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\.pdf$')
  );

-- 3. Deadlock-free distributed rate limit check (no DELETE on read-only checks;
--    bounded SKIP LOCKED prune on stale entries expired > 5 minutes)
create or replace function public.check_rate_limit(
  p_key text,
  p_window_seconds int,
  p_max_attempts int,
  p_increment boolean default true
)
returns table (blocked boolean, retry_after_seconds int)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_window interval := make_interval(secs => greatest(1, p_window_seconds));
  v_attempts int;
  v_reset_at timestamptz;
begin
  if not p_increment then
    select r.attempts, r.reset_at
      into v_attempts, v_reset_at
      from private.rate_limit_buckets r
     where r.bucket_key = p_key;

    if not found or v_reset_at <= v_now or v_attempts < p_max_attempts then
      return query select false, 0;
    else
      return query select true, greatest(1, ceil(extract(epoch from (v_reset_at - v_now)))::int);
    end if;
    return;
  end if;

  -- Bounded, lock-skipping stale prune avoids cross-key DELETE/UPSERT deadlocks.
  delete from private.rate_limit_buckets
  where ctid in (
    select ctid
      from private.rate_limit_buckets
     where reset_at <= v_now - interval '5 minutes'
       and bucket_key <> p_key
     limit 50
       for update skip locked
  );

  insert into private.rate_limit_buckets (bucket_key, attempts, reset_at)
  values (p_key, 1, v_now + v_window)
  on conflict (bucket_key) do update
  set
    attempts = case
      when private.rate_limit_buckets.reset_at <= v_now then 1
      else private.rate_limit_buckets.attempts + 1
    end,
    reset_at = case
      when private.rate_limit_buckets.reset_at <= v_now then v_now + v_window
      else private.rate_limit_buckets.reset_at
    end
  returning attempts, reset_at into v_attempts, v_reset_at;

  if v_attempts > p_max_attempts then
    return query select true, greatest(1, ceil(extract(epoch from (v_reset_at - v_now)))::int);
  else
    return query select false, 0;
  end if;
end;
$$;

revoke all on function public.check_rate_limit(text, int, int, boolean) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, int, int, boolean) to service_role;

-- 4. Atomic last-admin protection trigger on public.profiles (prevents concurrent
--    admin demotion/removal from leaving a workspace with 0 admins)
create or replace function private.enforce_last_workspace_admin()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_remaining_admins int;
begin
  if (tg_op = 'UPDATE' and old.role = 'admin' and new.role is distinct from 'admin')
     or (tg_op = 'DELETE' and old.role = 'admin') then
    perform pg_advisory_xact_lock(hashtext('it_ojt_profiles_admin_guard'));
    select count(*)
      into v_remaining_admins
      from public.profiles
     where role = 'admin'
       and id <> old.id;

    if v_remaining_admins = 0 then
      -- Allow deleting the sole remaining profile only when the workspace has no other members.
      if tg_op = 'DELETE' and not exists (
        select 1 from public.profiles where id <> old.id
      ) then
        return old;
      end if;
      raise exception 'Cannot demote or remove the last remaining workspace admin'
        using errcode = 'P0001';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_enforce_last_admin on public.profiles;
create trigger profiles_enforce_last_admin
  before update of role or delete on public.profiles
  for each row execute function private.enforce_last_workspace_admin();

-- 5. Atomic JSONB patch merge for profiles.ui_preferences (prevents concurrent
--    read-modify-write lost updates between theme, dock, notifications & world prefs)
create or replace function public.merge_user_ui_preferences(p_patch jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_updated jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_patch is null or jsonb_typeof(p_patch) <> 'object' then
    raise exception 'Invalid preferences patch' using errcode = '22023';
  end if;

  update public.profiles
     set ui_preferences = coalesce(ui_preferences, '{}'::jsonb) || p_patch
   where id = v_uid
  returning ui_preferences into v_updated;

  return coalesce(v_updated, '{}'::jsonb);
end;
$$;

revoke all on function public.merge_user_ui_preferences(jsonb) from public, anon;
grant execute on function public.merge_user_ui_preferences(jsonb) to authenticated;
