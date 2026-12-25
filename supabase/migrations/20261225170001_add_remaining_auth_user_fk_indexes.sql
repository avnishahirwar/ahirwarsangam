-- Add explicit indexes for the remaining foreign keys that reference auth.users.
-- Additive and non-destructive: no rows, policies, grants, or existing indexes are changed.
-- These indexes prevent full scans when parent auth users are updated or deleted.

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
