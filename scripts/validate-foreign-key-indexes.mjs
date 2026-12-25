import fs from 'node:fs';
import assert from 'node:assert/strict';

const file = 'supabase/migrations/20261225170001_add_remaining_auth_user_fk_indexes.sql';
const sql = fs.readFileSync(file, 'utf8');

const expected = [
  ['member_conversations', 'recipient_id'],
  ['member_conversations', 'requester_id'],
  ['member_messages', 'sender_id'],
  ['notifications', 'actor_id'],
  ['post_comments', 'author_id'],
  ['post_likes', 'user_id'],
];

for (const [table, column] of expected) {
  const indexName = table + '_' + column + '_idx';
  const pattern = new RegExp(
    'create\\s+index\\s+if\\s+not\\s+exists\\s+' + indexName +
    '\\s+on\\s+public\\.' + table + '\\s*\\(\\s*' + column + '\\s*\\)',
    'i'
  );
  assert.match(sql, pattern, 'Missing additive index ' + indexName);
}

assert.equal((sql.match(/create\\s+index\\s+if\\s+not\\s+exists/gi) || []).length, 6);
assert.doesNotMatch(sql, /\\b(drop|delete|truncate|alter\\s+policy)\\b/i);
console.log('Validated six additive foreign-key indexes; no destructive statements found.');
