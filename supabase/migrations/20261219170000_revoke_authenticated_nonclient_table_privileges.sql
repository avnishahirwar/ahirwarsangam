-- Authenticated application users need row-level CRUD governed by RLS,
-- but must not receive table-maintenance or schema-attachment privileges.
-- TRUNCATE bypasses RLS; REFERENCES, TRIGGER and MAINTAIN are not used by
-- the browser application and are unnecessary for authenticated clients.

REVOKE TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE
  public.community_directory,
  public.community_events,
  public.membership_plans,
  public.reports,
  public.stories
FROM authenticated;

DO $verification$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'community_directory', 'community_events', 'membership_plans', 'reports', 'stories'
  ] LOOP
    IF has_table_privilege('authenticated', format('public.%I', table_name), 'TRUNCATE')
      OR has_table_privilege('authenticated', format('public.%I', table_name), 'REFERENCES')
      OR has_table_privilege('authenticated', format('public.%I', table_name), 'TRIGGER')
      OR has_table_privilege('authenticated', format('public.%I', table_name), 'MAINTAIN')
    THEN
      RAISE EXCEPTION 'Unexpected non-client privilege remains on public.%', table_name;
    END IF;

    IF NOT has_table_privilege('authenticated', format('public.%I', table_name), 'SELECT')
      OR NOT has_table_privilege('authenticated', format('public.%I', table_name), 'INSERT')
      OR NOT has_table_privilege('authenticated', format('public.%I', table_name), 'UPDATE')
      OR NOT has_table_privilege('authenticated', format('public.%I', table_name), 'DELETE')
    THEN
      RAISE EXCEPTION 'Expected CRUD grants are missing on public.%', table_name;
    END IF;
  END LOOP;

  IF EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname = ANY (ARRAY[
        'community_directory', 'community_events', 'membership_plans', 'reports', 'stories'
      ])
      AND NOT c.relrowsecurity
  ) THEN
    RAISE EXCEPTION 'RLS must remain enabled on all moderation-managed content tables';
  END IF;
END;
$verification$;
