-- Additive migration: Enhanced Team Feed (privacy, custom date/time, post & comment editing, pinning)
-- Safe for production: existing feed_posts default to visibility='team', posted_at=created_at, is_pinned=false.
-- Zero anon RLS policies across all tables.

-- ============================================================================
-- 1. Columns & Backfill on feed_posts and feed_comments
-- ============================================================================
alter table public.feed_posts
  add column if not exists visibility text not null default 'team'
    check (visibility in ('team', 'admins', 'only_me')),
  add column if not exists posted_at timestamptz,
  add column if not exists edited_at timestamptz,
  add column if not exists is_pinned boolean not null default false;

update public.feed_posts
set posted_at = created_at
where posted_at is null;

alter table public.feed_posts
  alter column posted_at set default now(),
  alter column posted_at set not null;

alter table public.feed_comments
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists edited_at timestamptz;

-- Indexes for pinned-first chronological queries and visibility scoping
create index if not exists feed_posts_pinned_posted_desc_idx
  on public.feed_posts (is_pinned desc, posted_at desc, id desc);

create index if not exists feed_posts_visibility_posted_idx
  on public.feed_posts (visibility, posted_at desc);

-- ============================================================================
-- 2. Private Visibility Helper & Guard Triggers
-- ============================================================================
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
        or (p.visibility = 'admins' and (select private.is_workspace_admin()))
      )
  );
$$;

revoke all on function private.can_view_feed_post(uuid) from public, anon;
grant execute on function private.can_view_feed_post(uuid) to authenticated;

create or replace function private.enforce_feed_post_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('postgres', 'service_role', 'supabase_admin') then
    return new;
  end if;

  if new.is_pinned and not (select private.is_workspace_admin()) then
    new.is_pinned := false;
  end if;

  if new.visibility = 'only_me' then
    new.is_pinned := false;
  end if;

  return new;
end;
$$;

create or replace function private.enforce_feed_post_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('postgres', 'service_role', 'supabase_admin') then
    return new;
  end if;

  if new.is_pinned is distinct from old.is_pinned then
    if not (select private.is_workspace_admin()) then
      raise exception 'Only workspace admins can pin or unpin feed posts'
        using errcode = '42501';
    end if;
    if new.is_pinned and new.visibility = 'only_me' then
      raise exception 'Private Only-me posts cannot be pinned'
        using errcode = '42501';
    end if;
  end if;

  if (
    new.body is distinct from old.body
    or new.visibility is distinct from old.visibility
    or new.posted_at is distinct from old.posted_at
    or new.edited_at is distinct from old.edited_at
  ) and old.user_id is distinct from (select auth.uid()) then
    raise exception 'Only the post author can edit post content'
      using errcode = '42501';
  end if;

  if new.visibility = 'only_me' then
    new.is_pinned := false;
  end if;

  return new;
end;
$$;

drop trigger if exists feed_posts_enforce_insert on public.feed_posts;
create trigger feed_posts_enforce_insert
  before insert on public.feed_posts
  for each row execute function private.enforce_feed_post_insert();

drop trigger if exists feed_posts_enforce_update on public.feed_posts;
create trigger feed_posts_enforce_update
  before update on public.feed_posts
  for each row execute function private.enforce_feed_post_update();

drop trigger if exists feed_comments_set_updated_at on public.feed_comments;
create trigger feed_comments_set_updated_at
  before update on public.feed_comments
  for each row execute function private.set_updated_at();

-- ============================================================================
-- 3. Privacy-Enforced RLS Policies
-- ============================================================================
-- feed_posts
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
      or (visibility = 'admins' and (select private.is_workspace_admin()))
    )
  );

drop policy if exists "feed_posts_update_own" on public.feed_posts;
create policy "feed_posts_update_own"
  on public.feed_posts
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "feed_posts_update_admin_pin" on public.feed_posts;
create policy "feed_posts_update_admin_pin"
  on public.feed_posts
  for update
  to authenticated
  using (
    (select private.is_workspace_admin())
    and visibility <> 'only_me'
  )
  with check (
    (select private.is_workspace_admin())
    and visibility <> 'only_me'
  );

drop policy if exists "feed_posts_delete_own_or_admin" on public.feed_posts;
create policy "feed_posts_delete_own_or_admin"
  on public.feed_posts
  for delete
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (
      (select private.is_workspace_admin())
      and visibility <> 'only_me'
    )
  );

-- feed_post_media (respects parent post visibility)
drop policy if exists "feed_post_media_select_members" on public.feed_post_media;
create policy "feed_post_media_select_members"
  on public.feed_post_media
  for select
  to authenticated
  using ((select private.can_view_feed_post(post_id)));

drop policy if exists "feed_post_media_delete_own_or_admin" on public.feed_post_media;
create policy "feed_post_media_delete_own_or_admin"
  on public.feed_post_media
  for delete
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (
      (select private.is_workspace_admin())
      and (select private.can_view_feed_post(post_id))
    )
  );

-- feed_reactions (respects parent post visibility)
drop policy if exists "feed_reactions_select_members" on public.feed_reactions;
create policy "feed_reactions_select_members"
  on public.feed_reactions
  for select
  to authenticated
  using ((select private.can_view_feed_post(post_id)));

drop policy if exists "feed_reactions_insert_own" on public.feed_reactions;
create policy "feed_reactions_insert_own"
  on public.feed_reactions
  for insert
  to authenticated
  with check (
    (select private.can_view_feed_post(post_id))
    and (select auth.uid()) = user_id
  );

-- feed_comments (respects parent post visibility + supports owner editing)
drop policy if exists "feed_comments_select_members" on public.feed_comments;
create policy "feed_comments_select_members"
  on public.feed_comments
  for select
  to authenticated
  using ((select private.can_view_feed_post(post_id)));

drop policy if exists "feed_comments_insert_own" on public.feed_comments;
create policy "feed_comments_insert_own"
  on public.feed_comments
  for insert
  to authenticated
  with check (
    (select private.can_view_feed_post(post_id))
    and (select auth.uid()) = user_id
  );

drop policy if exists "feed_comments_update_own" on public.feed_comments;
create policy "feed_comments_update_own"
  on public.feed_comments
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "feed_comments_delete_own_or_admin" on public.feed_comments;
create policy "feed_comments_delete_own_or_admin"
  on public.feed_comments
  for delete
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (
      (select private.is_workspace_admin())
      and (select private.can_view_feed_post(post_id))
    )
  );

-- Refresh PostgREST schema cache immediately
notify pgrst, 'reload schema';
