-- Tighten member messaging RLS and grants. Existing application flows only
-- insert connection/message data and update request status or message read_at.

-- Remove standalone permissive block-check policies. PostgreSQL ORs permissive
-- policies, so these checks must be part of the participant policies themselves.
drop policy if exists "Block rule for contact requests" on public.contact_requests;
drop policy if exists "Block rule for conversation visibility" on public.member_conversations;
drop policy if exists "Block rule for message visibility" on public.member_messages;
drop policy if exists "Block rule for marking messages read" on public.member_messages;

drop policy if exists "Members can request contact" on public.contact_requests;
create policy "Members can request contact"
on public.contact_requests
for insert
to authenticated
with check (
  requester_id = (select auth.uid())
  and exists (
    select 1
    from public.member_profiles p
    where p.id = contact_requests.profile_id
      and p.status = 'published'
      and not private.has_member_block_between(
        (select auth.uid()),
        coalesce(p.profile_owner_id, p.created_by)
      )
  )
);

drop policy if exists "Participants can read contact requests" on public.contact_requests;
create policy "Participants can read contact requests"
on public.contact_requests
for select
to authenticated
using (
  (
    requester_id = (select auth.uid())
    or exists (
      select 1
      from public.member_profiles p
      where p.id = contact_requests.profile_id
        and (
          p.created_by = (select auth.uid())
          or p.profile_owner_id = (select auth.uid())
        )
    )
  )
  and not exists (
    select 1
    from public.member_profiles p
    where p.id = contact_requests.profile_id
      and private.has_member_block_between(
        contact_requests.requester_id,
        coalesce(p.profile_owner_id, p.created_by)
      )
  )
);

drop policy if exists "Recipient can respond" on public.contact_requests;
create policy "Recipient can respond"
on public.contact_requests
for update
to authenticated
using (
  status = 'pending'
  and exists (
    select 1
    from public.member_profiles p
    where p.id = contact_requests.profile_id
      and (
        p.created_by = (select auth.uid())
        or p.profile_owner_id = (select auth.uid())
      )
      and not private.has_member_block_between(
        contact_requests.requester_id,
        coalesce(p.profile_owner_id, p.created_by)
      )
  )
)
with check (
  status in ('accepted', 'declined')
  and exists (
    select 1
    from public.member_profiles p
    where p.id = contact_requests.profile_id
      and (
        p.created_by = (select auth.uid())
        or p.profile_owner_id = (select auth.uid())
      )
      and not private.has_member_block_between(
        contact_requests.requester_id,
        coalesce(p.profile_owner_id, p.created_by)
      )
  )
);

drop policy if exists "Participants read own conversations" on public.member_conversations;
create policy "Participants read own conversations"
on public.member_conversations
for select
to authenticated
using (
  (select auth.uid()) in (requester_id, recipient_id)
  and not private.has_member_block_between(requester_id, recipient_id)
);

drop policy if exists "Participants read conversation messages" on public.member_messages;
create policy "Participants read conversation messages"
on public.member_messages
for select
to authenticated
using (
  exists (
    select 1
    from public.member_conversations c
    where c.id = member_messages.conversation_id
      and (select auth.uid()) in (c.requester_id, c.recipient_id)
      and (
        (c.requester_id = member_messages.sender_id and c.recipient_id = member_messages.recipient_id)
        or
        (c.recipient_id = member_messages.sender_id and c.requester_id = member_messages.recipient_id)
      )
      and not private.has_member_block_between(c.requester_id, c.recipient_id)
  )
);

drop policy if exists "Recipients mark messages read" on public.member_messages;
create policy "Recipients mark messages read"
on public.member_messages
for update
to authenticated
using (
  recipient_id = (select auth.uid())
  and exists (
    select 1
    from public.member_conversations c
    where c.id = member_messages.conversation_id
      and (select auth.uid()) in (c.requester_id, c.recipient_id)
      and not private.has_member_block_between(c.requester_id, c.recipient_id)
  )
)
with check (
  recipient_id = (select auth.uid())
  and exists (
    select 1
    from public.member_conversations c
    where c.id = member_messages.conversation_id
      and (select auth.uid()) in (c.requester_id, c.recipient_id)
      and not private.has_member_block_between(c.requester_id, c.recipient_id)
  )
);

-- Remove broad table privileges and restore only what the bilingual dashboard
-- uses. Column-level UPDATE grants prevent editing message content or identities.
revoke all privileges on table
  public.contact_requests,
  public.member_conversations,
  public.member_messages
from anon, authenticated;

revoke all privileges (status) on table public.contact_requests from authenticated;
revoke all privileges (read_at) on table public.member_messages from authenticated;

grant select on table public.contact_requests to authenticated;
grant insert (requester_id, profile_id, message) on table public.contact_requests to authenticated;
grant update (status) on table public.contact_requests to authenticated;

grant select on table public.member_conversations to authenticated;
grant insert (contact_request_id, requester_id, recipient_id) on table public.member_conversations to authenticated;

grant select on table public.member_messages to authenticated;
grant insert (conversation_id, sender_id, recipient_id, body) on table public.member_messages to authenticated;
grant update (read_at) on table public.member_messages to authenticated;
