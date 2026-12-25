-- Supabase production migration version 20261225165248.
-- Add the six missing B-tree indexes for foreign-key lookup performance.
-- This record mirrors the already-applied production migration.
-- IF NOT EXISTS keeps replay safe alongside the later 20261225170001 version.
-- No rows, constraints, policies, grants, or existing indexes are changed.

create index if not exists member_conversations_recipient_id_idx
  on public.member_conversations (recipient_id);

create index if not exists member_conversations_requester_id_idx
  on public.member_conversations (requester_id);

create index if not exists member_messages_sender_id_idx
  on public.member_messages (sender_id);

create index if not exists notifications_actor_id_idx
  on public.notifications (actor_id);

create index if not exists post_comments_author_id_idx
  on public.post_comments (author_id);

create index if not exists post_likes_user_id_idx
  on public.post_likes (user_id);
