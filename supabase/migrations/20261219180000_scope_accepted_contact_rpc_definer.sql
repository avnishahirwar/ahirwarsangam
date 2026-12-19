-- Keep the stable public PostgREST RPC, but make the exposed function SECURITY INVOKER.
-- The narrowly scoped query runs in a non-exposed private helper with an empty
-- search_path. The helper returns only accepted, unblocked counterpart IDs for
-- auth.uid(), preserving the bilingual dashboard contract without exposing a
-- SECURITY DEFINER function in the public API schema.

CREATE OR REPLACE FUNCTION private.get_my_accepted_contact_participants_internal()
RETURNS TABLE (contact_request_id uuid, requester_id uuid, recipient_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT cr.id, cr.requester_id,
    CASE
      WHEN cr.requester_id = (SELECT auth.uid())
        THEN COALESCE(mp.profile_owner_id, mp.created_by)
      ELSE cr.requester_id
    END AS recipient_id
  FROM public.contact_requests cr
  JOIN public.member_profiles mp ON mp.id = cr.profile_id
  WHERE (SELECT auth.uid()) IS NOT NULL
    AND cr.status = 'accepted'
    AND (
      cr.requester_id = (SELECT auth.uid())
      OR mp.created_by = (SELECT auth.uid())
      OR mp.profile_owner_id = (SELECT auth.uid())
    )
    AND NOT private.has_member_block_between(
      cr.requester_id, COALESCE(mp.profile_owner_id, mp.created_by)
    )
  ORDER BY cr.created_at DESC
  LIMIT 50;
$function$;

REVOKE ALL ON FUNCTION private.get_my_accepted_contact_participants_internal()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.get_my_accepted_contact_participants_internal()
  TO authenticated;

-- Preserve the exact public RPC name and return shape used by the dashboards.
CREATE OR REPLACE FUNCTION public.get_my_accepted_contact_participants()
RETURNS TABLE (contact_request_id uuid, requester_id uuid, recipient_id uuid)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $function$
  SELECT *
  FROM private.get_my_accepted_contact_participants_internal();
$function$;

REVOKE ALL ON FUNCTION public.get_my_accepted_contact_participants()
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_accepted_contact_participants()
  TO authenticated;

DO $verification$
DECLARE
  is_definer boolean;
  cfg text[];
BEGIN
  SELECT p.prosecdef, p.proconfig
    INTO is_definer, cfg
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.proname = 'get_my_accepted_contact_participants'
    AND pg_get_function_identity_arguments(p.oid) = '';

  IF is_definer IS DISTINCT FROM FALSE THEN
    RAISE EXCEPTION 'The public accepted-contact RPC must be SECURITY INVOKER';
  END IF;
  IF NOT ('search_path=""' = ANY(COALESCE(cfg, ARRAY[]::text[]))) THEN
    RAISE EXCEPTION 'The public accepted-contact RPC must have an empty search_path';
  END IF;
  IF has_function_privilege('anon', 'public.get_my_accepted_contact_participants()', 'EXECUTE')
    OR NOT has_function_privilege('authenticated', 'public.get_my_accepted_contact_participants()', 'EXECUTE')
  THEN
    RAISE EXCEPTION 'Public RPC execution grants are not restricted to authenticated';
  END IF;
  IF has_function_privilege('anon', 'private.get_my_accepted_contact_participants_internal()', 'EXECUTE')
    OR NOT has_function_privilege('authenticated', 'private.get_my_accepted_contact_participants_internal()', 'EXECUTE')
    OR NOT has_schema_privilege('authenticated', 'private', 'USAGE')
  THEN
    RAISE EXCEPTION 'Private helper execution or schema grants are incorrect';
  END IF;
END;
$verification$;
