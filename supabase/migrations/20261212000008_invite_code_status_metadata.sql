-- Additive migration: Track workspace invite code status, masked hint, audit metadata,
-- and AES-256-GCM ciphertext strictly for service_role admin management.
-- None of these columns are granted to authenticated or anon roles.

alter table public.workspace_settings
  add column if not exists invite_code_ciphertext text,
  add column if not exists invite_code_hint text,
  add column if not exists invite_code_updated_at timestamptz,
  add column if not exists invite_code_updated_by uuid references public.profiles(id) on delete set null;

-- Explicitly ensure anon and authenticated have zero access to invite_code_* columns.
revoke select (
  invite_code_hash,
  invite_code_ciphertext,
  invite_code_hint,
  invite_code_updated_at,
  invite_code_updated_by
) on public.workspace_settings from public, anon, authenticated;

revoke update (
  invite_code_hash,
  invite_code_ciphertext,
  invite_code_hint,
  invite_code_updated_at,
  invite_code_updated_by
) on public.workspace_settings from public, anon, authenticated;

notify pgrst, 'reload schema';
