-- Additive RLS hardening: enforce profiles.enabled_modules at the PostgreSQL
-- layer so direct PostgREST queries cannot bypass per-user module restrictions.

create or replace function private.has_workspace_module(p_module text)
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
      and (
        enabled_modules is null
        or p_module = any(enabled_modules)
      )
      and (
        p_module <> 'review'
        or role in ('admin', 'mentor')
      )
  );
$$;

revoke all on function private.has_workspace_module(text) from public, anon;
grant execute on function private.has_workspace_module(text) to authenticated;

-- 1. Daily logs: timeline or reports to read; timeline to write
drop policy if exists "daily_logs_select_members" on public.daily_logs;
create policy "daily_logs_select_members"
  on public.daily_logs
  for select
  to authenticated
  using (
    (select private.has_workspace_module('timeline'))
    or (select private.has_workspace_module('reports'))
  );

drop policy if exists "daily_logs_insert_own" on public.daily_logs;
create policy "daily_logs_insert_own"
  on public.daily_logs
  for insert
  to authenticated
  with check (
    (select private.has_workspace_module('timeline'))
    and (select auth.uid()) = user_id
  );

drop policy if exists "daily_logs_update_own" on public.daily_logs;
create policy "daily_logs_update_own"
  on public.daily_logs
  for update
  to authenticated
  using (
    (select private.has_workspace_module('timeline'))
    and (select auth.uid()) = user_id
  )
  with check (
    (select private.has_workspace_module('timeline'))
    and (select auth.uid()) = user_id
  );

drop policy if exists "daily_logs_delete_own" on public.daily_logs;
create policy "daily_logs_delete_own"
  on public.daily_logs
  for delete
  to authenticated
  using (
    (select private.has_workspace_module('timeline'))
    and (select auth.uid()) = user_id
  );

-- 2. Photos: timeline/reports/review to read; upload to insert; timeline/upload to edit own; review to approve/reject
drop policy if exists "photos_select_members" on public.photos;
create policy "photos_select_members"
  on public.photos
  for select
  to authenticated
  using (
    (
      (select private.has_workspace_module('timeline'))
      or (select private.has_workspace_module('reports'))
      or (select private.has_workspace_module('review'))
    )
    and (
      status = 'approved'
      or (select auth.uid()) = user_id
      or (select private.has_workspace_module('review'))
    )
  );

drop policy if exists "photos_insert_own_prefix" on public.photos;
create policy "photos_insert_own_prefix"
  on public.photos
  for insert
  to authenticated
  with check (
    (select private.has_workspace_module('upload'))
    and (select auth.uid()) = user_id
    and r2_key like ('interns/' || (select auth.uid())::text || '/%')
    and thumb_r2_key like ('interns/' || (select auth.uid())::text || '/%')
  );

drop policy if exists "photos_update_own" on public.photos;
create policy "photos_update_own"
  on public.photos
  for update
  to authenticated
  using (
    (
      (select private.has_workspace_module('timeline'))
      or (select private.has_workspace_module('upload'))
    )
    and (select auth.uid()) = user_id
  )
  with check (
    (
      (select private.has_workspace_module('timeline'))
      or (select private.has_workspace_module('upload'))
    )
    and (select auth.uid()) = user_id
  );

drop policy if exists "photos_delete_own" on public.photos;
create policy "photos_delete_own"
  on public.photos
  for delete
  to authenticated
  using (
    (
      (select private.has_workspace_module('timeline'))
      or (select private.has_workspace_module('upload'))
    )
    and (select auth.uid()) = user_id
  );

drop policy if exists "photos_update_admin_review" on public.photos;
create policy "photos_update_admin_review"
  on public.photos
  for update
  to authenticated
  using ((select private.has_workspace_module('review')))
  with check ((select private.has_workspace_module('review')));

-- 3. OJT documents: reports module required
drop policy if exists "ojt_documents_select_own_or_admin" on public.ojt_documents;
create policy "ojt_documents_select_own_or_admin"
  on public.ojt_documents
  for select
  to authenticated
  using (
    (select private.has_workspace_module('reports'))
    and (
      (select auth.uid()) = user_id
      or (select private.is_workspace_reviewer())
    )
  );

drop policy if exists "ojt_documents_insert_own_prefix" on public.ojt_documents;
create policy "ojt_documents_insert_own_prefix"
  on public.ojt_documents
  for insert
  to authenticated
  with check (
    (select private.has_workspace_module('reports'))
    and (select auth.uid()) = user_id
    and storage_key ~ ('^docs/' || (select auth.uid())::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$')
  );

drop policy if exists "ojt_documents_delete_own_or_admin" on public.ojt_documents;
create policy "ojt_documents_delete_own_or_admin"
  on public.ojt_documents
  for delete
  to authenticated
  using (
    (select private.has_workspace_module('reports'))
    and (
      (select auth.uid()) = user_id
      or (select private.is_workspace_admin())
    )
  );

-- 4. Share links: reports module required; team-scoped links restricted to reviewers or reports-enabled users
drop policy if exists "share_links_select_owner_or_admin" on public.share_links;
create policy "share_links_select_owner_or_admin"
  on public.share_links
  for select
  to authenticated
  using (
    (select private.has_workspace_module('reports'))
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
    (select private.has_workspace_module('reports'))
    and (select auth.uid()) = created_by
    and (
      (scope_type = 'team' and (select private.is_workspace_reviewer()))
      or (scope_type = 'intern' and (target_user_id = (select auth.uid()) or (select private.is_workspace_reviewer())))
    )
  );

-- 5. Weekly reflections: reports module required
drop policy if exists "weekly_reflections_select_members" on public.weekly_reflections;
create policy "weekly_reflections_select_members"
  on public.weekly_reflections
  for select
  to authenticated
  using ((select private.has_workspace_module('reports')));

drop policy if exists "weekly_reflections_insert_own" on public.weekly_reflections;
create policy "weekly_reflections_insert_own"
  on public.weekly_reflections
  for insert
  to authenticated
  with check (
    (select private.has_workspace_module('reports'))
    and (select auth.uid()) = user_id
  );

drop policy if exists "weekly_reflections_update_own" on public.weekly_reflections;
create policy "weekly_reflections_update_own"
  on public.weekly_reflections
  for update
  to authenticated
  using (
    (select private.has_workspace_module('reports'))
    and (select auth.uid()) = user_id
  )
  with check (
    (select private.has_workspace_module('reports'))
    and (select auth.uid()) = user_id
  );

drop policy if exists "weekly_reflections_delete_own" on public.weekly_reflections;
create policy "weekly_reflections_delete_own"
  on public.weekly_reflections
  for delete
  to authenticated
  using (
    (select private.has_workspace_module('reports'))
    and (select auth.uid()) = user_id
  );

-- 6. Team Feed: feed module required (gates feed_posts, feed_post_media, feed_reactions, feed_comments via can_view_feed_post)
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
      and (select private.has_workspace_module('feed'))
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
    (select private.has_workspace_module('feed'))
    and (
      visibility = 'team'
      or (select auth.uid()) = user_id
      or (visibility = 'admins' and (select private.is_workspace_reviewer()))
    )
  );

drop policy if exists "feed_posts_insert_own" on public.feed_posts;
create policy "feed_posts_insert_own"
  on public.feed_posts
  for insert
  to authenticated
  with check (
    (select private.has_workspace_module('feed'))
    and (select auth.uid()) = user_id
  );

notify pgrst, 'reload schema';
