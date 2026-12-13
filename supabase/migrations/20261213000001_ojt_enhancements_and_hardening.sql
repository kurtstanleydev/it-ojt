-- Additive migration: OJT workflow enhancements, practicum metadata, weekly reflections,
-- PDF document attachments, admin audit logs, distributed rate limiting, and storage RPC.
-- Strictly additive & idempotent for live production. Zero anon table grants.

-- ============================================================================
-- 1. daily_logs: attendance / day status classification
-- ============================================================================
alter table public.daily_logs
  add column if not exists day_status text not null default 'regular';

alter table public.daily_logs
  drop constraint if exists daily_logs_day_status_check;

alter table public.daily_logs
  add constraint daily_logs_day_status_check
  check (day_status in ('regular', 'wfh', 'holiday', 'leave', 'absent', 'suspended'));

-- ============================================================================
-- 2. profiles: per-intern school / practicum metadata (NEVER grant UPDATE on role)
-- ============================================================================
alter table public.profiles
  add column if not exists school_name text not null default '',
  add column if not exists program_section text not null default '',
  add column if not exists student_id text not null default '',
  add column if not exists adviser_name text not null default '';

alter table public.profiles
  drop constraint if exists profiles_school_name_length,
  drop constraint if exists profiles_program_section_length,
  drop constraint if exists profiles_student_id_length,
  drop constraint if exists profiles_adviser_name_length;

alter table public.profiles
  add constraint profiles_school_name_length check (char_length(school_name) <= 120),
  add constraint profiles_program_section_length check (char_length(program_section) <= 80),
  add constraint profiles_student_id_length check (char_length(student_id) <= 40),
  add constraint profiles_adviser_name_length check (char_length(adviser_name) <= 100);

grant update (school_name, program_section, student_id, adviser_name)
  on public.profiles to authenticated;

-- ============================================================================
-- 3. weekly_reflections: per-intern weekly narrative / learning summary
-- ============================================================================
create table if not exists public.weekly_reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  iso_week_start date not null,
  key_learnings text not null default '' check (char_length(key_learnings) <= 3000),
  challenges text not null default '' check (char_length(challenges) <= 2000),
  next_steps text not null default '' check (char_length(next_steps) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint weekly_reflections_user_week_unique unique (user_id, iso_week_start)
);

create index if not exists weekly_reflections_user_week_desc_idx
  on public.weekly_reflections (user_id, iso_week_start desc);

drop trigger if exists weekly_reflections_set_updated_at on public.weekly_reflections;
create trigger weekly_reflections_set_updated_at
  before update on public.weekly_reflections
  for each row execute function private.set_updated_at();

revoke all on public.weekly_reflections from public, anon;
grant select, insert, update, delete on public.weekly_reflections to authenticated;

alter table public.weekly_reflections enable row level security;

drop policy if exists "weekly_reflections_select_members" on public.weekly_reflections;
create policy "weekly_reflections_select_members"
  on public.weekly_reflections
  for select
  to authenticated
  using ((select private.is_workspace_member()));

drop policy if exists "weekly_reflections_insert_own" on public.weekly_reflections;
create policy "weekly_reflections_insert_own"
  on public.weekly_reflections
  for insert
  to authenticated
  with check (
    (select private.is_workspace_member())
    and (select auth.uid()) = user_id
  );

drop policy if exists "weekly_reflections_update_own" on public.weekly_reflections;
create policy "weekly_reflections_update_own"
  on public.weekly_reflections
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "weekly_reflections_delete_own" on public.weekly_reflections;
create policy "weekly_reflections_delete_own"
  on public.weekly_reflections
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- 4. ojt_documents + private ojt-docs bucket (PDFs up to 10 MB)
-- ============================================================================
create table if not exists public.ojt_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  storage_key text not null unique,
  title text not null check (char_length(trim(title)) between 1 and 120),
  category text not null default 'other'
    check (category in ('dtr', 'certificate', 'endorsement', 'moa', 'evaluation', 'other')),
  file_name text not null check (char_length(trim(file_name)) between 1 and 180),
  size_bytes int not null check (size_bytes > 0 and size_bytes <= 10485760),
  mime_type text not null default 'application/pdf' check (mime_type = 'application/pdf'),
  created_at timestamptz not null default now()
);

create index if not exists ojt_documents_user_created_desc_idx
  on public.ojt_documents (user_id, created_at desc);

create or replace function private.prevent_doc_key_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.storage_key is distinct from old.storage_key
     and current_user not in ('postgres', 'service_role', 'supabase_admin') then
    raise exception 'Document storage keys are immutable after creation'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists ojt_documents_prevent_key_change on public.ojt_documents;
create trigger ojt_documents_prevent_key_change
  before update on public.ojt_documents
  for each row execute function private.prevent_doc_key_change();

revoke all on public.ojt_documents from public, anon;
grant select, insert, delete on public.ojt_documents to authenticated;

alter table public.ojt_documents enable row level security;

