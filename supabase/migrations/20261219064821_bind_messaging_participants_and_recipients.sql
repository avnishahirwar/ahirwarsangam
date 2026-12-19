-- Bind conversations and messages to the exact accepted connection participants.
-- This migration mirrors the already-applied production Supabase migration
-- 20261219064821_bind_messaging_participants_and_recipients.

drop policy if exists "Accepted connection participants create conversation" on public.member_conversations;
drop policy if exists "Block rule for conversation creation" on public.member_conversations;
create policy "Accepted connection participants create conversation"
on public.member_conversations
for insert
to authenticated
with check (
  (select auth.uid()) in (requester_id, recipient_id)
  and exists (
    select 1
    from public.contact_requests cr
    join public.member_profiles mp on mp.id = cr.profile_id
    where cr.id = member_conversations.contact_request_id
      and cr.status = 'accepted'
      and member_conversations.requester_id = cr.requester_id
      and member_conversations.recipient_id = coalesce(mp.profile_owner_id, mp.created_by)
  )
  and not private.has_member_block_between(requester_id, recipient_id)
);

drop policy if exists "Participants send messages in accepted conversations" on public.member_messages;
drop policy if exists "Block rule for sending messages" on public.member_messages;
create policy "Participants send messages in accepted conversations"
on public.member_messages
for insert
to authenticated
with check (
  sender_id = (select auth.uid())
  and exists (
    select 1
    from public.member_conversations c
    where c.id = member_messages.conversation_id
      and (
        (c.requester_id = member_messages.sender_id and c.recipient_id = member_messages.recipient_id)
        or
        (c.recipient_id = member_messages.sender_id and c.requester_id = member_messages.recipient_id)
      )
  )
  and not private.has_member_block_between(sender_id, recipient_id)
);
