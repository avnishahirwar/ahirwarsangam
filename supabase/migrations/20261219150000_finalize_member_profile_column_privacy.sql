-- Stage 2: revoke the temporary table-wide grant only after the RPC-based
-- English and Hindi dashboards have been deployed. Earlier column-level
-- SELECT grants remain available for the approved public/member fields.
revoke select on table public.member_profiles from authenticated;

-- REVOKE at table level also removes the temporary column grants. Restore only
-- the explicit non-sensitive allow-list required by dashboards and location filters.
GRANT SELECT (
  id, profile_for, full_name, gender, age, marital_status,
  country, state_region, city, education, occupation, about,
  photo_path, visibility, status, created_at, updated_at,
  country_iso3, admin1_code, admin2_region, admin2_code, district
) ON public.member_profiles TO authenticated;

do $verification$
begin
  if exists (
    select 1 from information_schema.table_privileges
    where grantee = 'authenticated' and table_schema = 'public'
      and table_name = 'member_profiles' and privilege_type = 'SELECT'
  ) or has_table_privilege(
    'authenticated', 'public.member_profiles', 'SELECT'
  ) then
    raise exception 'member_profiles still has a table-wide SELECT grant';
  end if;

  if has_column_privilege('authenticated', 'public.member_profiles', 'date_of_birth', 'SELECT')
    or has_column_privilege('authenticated', 'public.member_profiles', 'consent_confirmed_at', 'SELECT')
    or has_column_privilege('authenticated', 'public.member_profiles', 'created_by', 'SELECT')
    or has_column_privilege('authenticated', 'public.member_profiles', 'profile_owner_id', 'SELECT')
  then raise exception 'Sensitive member_profiles columns remain selectable'; end if;

  if not has_column_privilege('authenticated', 'public.member_profiles', 'full_name', 'SELECT')
    or not has_column_privilege('authenticated', 'public.member_profiles', 'district', 'SELECT')
  then raise exception 'Required safe member_profiles columns are missing'; end if;

  if has_function_privilege('anon', 'public.get_my_accepted_contact_participants()', 'EXECUTE')
    or not has_function_privilege('authenticated', 'public.get_my_accepted_contact_participants()', 'EXECUTE')
  then raise exception 'Accepted-contact RPC grants are not correctly restricted'; end if;
end;
$verification$;
