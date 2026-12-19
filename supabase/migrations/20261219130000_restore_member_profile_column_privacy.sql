-- Restore column-level privacy for member profile rows.
-- 20261219124000 granted table-wide SELECT after 202612190002 had created a safe column allow-list.
-- These SECURITY DEFINER helpers keep profile ownership checks server-side.

create or replace function private.can_request_contact_profile(p_profile_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $function$
  select (select auth.uid()) is not null and exists (
    select 1 from public.member_profiles mp
    where mp.id = p_profile_id
      and mp.status = 'published'
      and not private.has_member_block_between((select auth.uid()), coalesce(mp.profile_owner_id, mp.created_by))
  );
$function$;

create or replace function private.can_read_contact_request(p_profile_id uuid, p_requester_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $function$
  select (select auth.uid()) is not null and exists (
    select 1 from public.member_profiles mp
    where mp.id = p_profile_id
      and (p_requester_id = (select auth.uid())
        or mp.created_by = (select auth.uid())
        or mp.profile_owner_id = (select auth.uid()))
      and not private.has_member_block_between(p_requester_id, coalesce(mp.profile_owner_id, mp.created_by))
  );
$function$;

create or replace function private.can_respond_to_contact_request(p_profile_id uuid, p_requester_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $function$
  select (select auth.uid()) is not null and exists (
    select 1 from public.member_profiles mp
    where mp.id = p_profile_id
      and (mp.created_by = (select auth.uid()) or mp.profile_owner_id = (select auth.uid()))
      and not private.has_member_block_between(p_requester_id, coalesce(mp.profile_owner_id, mp.created_by))
  );
$function$;

create or replace function private.is_valid_accepted_contact_pair(
  p_contact_request_id uuid, p_requester_id uuid, p_recipient_id uuid
)
returns boolean language sql stable security definer set search_path = ''
as $function$
  select (select auth.uid()) is not null
    and ((select auth.uid()) = p_requester_id or (select auth.uid()) = p_recipient_id)
    and exists (
      select 1
      from public.contact_requests cr
      join public.member_profiles mp on mp.id = cr.profile_id
      where cr.id = p_contact_request_id
        and cr.status = 'accepted'
        and cr.requester_id = p_requester_id
        and coalesce(mp.profile_owner_id, mp.created_by) = p_recipient_id
        and not private.has_member_block_between(p_requester_id, p_recipient_id)
    );
$function$;

revoke all on function private.can_request_contact_profile(uuid) from public, anon, authenticated;
revoke all on function private.can_read_contact_request(uuid, uuid) from public, anon, authenticated;
revoke all on function private.can_respond_to_contact_request(uuid, uuid) from public, anon, authenticated;
revoke all on function private.is_valid_accepted_contact_pair(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function private.can_request_contact_profile(uuid) to authenticated;
grant execute on function private.can_read_contact_request(uuid, uuid) to authenticated;
grant execute on function private.can_respond_to_contact_request(uuid, uuid) to authenticated;
grant execute on function private.is_valid_accepted_contact_pair(uuid, uuid, uuid) to authenticated;

-- Return only the other participant for accepted requests involving auth.uid().
create or replace function public.get_my_accepted_contact_participants()
returns table (contact_request_id uuid, requester_id uuid, recipient_id uuid)
language sql stable security definer set search_path = ''
as $function$
  select cr.id, cr.requester_id,
    case when cr.requester_id = (select auth.uid())
      then coalesce(mp.profile_owner_id, mp.created_by)
      else cr.requester_id
    end as recipient_id
  from public.contact_requests cr
  join public.member_profiles mp on mp.id = cr.profile_id
  where (select auth.uid()) is not null
    and cr.status = 'accepted'
    and (cr.requester_id = (select auth.uid())
      or mp.created_by = (select auth.uid())
      or mp.profile_owner_id = (select auth.uid()))
    and not private.has_member_block_between(
      cr.requester_id, coalesce(mp.profile_owner_id, mp.created_by)
    )
  order by cr.created_at desc
  limit 50;
$function$;
revoke all on function public.get_my_accepted_contact_participants() from public, anon;
grant execute on function public.get_my_accepted_contact_participants() to authenticated;

-- Contact request policies no longer read ownership columns as the caller.
drop policy if exists "Members can request contact" on public.contact_requests;
create policy "Members can request contact" on public.contact_requests
for insert to authenticated
with check (requester_id = (select auth.uid()) and private.can_request_contact_profile(profile_id));

drop policy if exists "Participants can read contact requests" on public.contact_requests;
create policy "Participants can read contact requests" on public.contact_requests
for select to authenticated
using (private.can_read_contact_request(profile_id, requester_id));

drop policy if exists "Recipient can respond" on public.contact_requests;
create policy "Recipient can respond" on public.contact_requests
for update to authenticated
using (status = 'pending' and private.can_respond_to_contact_request(profile_id, requester_id))
with check (status = any (array['accepted'::text, 'declined'::text])
  and private.can_respond_to_contact_request(profile_id, requester_id));

-- Conversation creation also validates the accepted pair inside a private helper.
drop policy if exists "Accepted connection participants create conversation" on public.member_conversations;
create policy "Accepted connection participants create conversation" on public.member_conversations
for insert to authenticated
with check (private.is_valid_accepted_contact_pair(contact_request_id, requester_id, recipient_id));

-- Stage 1: install the server-side ownership helpers and RPC while keeping the
-- legacy table-wide SELECT grant in place. This lets the old dashboard continue
-- working until the RPC-based dashboard is deployed. A later migration performs
-- the final column-privacy cutover.
do $verification$
begin
  if not has_table_privilege(
    'authenticated', 'public.member_profiles', 'SELECT'
  ) then
    raise exception 'Expected legacy member_profiles SELECT grant before dashboard cutover';
  end if;

  if not has_column_privilege('authenticated', 'public.member_profiles', 'full_name', 'SELECT')
    or not has_column_privilege('authenticated', 'public.member_profiles', 'district', 'SELECT')
  then raise exception 'Required safe member_profiles columns are missing'; end if;

  if has_function_privilege('anon', 'public.get_my_accepted_contact_participants()', 'EXECUTE')
    or not has_function_privilege('authenticated', 'public.get_my_accepted_contact_participants()', 'EXECUTE')
  then raise exception 'Accepted-contact RPC grants are not correctly restricted'; end if;
end;
$verification$;
