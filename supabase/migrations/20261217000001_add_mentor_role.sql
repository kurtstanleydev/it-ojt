-- ============================================================================
-- Additive Migration: Add 'mentor' Workspace Role & Reviewer Permissions
-- 1. Expand public.profiles.role CHECK constraint to ('admin', 'mentor', 'member')
-- 2. Add private.is_workspace_reviewer() helper (admin + mentor)
-- 3. Grant reviewer RLS/trigger access for photo approval, intern PDF reads,
--    intern-scoped share links, and 'admins' (Mentors & Admins) feed posts.
-- 4. Keep workspace_settings, workspace_audit_logs, member admin mutations,
--    feed pinning/moderation, and document deletion strictly admin-only.
-- Zero anon table grants or policies.
-- ============================================================================

-- 1. Expand profiles.role CHECK constraint safely (idempotent)
do $$
declare
  v_constraint record;
begin
  for v_constraint in
    select conname
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%role%'
  loop
    execute format('alter table public.profiles drop constraint if exists %I', v_constraint.conname);
  end loop;
end
$$;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('admin', 'mentor', 'member'));

-- 2. Zero-recursion reviewer helper (admin + mentor)
create or replace function private.is_workspace_reviewer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role in ('admin', 'mentor')
  );
$$;

revoke all on function private.is_workspace_reviewer() from public, anon;
grant execute on function private.is_workspace_reviewer() to authenticated;

-- 3. Photo approval triggers & RLS (reviewers = admin + mentor)
create or replace function private.enforce_photo_approval_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('postgres', 'service_role', 'supabase_admin') then
    return new;
  end if;

  if (select private.is_workspace_reviewer()) then
    new.status := 'approved';
    new.reviewed_by := (select auth.uid());
    new.reviewed_at := now();
    new.review_note := '';
  else
    new.status := 'pending';
    new.reviewed_by := null;
    new.reviewed_at := null;
    new.review_note := '';
  end if;

  return new;
end;
$$;

create or replace function private.enforce_photo_approval_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('postgres', 'service_role', 'supabase_admin') then
    return new;
  end if;

  if (select private.is_workspace_reviewer()) then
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

  -- Non-reviewer owner may resubmit a rejected photo back to pending after editing.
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
    raise exception 'Only workspace admins and mentors can change photo approval status'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop policy if exists "photos_select_members" on public.photos;
create policy "photos_select_members"
  on public.photos
  for select
  to authenticated
  using (
    (select private.is_workspace_member())
    and (
      status = 'approved'
      or (select auth.uid()) = user_id
      or (select private.is_workspace_reviewer())
    )
  );

drop policy if exists "photos_update_admin_review" on public.photos;
create policy "photos_update_admin_review"
  on public.photos
  for update
  to authenticated
  using ((select private.is_workspace_reviewer()))
  with check ((select private.is_workspace_reviewer()));

-- 4. OJT documents: reviewers (admins & mentors) can view/download intern PDFs; delete remains own-or-admin
drop policy if exists "ojt_documents_select_own_or_admin" on public.ojt_documents;
create policy "ojt_documents_select_own_or_admin"
  on public.ojt_documents
  for select
  to authenticated
  using (
    (select private.is_workspace_member())
    and (
      (select auth.uid()) = user_id
      or (select private.is_workspace_reviewer())
    )
  );

-- 5. Share links: reviewers can inspect and create intern-scoped links; revoke/delete remains own-or-admin
drop policy if exists "share_links_select_owner_or_admin" on public.share_links;
create policy "share_links_select_owner_or_admin"
  on public.share_links
  for select
  to authenticated
  using (
    (select private.is_workspace_member())
    and (
      (select auth.uid()) = created_by
      or (select private.is_workspace_reviewer())
    )
  );

drop policy if exists "share_links_insert_members" on public.share_links;
create policy "share_links_insert_members"
  on public.share_links
  for insert
  to authenticated
  with check (
    (select private.is_workspace_member())
    and (select auth.uid()) = created_by
    and (
      scope_type = 'team'
      or target_user_id = (select auth.uid())
      or (select private.is_workspace_reviewer())
    )
  );

-- 6. Team Feed: 'admins' visibility covers Mentors & Admins (reviewers); pinning & cross-user delete remain admin-only
create or replace function private.can_view_feed_post(target_post_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.feed_posts p
    where p.id = target_post_id
      and (select private.is_workspace_member())
      and (
        p.visibility = 'team'
        or p.user_id = (select auth.uid())
        or (p.visibility = 'admins' and (select private.is_workspace_reviewer()))
      )
  );
$$;

revoke all on function private.can_view_feed_post(uuid) from public, anon;
grant execute on function private.can_view_feed_post(uuid) to authenticated;

drop policy if exists "feed_posts_select_members" on public.feed_posts;
create policy "feed_posts_select_members"
  on public.feed_posts
  for select
  to authenticated
  using (
    (select private.is_workspace_member())
    and (
      visibility = 'team'
      or (select auth.uid()) = user_id
      or (visibility = 'admins' and (select private.is_workspace_reviewer()))
    )
  );

-- Refresh PostgREST schema cache
notify pgrst, 'reload schema';
