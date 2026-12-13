-- Post-migration RLS, column-privilege, and security invariant verification query.
-- Expected result:
--   tables_without_rls = 0
--   anon_table_grants = 0
--   anon_policies = 0
--   profiles_auth_update_includes_role = false
--   rate_limit_exposed_to_public_or_auth = 0
--   storage_rpc_exposed_to_public_or_auth = 0

select
  (
    select count(*)
    from pg_tables
    where schemaname = 'public'
      and rowsecurity = false
  ) as tables_without_rls,
  (
    select count(*)
    from information_schema.role_table_grants
    where grantee = 'anon'
      and table_schema in ('public', 'private')
  ) as anon_table_grants,
  (
    select count(*)
    from pg_policies
    where schemaname in ('public', 'private')
      and 'anon' = any(roles)
  ) as anon_policies,
  (
    select exists (
      select 1
      from information_schema.column_privileges
      where grantee = 'authenticated'
        and table_schema = 'public'
        and table_name = 'profiles'
        and privilege_type = 'UPDATE'
        and column_name = 'role'
    )
  ) as profiles_auth_update_includes_role,
  (
    select array_agg(column_name order by column_name)
    from information_schema.column_privileges
    where grantee = 'authenticated'
      and table_schema = 'public'
      and table_name = 'profiles'
      and privilege_type = 'UPDATE'
  ) as profiles_auth_update_columns,
  (
    select count(*)
    from information_schema.routine_privileges
    where routine_schema = 'public'
      and routine_name in ('check_rate_limit', 'clear_rate_limit')
      and grantee in ('PUBLIC', 'anon', 'authenticated')
  ) as rate_limit_exposed_to_public_or_auth,
  (
    select count(*)
    from information_schema.routine_privileges
    where routine_schema = 'public'
      and routine_name = 'get_storage_usage_breakdown'
      and grantee in ('PUBLIC', 'anon', 'authenticated')
  ) as storage_rpc_exposed_to_public_or_auth,
  (
    select array_agg(table_name order by table_name)
    from information_schema.tables
    where table_schema = 'public'
      and table_name in ('weekly_reflections', 'ojt_documents', 'workspace_audit_logs')
  ) as new_tables_present,
  (
    select exists (
      select 1
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'daily_logs'
        and column_name = 'day_status'
    )
  ) as daily_logs_has_day_status,
  (
    select exists (
      select 1
      from storage.buckets
      where id = 'ojt-docs'
        and public = false
    )
  ) as private_docs_bucket_ready;
