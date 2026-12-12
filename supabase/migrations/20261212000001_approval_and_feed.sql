-- Additive migration: Photo approval workflow + Casual Team Feed
-- Safe for production: existing photos default to 'approved' so nothing disappears.
-- Zero anon RLS policies across all tables.

-- ============================================================================
-- 1. Official Photo Approval Columns, Indexes, Triggers & RLS
-- ============================================================================
alter table public.photos
  add column if not exists status text not null default 'approved'
    check (status in ('pending', 'approved', 'rejected')),
  add column if not exists reviewed_by uuid references public.profiles(id) on delete set null,
  add column if not exists reviewed_at timestamptz,
  add column if not exists review_note text not null default '';

create index if not exists photos_status_created_idx
  on public.photos (status, created_at desc);

create index if not exists photos_status_date_hour_idx
  on public.photos (status, log_date desc, captured_hour asc);

create or replace function private.enforce_photo_approval_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('postgres', 'service_role', 'supabase_admin') then
    return new;
  end if;

  if (select private.is_workspace_admin()) then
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

  if (select private.is_workspace_admin()) then
    if new.status is distinct from old.status then
      new.reviewed_by := (select auth.uid());
      new.reviewed_at := now();
      if new.status = 'approved' then
        new.review_note := '';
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

drop trigger if exists photos_enforce_approval_insert on public.photos;
create trigger photos_enforce_approval_insert
  before insert on public.photos
  for each row execute function private.enforce_photo_approval_insert();

drop trigger if exists photos_enforce_approval_update on public.photos;
create trigger photos_enforce_approval_update
  before update on public.photos
  for each row execute function private.enforce_photo_approval_update();

-- Tighten photos SELECT so teammates only see approved photos,
-- owners always see their own pending/rejected photos, and admins see all.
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
      or (select private.is_workspace_admin())
    )
  );

drop policy if exists "photos_update_admin_review" on public.photos;
create policy "photos_update_admin_review"
  on public.photos
  for update
  to authenticated
  using ((select private.is_workspace_admin()))
  with check ((select private.is_workspace_admin()));

-- ============================================================================
-- 2. Casual Team Feed Tables (isolated from official OJT docs/reports/shares)
-- ============================================================================
create table if not exists public.feed_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null default '' check (char_length(body) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.feed_post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.feed_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  r2_key text not null unique,
  thumb_r2_key text not null unique,
  width int check (width is null or width > 0),
  height int check (height is null or height > 0),
  size_bytes int not null check (size_bytes > 0 and size_bytes <= 5242880),
  mime_type text not null default 'image/webp' check (mime_type = 'image/webp'),
  sort_order smallint not null default 0 check (sort_order >= 0 and sort_order < 20),
  created_at timestamptz not null default now()
);

create table if not exists public.feed_reactions (
  post_id uuid not null references public.feed_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reaction text not null default 'like' check (reaction in ('like', 'heart', 'laugh', 'fire')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.feed_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.feed_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) > 0 and char_length(body) <= 2000),
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists feed_posts_created_desc_idx
  on public.feed_posts (created_at desc, id desc);

create index if not exists feed_posts_user_idx
  on public.feed_posts (user_id);

create index if not exists feed_post_media_post_order_idx
  on public.feed_post_media (post_id, sort_order asc);

create index if not exists feed_comments_post_created_idx
  on public.feed_comments (post_id, created_at asc);

create index if not exists feed_reactions_post_idx
  on public.feed_reactions (post_id);

-- Triggers
drop trigger if exists feed_posts_set_updated_at on public.feed_posts;
create trigger feed_posts_set_updated_at
  before update on public.feed_posts
  for each row execute function private.set_updated_at();

drop trigger if exists feed_post_media_prevent_key_change on public.feed_post_media;
create trigger feed_post_media_prevent_key_change
  before update on public.feed_post_media
  for each row execute function private.prevent_photo_key_change();

