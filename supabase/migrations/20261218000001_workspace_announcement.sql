-- Additive system-wide announcement columns on workspace_settings (id = 1).
-- Zero extra DB queries on page load because getPublicWorkspaceSettings() is already cached in WorkspaceLayout.

alter table public.workspace_settings
  add column if not exists announcement_id text,
  add column if not exists announcement_title text not null default '',
  add column if not exists announcement_message text not null default '',
  add column if not exists announcement_tone text not null default 'info',
  add column if not exists announcement_expires_at timestamptz,
  add column if not exists announcement_updated_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'workspace_settings_announcement_tone_check'
  ) then
    alter table public.workspace_settings
      add constraint workspace_settings_announcement_tone_check
      check (announcement_tone in ('info', 'warning', 'urgent'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'workspace_settings_announcement_title_len_check'
  ) then
    alter table public.workspace_settings
      add constraint workspace_settings_announcement_title_len_check
      check (char_length(announcement_title) <= 120);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'workspace_settings_announcement_message_len_check'
  ) then
    alter table public.workspace_settings
      add constraint workspace_settings_announcement_message_len_check
      check (char_length(announcement_message) <= 400);
  end if;
end $$;
