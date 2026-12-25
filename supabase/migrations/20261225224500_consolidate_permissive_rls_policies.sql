-- Consolidate 11 multiple-permissive-policy warnings without changing effective row access.
-- For PUBLIC policies, split anonymous access to anon and fold the same published-row
-- predicate into the authenticated staff policy. This preserves anon and authenticated access.
-- For authenticated-only policy pairs, fold the exact old OR conditions into one policy.
-- No table, data, privileges, functions, payments or authentication settings are changed.

-- Public community data: anon may read published rows; authenticated members may read
-- published rows and staff may additionally read unpublished rows.
alter policy "Published directory listings are public"
  on public.community_directory to anon;
alter policy "Staff can read all community directory entries"
  on public.community_directory
  to authenticated
  using ((published = true) or (select private.is_staff()));

alter policy "Published events are public"
  on public.community_events to anon;
alter policy "Staff can read all community events"
  on public.community_events
  to authenticated
  using ((published = true) or (select private.is_staff()));

alter policy "Active plans are public"
  on public.membership_plans to anon;
alter policy "Admins can read all membership plans"
  on public.membership_plans
  to authenticated
  using ((active = true) or (select private.is_admin()));

alter policy "Consented published stories are public"
  on public.stories to anon;
alter policy "Staff can read all community stories"
  on public.stories
  to authenticated
  using (((published = true) and (consent_confirmed = true))
         or (select private.is_staff()));

-- Contact-request SELECT: admins OR the requester/profile owner/creator allowed by
-- the existing private.can_read_contact_request function.
alter policy "Participants can read contact requests"
  on public.contact_requests
  rename to "Admins or participants can read contact requests";
alter policy "Admins or participants can read contact requests"
  on public.contact_requests
  using ((select private.is_admin())
         or private.can_read_contact_request(profile_id, requester_id));
drop policy if exists "Admins can read all contact requests"
  on public.contact_requests;

-- Contact-request UPDATE: admins OR the profile recipient while the request is pending;
-- post-update rows must still be an accepted/declined response by that same recipient.
alter policy "Recipient can respond"
  on public.contact_requests
  rename to "Admins or recipients can update contact requests";
alter policy "Admins or recipients can update contact requests"
  on public.contact_requests
  using ((select private.is_admin())
         or ((status = 'pending'::text)
             and private.can_respond_to_contact_request(profile_id, requester_id)))
  with check ((select private.is_admin())
              or ((status = any (array['accepted'::text, 'declined'::text]))
                  and private.can_respond_to_contact_request(profile_id, requester_id)));
drop policy if exists "Admins can moderate contact requests"
  on public.contact_requests;

-- Memberships, payment orders and legacy subscriptions: admin OR the row owner.
alter policy "Users can view own memberships"
  on public.memberships
  rename to "Admins or owners can read memberships";
alter policy "Admins or owners can read memberships"
  on public.memberships
  using ((user_id = (select auth.uid())) or (select private.is_admin()));
drop policy if exists "Admins can read all memberships" on public.memberships;

alter policy "Users can view their own orders"
  on public.payment_orders
  rename to "Admins or owners can read payment orders";
alter policy "Admins or owners can read payment orders"
  on public.payment_orders
  using ((user_id = (select auth.uid())) or (select private.is_admin()));
drop policy if exists "Admins can read all payment orders" on public.payment_orders;

alter policy "Users can read own subscriptions"
  on public.subscriptions
  rename to "Admins or owners can read subscriptions";
alter policy "Admins or owners can read subscriptions"
  on public.subscriptions
  using ((user_id = (select auth.uid())) or (select private.is_admin()));
drop policy if exists "Admins can read legacy subscriptions" on public.subscriptions;

-- Legacy profiles UPDATE: admin verification OR self-owned profile updates.
alter policy "Users can update own profile"
  on public.profiles
  rename to "Admins or owners can update profiles";
alter policy "Admins or owners can update profiles"
  on public.profiles
  using ((id = (select auth.uid())) or (select private.is_admin()))
  with check ((id = (select auth.uid())) or (select private.is_admin()));
drop policy if exists "Admins can verify legacy profiles" on public.profiles;

-- Staff-role visibility: admins OR the user whose role row it is.
alter policy "Users can read their own role"
  on public.user_roles
  rename to "Admins or owners can read staff roles";
alter policy "Admins or owners can read staff roles"
  on public.user_roles
  using ((user_id = (select auth.uid())) or (select private.is_admin()));
drop policy if exists "Admins can read all staff roles" on public.user_roles;

-- Verify that none of the affected tables retains two permissive policies for
-- the same command and database role. Abort the migration if any remain.
do $verify$
begin
  if exists (
    select 1
    from pg_policies p
    cross join lateral unnest(p.roles) as r(role_name)
    where p.schemaname = 'public'
      and p.tablename in (
        'community_directory', 'community_events', 'contact_requests',
        'membership_plans', 'memberships', 'payment_orders', 'profiles',
        'stories', 'subscriptions', 'user_roles'
      )
      and p.permissive = 'PERMISSIVE'
    group by p.tablename, p.cmd, r.role_name
    having count(*) > 1
  ) then
    raise exception 'Multiple permissive RLS policies remain on an affected table/role/action';
  end if;
end
$verify$;
