-- Additive migration: Add flat 2-level Facebook-style comment replies on public.feed_comments
-- Safe for live production: nullable columns, ON DELETE CASCADE for child replies,
-- zero recursive CTEs, and DB-enforced same-post + 2-level invariants.

alter table public.feed_comments
  add column if not exists parent_comment_id uuid references public.feed_comments(id) on delete cascade,
  add column if not exists reply_to_user_id uuid references public.profiles(id) on delete set null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.feed_comments'::regclass
      and conname = 'feed_comments_no_self_parent_check'
  ) then
    alter table public.feed_comments
      add constraint feed_comments_no_self_parent_check
      check (parent_comment_id is null or parent_comment_id <> id);
  end if;
end;
$$;

-- Enforce same-post parenting, flat 2-level auto-flattening, and immutability of thread links on edit.
create or replace function private.enforce_feed_comment_thread()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  parent_post_id uuid;
  parent_root_id uuid;
begin
  if tg_op = 'UPDATE' then
    if new.parent_comment_id is distinct from old.parent_comment_id
       or new.reply_to_user_id is distinct from old.reply_to_user_id then
      raise exception 'Comment thread parent cannot be changed after creation.'
        using errcode = '42501';
    end if;
    return new;
  end if;

  if new.parent_comment_id is null then
    new.reply_to_user_id := null;
    return new;
  end if;

  select fc.post_id, fc.parent_comment_id
  into parent_post_id, parent_root_id
  from public.feed_comments as fc
  where fc.id = new.parent_comment_id;

  if parent_post_id is null then
    raise exception 'Parent comment not found.'
      using errcode = '23503';
  end if;

  if parent_post_id <> new.post_id then
    raise exception 'Reply must belong to the same post as its parent comment.'
      using errcode = '23514';
  end if;

  -- Flatten any reply-to-reply onto the root thread comment (max 2 levels).
  if parent_root_id is not null then
    new.parent_comment_id := parent_root_id;
  end if;

  return new;
end;
$$;

drop trigger if exists feed_comments_enforce_thread_trigger on public.feed_comments;
create trigger feed_comments_enforce_thread_trigger
  before insert or update on public.feed_comments
  for each row
  execute function private.enforce_feed_comment_thread();

-- Partial indexes for fast thread grouping and live reply notifications
create index if not exists feed_comments_parent_created_idx
  on public.feed_comments (parent_comment_id, created_at asc)
  where parent_comment_id is not null;

create index if not exists feed_comments_reply_to_created_idx
  on public.feed_comments (reply_to_user_id, created_at desc)
  where reply_to_user_id is not null;

notify pgrst, 'reload schema';
