-- Initial schema for IT OJT Documentation Workspace (it-ojt)
-- Additive migration: tables, constraints, indexes, triggers, column privileges, and RLS policies.
-- Invariant: Never auto-create public.profiles on auth.users signup; /api/auth/verify-invite is the sole creator.

-- 1. Private security schema (unexposed to PostgREST Data API)
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- 2. Tables
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) > 0),
  avatar_url text,
  role text not null default 'member' check (role in ('admin', 'member')),
  ojt_start_date date,
  required_hours numeric(6, 2) not null default 486.00 check (required_hours > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_settings (
  id int primary key default 1 check (id = 1),
  workspace_name text not null default 'IT OJT Documentation',
  invite_code_hash text not null,
  timezone text not null default 'Asia/Manila',
  default_required_hours numeric(6, 2) not null default 486.00 check (default_required_hours > 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  log_date date not null,
  time_in time,
  time_out time,
  break_minutes smallint not null default 60 check (break_minutes >= 0 and break_minutes <= 480),
  rendered_hours numeric(4, 2) not null default 0 check (rendered_hours >= 0 and rendered_hours <= 24),
  summary text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint daily_logs_user_date_unique unique (user_id, log_date)
);

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  r2_key text not null unique,
  thumb_r2_key text not null unique,
  captured_at timestamptz not null,
  log_date date not null,
  captured_hour smallint not null check (captured_hour between 0 and 23),
  caption text not null default '',
  tags text[] not null default '{}',
  width int check (width is null or width > 0),
  height int check (height is null or height > 0),
  size_bytes int not null check (size_bytes > 0 and size_bytes <= 5242880),
  mime_type text not null default 'image/webp' check (mime_type = 'image/webp'),
  created_at timestamptz not null default now()
);

create table if not exists public.share_links (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  created_by uuid not null references public.profiles(id) on delete cascade,
  label text not null check (char_length(trim(label)) > 0),
  scope_type text not null check (scope_type in ('intern', 'team')),
  target_user_id uuid references public.profiles(id) on delete cascade,
  date_from date,
  date_to date,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint share_links_scope_target_check check (
    (scope_type = 'intern' and target_user_id is not null)
    or (scope_type = 'team' and target_user_id is null)
  ),
  constraint share_links_date_range_check check (
    date_from is null or date_to is null or date_from <= date_to
  )
);

-- 3. Indexes (timeline queries, GIN tags, and FK coverage)
create index if not exists daily_logs_user_date_desc_idx
  on public.daily_logs (user_id, log_date desc);

create index if not exists photos_date_hour_idx
  on public.photos (log_date desc, captured_hour asc);

create index if not exists photos_user_date_hour_idx
  on public.photos (user_id, log_date desc, captured_hour asc);

create index if not exists photos_tags_gin_idx
  on public.photos using gin (tags);

create index if not exists share_links_created_by_idx
  on public.share_links (created_by);

create index if not exists share_links_target_user_idx
  on public.share_links (target_user_id)
  where target_user_id is not null;

-- 4. Private RLS helper & trigger functions
create or replace function private.is_workspace_member()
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
  );
$$;

create or replace function private.is_workspace_admin()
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
      and role = 'admin'
  );
$$;

revoke all on function private.is_workspace_member() from public, anon;
revoke all on function private.is_workspace_admin() from public, anon;
grant execute on function private.is_workspace_member() to authenticated;
grant execute on function private.is_workspace_admin() to authenticated;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.prevent_profile_role_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and current_user not in ('postgres', 'service_role', 'supabase_admin') then
    raise exception 'Modifying profile role is not permitted'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function private.prevent_photo_key_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.r2_key is distinct from old.r2_key or new.thumb_r2_key is distinct from old.thumb_r2_key)
     and current_user not in ('postgres', 'service_role', 'supabase_admin') then
    raise exception 'Photo storage keys are immutable after creation'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

-- 5. Triggers
drop trigger if exists workspace_settings_set_updated_at on public.workspace_settings;
create trigger workspace_settings_set_updated_at
  before update on public.workspace_settings
  for each row execute function private.set_updated_at();

drop trigger if exists daily_logs_set_updated_at on public.daily_logs;
create trigger daily_logs_set_updated_at
  before update on public.daily_logs
  for each row execute function private.set_updated_at();

