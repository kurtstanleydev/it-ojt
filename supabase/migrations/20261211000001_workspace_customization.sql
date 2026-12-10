-- Workspace customization fields for admin settings
-- Additive migration: adds customization columns to public.workspace_settings
-- while keeping invite_code_hash strictly inaccessible to authenticated and anon roles.

alter table public.workspace_settings
  add column if not exists default_break_minutes smallint not null default 60
    check (default_break_minutes >= 0 and default_break_minutes <= 480),
  add column if not exists preset_tags text[] not null default array['Development', 'Testing', 'Documentation', 'Meeting', 'Support'],
  add column if not exists organization_name text not null default '',
  add column if not exists supervisor_name text not null default '',
  add column if not exists accent_preset text not null default 'cobalt'
    check (accent_preset in ('cobalt', 'slate', 'emerald', 'amber', 'violet'));

-- Preserve strict column-level grants: invite_code_hash stays revoked from authenticated and anon
revoke all on public.workspace_settings from public, anon;

grant select (
  default_break_minutes,
  preset_tags,
  organization_name,
  supervisor_name,
  accent_preset
) on public.workspace_settings to authenticated;

grant update (
  default_break_minutes,
  preset_tags,
  organization_name,
  supervisor_name,
  accent_preset
) on public.workspace_settings to authenticated;
