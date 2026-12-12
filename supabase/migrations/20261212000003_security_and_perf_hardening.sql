-- Additive migration: Production RLS hardening & missing query indexes
-- Safe for live production: zero destructive changes, uses IF NOT EXISTS / DROP+CREATE policy.

-- 1. Tighten UPDATE RLS on feed_reactions & feed_comments so users cannot modify
--    reactions or comments on posts whose visibility was later restricted (e.g. only_me/admins).
drop policy if exists "feed_reactions_update_own" on public.feed_reactions;
create policy "feed_reactions_update_own"
  on public.feed_reactions
  for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    and (select private.can_view_feed_post(post_id))
  )
  with check (
    (select auth.uid()) = user_id
    and (select private.can_view_feed_post(post_id))
  );

drop policy if exists "feed_comments_update_own" on public.feed_comments;
create policy "feed_comments_update_own"
  on public.feed_comments
  for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    and (select private.can_view_feed_post(post_id))
  )
  with check (
    (select auth.uid()) = user_id
    and (select private.can_view_feed_post(post_id))
  );

-- 2. Add missing composite indexes for high-traffic team queries
--    - feed_post_media_created_desc_idx: powers /feed recent photos sidebar rail without full sort
--    - daily_logs_date_desc_idx: powers All Team timeline, reports, and team share views
create index if not exists feed_post_media_created_desc_idx
  on public.feed_post_media (created_at desc);

create index if not exists daily_logs_date_desc_idx
  on public.daily_logs (log_date desc, id asc);

notify pgrst, 'reload schema';
