-- Public visitors need read-only access to published community content.
-- RLS policies already limit visible rows to published/consented records.
-- Remove unnecessary table-wide anonymous privileges, including TRUNCATE,
-- and explicitly retain SELECT for the public pages.
REVOKE ALL PRIVILEGES ON TABLE
  public.community_directory,
  public.community_events,
  public.membership_plans,
  public.stories
FROM anon;

GRANT SELECT ON TABLE
  public.community_directory,
  public.community_events,
  public.membership_plans,
  public.stories
TO anon;