-- Privileges
revoke all on public.feed_posts, public.feed_post_media, public.feed_reactions, public.feed_comments from public, anon;
grant select, insert, update, delete on public.feed_posts, public.feed_post_media, public.feed_reactions, public.feed_comments to authenticated;

-- RLS
alter table public.feed_posts enable row level security;
alter table public.feed_post_media enable row level security;
alter table public.feed_reactions enable row level security;
alter table public.feed_comments enable row level security;

-- feed_posts policies
drop policy if exists "feed_posts_select_members" on public.feed_posts;
create policy "feed_posts_select_members"
  on public.feed_posts
  for select
  to authenticated
  using ((select private.is_workspace_member()));

drop policy if exists "feed_posts_insert_own" on public.feed_posts;
create policy "feed_posts_insert_own"
  on public.feed_posts
  for insert
  to authenticated
  with check (
    (select private.is_workspace_member())
    and (select auth.uid()) = user_id
  );

drop policy if exists "feed_posts_update_own" on public.feed_posts;
create policy "feed_posts_update_own"
  on public.feed_posts
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "feed_posts_delete_own_or_admin" on public.feed_posts;
create policy "feed_posts_delete_own_or_admin"
  on public.feed_posts
  for delete
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.is_workspace_admin())
  );

-- feed_post_media policies (prefix-enforced under feed/{uid}/...)
drop policy if exists "feed_post_media_select_members" on public.feed_post_media;
create policy "feed_post_media_select_members"
  on public.feed_post_media
  for select
  to authenticated
  using ((select private.is_workspace_member()));

drop policy if exists "feed_post_media_insert_own_prefix" on public.feed_post_media;
create policy "feed_post_media_insert_own_prefix"
  on public.feed_post_media
  for insert
  to authenticated
  with check (
    (select private.is_workspace_member())
    and (select auth.uid()) = user_id
    and r2_key like 'feed/' || (select auth.uid())::text || '/%'
    and thumb_r2_key like 'feed/' || (select auth.uid())::text || '/%'
    and exists (
      select 1
      from public.feed_posts p
      where p.id = post_id
        and p.user_id = (select auth.uid())
    )
  );

drop policy if exists "feed_post_media_delete_own_or_admin" on public.feed_post_media;
create policy "feed_post_media_delete_own_or_admin"
  on public.feed_post_media
  for delete
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.is_workspace_admin())
  );

-- feed_reactions policies
drop policy if exists "feed_reactions_select_members" on public.feed_reactions;
create policy "feed_reactions_select_members"
  on public.feed_reactions
  for select
  to authenticated
  using ((select private.is_workspace_member()));

drop policy if exists "feed_reactions_insert_own" on public.feed_reactions;
create policy "feed_reactions_insert_own"
  on public.feed_reactions
  for insert
  to authenticated
  with check (
    (select private.is_workspace_member())
    and (select auth.uid()) = user_id
  );

drop policy if exists "feed_reactions_update_own" on public.feed_reactions;
create policy "feed_reactions_update_own"
  on public.feed_reactions
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "feed_reactions_delete_own" on public.feed_reactions;
create policy "feed_reactions_delete_own"
  on public.feed_reactions
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- feed_comments policies
drop policy if exists "feed_comments_select_members" on public.feed_comments;
create policy "feed_comments_select_members"
  on public.feed_comments
  for select
  to authenticated
  using ((select private.is_workspace_member()));

drop policy if exists "feed_comments_insert_own" on public.feed_comments;
create policy "feed_comments_insert_own"
  on public.feed_comments
  for insert
  to authenticated
  with check (
    (select private.is_workspace_member())
    and (select auth.uid()) = user_id
  );

drop policy if exists "feed_comments_delete_own_or_admin" on public.feed_comments;
create policy "feed_comments_delete_own_or_admin"
  on public.feed_comments
  for delete
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.is_workspace_admin())
  );

-- Refresh PostgREST schema cache immediately so new columns and tables are queryable
notify pgrst, 'reload schema';
