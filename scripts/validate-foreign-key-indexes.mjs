import fs from 'node:fs';
import assert from 'node:assert/strict';

const file = 'supabase/migrations/20261225170001_add_remaining_auth_user_fk_indexes.sql';
const sql = fs.readFileSync(file, 'utf8');
const normalized = sql.toLowerCase().split(/\n/).map(line => line.trim()).join(' ');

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
  const statement = 'create index if not exists ' + indexName +
    ' on public.' + table + ' (' + column + ')';
  assert.ok(normalized.includes(statement), 'Missing additive index ' + indexName);
}

assert.equal(normalized.split('create index if not exists').length - 1, 6);
const lower = sql.toLowerCase();
for (const forbidden of ['drop ', 'delete ', 'truncate ', 'alter policy']) {
  assert.ok(!lower.includes(forbidden), 'Unexpected destructive statement: ' + forbidden);
}
console.log('Validated six additive foreign-key indexes; no destructive statements found.');