drop trigger if exists profiles_prevent_role_change on public.profiles;
create trigger profiles_prevent_role_change
  before update on public.profiles
  for each row execute function private.prevent_profile_role_change();

drop trigger if exists photos_prevent_key_change on public.photos;
create trigger photos_prevent_key_change
  before update on public.photos
  for each row execute function private.prevent_photo_key_change();

-- 6. Column-level and table-level privilege hardening
revoke all on public.profiles, public.workspace_settings, public.daily_logs, public.photos, public.share_links from public, anon;

-- profiles: members may read all member profiles and update only non-privileged fields on their own row
revoke all on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, avatar_url, ojt_start_date, required_hours) on public.profiles to authenticated;

-- workspace_settings: invite_code_hash is strictly inaccessible to authenticated/anon
revoke all on public.workspace_settings from authenticated;
grant select (id, workspace_name, timezone, default_required_hours, updated_at) on public.workspace_settings to authenticated;
grant update (workspace_name, timezone, default_required_hours) on public.workspace_settings to authenticated;

-- daily_logs, photos, share_links: standard authenticated access constrained by RLS
grant select, insert, update, delete on public.daily_logs, public.photos, public.share_links to authenticated;

-- 7. Row Level Security (zero anon policies; all share-link reads happen server-side via service_role)
alter table public.profiles enable row level security;
alter table public.workspace_settings enable row level security;
alter table public.daily_logs enable row level security;
alter table public.photos enable row level security;
alter table public.share_links enable row level security;

-- profiles policies
create policy "profiles_select_workspace_members"
  on public.profiles
  for select
  to authenticated
  using ((select private.is_workspace_member()));

create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- workspace_settings policies
create policy "workspace_settings_select_members"
  on public.workspace_settings
  for select
  to authenticated
  using ((select private.is_workspace_member()));

create policy "workspace_settings_update_admins"
  on public.workspace_settings
  for update
  to authenticated
  using ((select private.is_workspace_admin()))
  with check ((select private.is_workspace_admin()));

-- daily_logs policies
create policy "daily_logs_select_members"
  on public.daily_logs
  for select
  to authenticated
  using ((select private.is_workspace_member()));

create policy "daily_logs_insert_own"
  on public.daily_logs
  for insert
  to authenticated
  with check (
    (select private.is_workspace_member())
    and (select auth.uid()) = user_id
  );

create policy "daily_logs_update_own"
  on public.daily_logs
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "daily_logs_delete_own"
  on public.daily_logs
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- photos policies (includes r2_key ownership prefix enforcement)
create policy "photos_select_members"
  on public.photos
  for select
  to authenticated
  using ((select private.is_workspace_member()));

create policy "photos_insert_own_prefix"
  on public.photos
  for insert
  to authenticated
  with check (
    (select private.is_workspace_member())
    and (select auth.uid()) = user_id
    and r2_key like 'interns/' || (select auth.uid())::text || '/%'
    and thumb_r2_key like 'interns/' || (select auth.uid())::text || '/%'
  );

create policy "photos_update_own"
  on public.photos
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and r2_key like 'interns/' || (select auth.uid())::text || '/%'
    and thumb_r2_key like 'interns/' || (select auth.uid())::text || '/%'
  );

create policy "photos_delete_own"
  on public.photos
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- share_links policies
create policy "share_links_select_owner_or_admin"
  on public.share_links
  for select
  to authenticated
  using (
    (select private.is_workspace_member())
    and (
      (select auth.uid()) = created_by
      or (select private.is_workspace_admin())
    )
  );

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
      or (select private.is_workspace_admin())
    )
  );

create policy "share_links_update_owner_or_admin"
  on public.share_links
  for update
  to authenticated
  using (
    (select auth.uid()) = created_by
    or (select private.is_workspace_admin())
  )
  with check (
    (select auth.uid()) = created_by
    or (select private.is_workspace_admin())
  );

create policy "share_links_delete_owner_or_admin"
  on public.share_links
  for delete
  to authenticated
  using (
    (select auth.uid()) = created_by
    or (select private.is_workspace_admin())
  );

-- 8. Private Supabase Storage bucket for OJT photos (5 MB cap, WebP only, zero public URLs)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ojt-photos', 'ojt-photos', false, 5242880, array['image/webp'])
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
