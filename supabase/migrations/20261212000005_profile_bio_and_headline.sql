-- Optional intern profile headline (role/track) and short bio
-- Additive and backwards-compatible: defaults to empty strings for existing profiles.

alter table public.profiles
  add column if not exists headline text not null default '',
  add column if not exists bio text not null default '';

alter table public.profiles
  drop constraint if exists profiles_headline_length,
  drop constraint if exists profiles_bio_length;

alter table public.profiles
  add constraint profiles_headline_length check (char_length(headline) <= 80),
  add constraint profiles_bio_length check (char_length(bio) <= 300);

grant update (headline, bio) on public.profiles to authenticated;