drop policy if exists "ojt_documents_select_own_or_admin" on public.ojt_documents;
create policy "ojt_documents_select_own_or_admin"
  on public.ojt_documents
  for select
  to authenticated
  using (
    (select private.is_workspace_member())
    and (
      (select auth.uid()) = user_id
      or (select private.is_workspace_admin())
    )
  );

drop policy if exists "ojt_documents_insert_own_prefix" on public.ojt_documents;
create policy "ojt_documents_insert_own_prefix"
  on public.ojt_documents
  for insert
  to authenticated
  with check (
    (select private.is_workspace_member())
    and (select auth.uid()) = user_id
    and storage_key like 'docs/' || (select auth.uid())::text || '/%'
  );

drop policy if exists "ojt_documents_delete_own_or_admin" on public.ojt_documents;
create policy "ojt_documents_delete_own_or_admin"
  on public.ojt_documents
  for delete
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.is_workspace_admin())
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ojt-docs', 'ojt-docs', false, 10485760, array['application/pdf'])
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- ============================================================================
-- 5. workspace_audit_logs: admin governance & destructive action trail
-- ============================================================================
create table if not exists public.workspace_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null check (char_length(trim(actor_name)) > 0),
  action text not null check (char_length(trim(action)) between 1 and 64),
  target_type text not null check (char_length(trim(target_type)) between 1 and 40),
  target_id text,
  target_label text not null default '' check (char_length(target_label) <= 160),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);

create index if not exists workspace_audit_logs_created_desc_idx
  on public.workspace_audit_logs (created_at desc);

revoke all on public.workspace_audit_logs from public, anon, authenticated;
grant select on public.workspace_audit_logs to authenticated;

alter table public.workspace_audit_logs enable row level security;

drop policy if exists "workspace_audit_logs_select_admins" on public.workspace_audit_logs;
create policy "workspace_audit_logs_select_admins"
  on public.workspace_audit_logs
  for select
  to authenticated
  using ((select private.is_workspace_admin()));

-- ============================================================================
-- 6. Global distributed rate limiting (private table + service_role-only RPC)
-- ============================================================================
create table if not exists private.rate_limit_buckets (
  bucket_key text primary key,
  attempts int not null default 0 check (attempts >= 0),
  reset_at timestamptz not null
);

create index if not exists rate_limit_buckets_reset_at_idx
  on private.rate_limit_buckets (reset_at asc);

revoke all on private.rate_limit_buckets from public, anon, authenticated;
alter table private.rate_limit_buckets enable row level security;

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
  -- Opportunistic pruning of expired buckets (bounded work, keeps table tiny).
  delete from private.rate_limit_buckets
  where reset_at <= v_now
    and bucket_key <> p_key;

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

create or replace function public.clear_rate_limit(p_key text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.rate_limit_buckets where bucket_key = p_key;
$$;

revoke all on function public.check_rate_limit(text, int, int, boolean) from public, anon, authenticated;
revoke all on function public.clear_rate_limit(text) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, int, int, boolean) to service_role;
grant execute on function public.clear_rate_limit(text) to service_role;

-- ============================================================================
-- 7. Accurate Storage Accounting RPC (service_role-only, reads storage.objects)
-- ============================================================================
create or replace function public.get_storage_usage_breakdown(
  p_photos_bucket text default 'ojt-photos',
  p_docs_bucket text default 'ojt-docs'
)
returns table (
  official_bytes bigint,
  official_objects bigint,
  feed_bytes bigint,
  feed_objects bigint,
  avatar_bytes bigint,
  avatar_objects bigint,
  docs_bytes bigint,
  docs_objects bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce(sum(case when o.bucket_id = p_photos_bucket and o.name like 'interns/%' then coalesce((o.metadata->>'size')::bigint, 0) else 0 end), 0)::bigint as official_bytes,
    count(*) filter (where o.bucket_id = p_photos_bucket and o.name like 'interns/%')::bigint as official_objects,
    coalesce(sum(case when o.bucket_id = p_photos_bucket and o.name like 'feed/%' then coalesce((o.metadata->>'size')::bigint, 0) else 0 end), 0)::bigint as feed_bytes,
    count(*) filter (where o.bucket_id = p_photos_bucket and o.name like 'feed/%')::bigint as feed_objects,
    coalesce(sum(case when o.bucket_id = p_photos_bucket and o.name like 'avatars/%' then coalesce((o.metadata->>'size')::bigint, 0) else 0 end), 0)::bigint as avatar_bytes,
    count(*) filter (where o.bucket_id = p_photos_bucket and o.name like 'avatars/%')::bigint as avatar_objects,
    coalesce(sum(case when o.bucket_id = p_docs_bucket and o.name like 'docs/%' then coalesce((o.metadata->>'size')::bigint, 0) else 0 end), 0)::bigint as docs_bytes,
    count(*) filter (where o.bucket_id = p_docs_bucket and o.name like 'docs/%')::bigint as docs_objects
  from storage.objects o
  where o.bucket_id in (p_photos_bucket, p_docs_bucket);
$$;

revoke all on function public.get_storage_usage_breakdown(text, text) from public, anon, authenticated;
grant execute on function public.get_storage_usage_breakdown(text, text) to service_role;

notify pgrst, 'reload schema';
