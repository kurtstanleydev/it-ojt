-- Additive migration: per-user module access control (profiles.enabled_modules)
-- and separate guest invite code on workspace_settings (id = 1).

alter table public.profiles
  add column if not exists enabled_modules text[];

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_enabled_modules_valid_check'
  ) then
    alter table public.profiles
      add constraint profiles_enabled_modules_valid_check
      check (
        enabled_modules is null
        or (
          array_length(enabled_modules, 1) >= 1
          and enabled_modules <@ array['timeline','feed','world','upload','review','reports']::text[]
        )
      );
  end if;
end $$;

create or replace function private.protect_profile_enabled_modules()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.enabled_modules is distinct from old.enabled_modules then
    if coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
       and current_user <> 'postgres' then
      raise exception 'enabled_modules can only be updated by workspace administrators'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_enabled_modules on public.profiles;
create trigger profiles_protect_enabled_modules
  before update on public.profiles
  for each row
  execute function private.protect_profile_enabled_modules();

-- Guest invite code columns on workspace_settings (id = 1)
alter table public.workspace_settings
  add column if not exists guest_invite_code_hash text,
  add column if not exists guest_invite_code_ciphertext text,
  add column if not exists guest_invite_code_hint text,
  add column if not exists guest_invite_code_updated_at timestamptz,
  add column if not exists guest_invite_code_updated_by uuid references auth.users(id) on delete set null;

revoke select (
  guest_invite_code_hash,
  guest_invite_code_ciphertext,
  guest_invite_code_hint,
  guest_invite_code_updated_at,
  guest_invite_code_updated_by
) on public.workspace_settings from anon, authenticated;

revoke update (
  guest_invite_code_hash,
  guest_invite_code_ciphertext,
  guest_invite_code_hint,
  guest_invite_code_updated_at,
  guest_invite_code_updated_by
) on public.workspace_settings from anon, authenticated;
