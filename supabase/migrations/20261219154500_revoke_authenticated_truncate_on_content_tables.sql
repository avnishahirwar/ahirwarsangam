-- RLS does not apply to TRUNCATE. Authenticated application members
-- have no UI workflow that needs whole-table truncation.
-- Remove only this destructive privilege; retain normal row-level CRUD grants
-- and service-role operations.

REVOKE TRUNCATE ON TABLE
  public.community_directory,
  public.community_events,
  public.membership_plans,
  public.reports,
  public.stories
FROM authenticated;

DO $verification$
BEGIN
  IF has_table_privilege('authenticated', 'public.community_directory', 'TRUNCATE')
    OR has_table_privilege('authenticated', 'public.community_events', 'TRUNCATE')
    OR has_table_privilege('authenticated', 'public.membership_plans', 'TRUNCATE')
    OR has_table_privilege('authenticated', 'public.reports', 'TRUNCATE')
    OR has_table_privilege('authenticated', 'public.stories', 'TRUNCATE')
  THEN
    RAISE EXCEPTION 'Authenticated role still has TRUNCATE on a protected community table';
  END IF;

  IF NOT (
    SELECT bool_and(relrowsecurity)
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname = ANY (ARRAY[
        'community_directory',
        'community_events',
        'membership_plans',
        'reports',
        'stories'
      ])
  ) THEN
    RAISE EXCEPTION 'RLS must remain enabled on every affected table';
  END IF;
END;
$verification$;
