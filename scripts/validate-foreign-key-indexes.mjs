import fs from 'node:fs';
import assert from 'node:assert/strict';

const files = [
  'supabase/migrations/20261225165248_add_missing_foreign_key_lookup_indexes.sql',
  'supabase/migrations/20261225165322_add_remaining_auth_user_fk_indexes.sql',
  'supabase/migrations/20261225170001_add_remaining_auth_user_fk_indexes.sql',
];

const expected = [
  ['member_conversations', 'recipient_id'],
  ['member_conversations', 'requester_id'],
  ['member_messages', 'sender_id'],
  ['notifications', 'actor_id'],
  ['post_comments', 'author_id'],
  ['post_likes', 'user_id'],
];

for (const file of files) {
  const sql = fs.readFileSync(file, 'utf8');
  const normalized = sql.toLowerCase().split(/\n/).map(line => line.trim()).join(' ');
  for (const [table, column] of expected) {
    const indexName = table + '_' + column + '_idx';
    const statement = 'create index if not exists ' + indexName +
      ' on public.' + table + ' (' + column + ')';
    assert.ok(normalized.includes(statement), file + ': missing additive index ' + indexName);
  }
  assert.equal(normalized.split('create index if not exists').length - 1, 6,
    file + ': expected exactly six idempotent index statements');
  const lower = sql.toLowerCase();
  for (const forbidden of ['drop ', 'delete ', 'truncate ', 'alter policy']) {
    assert.ok(!lower.includes(forbidden), file + ': unexpected destructive statement: ' + forbidden);
  }
}

console.log('Validated all three Supabase migration records: six additive indexes each; no destructive statements.');
