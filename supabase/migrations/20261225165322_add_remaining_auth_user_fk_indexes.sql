-- Supabase production migration version 20261225165322.
-- Record the already-applied production migration add_remaining_auth_user_fk_indexes.
-- The same six B-tree indexes are also covered by migration 20261225165248.
-- IF NOT EXISTS preserves safe, idempotent replay; no rows, grants or policies change.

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
