-- Additive migration: Replace 'fire' with full 7 Facebook-style reactions
-- ('like', 'heart', 'care', 'laugh', 'wow', 'sad', 'angry') on public.feed_reactions.
-- Safe for production: migrates any legacy 'fire' rows to 'like' (PK is (post_id, user_id), so no conflict).

update public.feed_reactions
set reaction = 'like'
where reaction = 'fire';

do $$
declare
  constraint_rec record;
begin
  for constraint_rec in
    select conname
    from pg_constraint
    where conrelid = 'public.feed_reactions'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%reaction%'
  loop
    execute format(
      'alter table public.feed_reactions drop constraint %I',
      constraint_rec.conname
    );
  end loop;
end;
$$;

alter table public.feed_reactions
  add constraint feed_reactions_reaction_check
  check (reaction in ('like', 'heart', 'care', 'laugh', 'wow', 'sad', 'angry'));

notify pgrst, 'reload schema';
