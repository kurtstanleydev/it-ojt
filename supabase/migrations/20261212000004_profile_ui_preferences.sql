-- Per-user persisted UI preferences (theme, sidebar collapse state, timeline defaults)
-- Additive and backwards-compatible: defaults to an empty JSON object for existing profiles.

alter table public.profiles
  add column if not exists ui_preferences jsonb not null default '{}'::jsonb;

alter table public.profiles
  drop constraint if exists profiles_ui_preferences_is_object;

alter table public.profiles
  add constraint profiles_ui_preferences_is_object
  check (jsonb_typeof(ui_preferences) = 'object');

grant update (ui_preferences) on public.profiles to authenticated;
