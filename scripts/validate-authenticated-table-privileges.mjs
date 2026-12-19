import fs from 'node:fs';

const migrationPath = 'supabase/migrations/20261219170000_revoke_authenticated_nonclient_table_privileges.sql';
const sql = fs.readFileSync(migrationPath, 'utf8').toLowerCase();
const tables = ['community_directory', 'community_events', 'membership_plans', 'reports', 'stories'];
const revoked = ['truncate', 'references', 'trigger', 'maintain'];
const retained = ['select', 'insert', 'update', 'delete'];
const errors = [];

if (!sql.includes('revoke truncate, references, trigger, maintain on table')) {
  errors.push('Migration must revoke TRUNCATE, REFERENCES, TRIGGER and MAINTAIN together.');
}
if (!sql.includes('from authenticated')) errors.push('Revocation must target authenticated.');
for (const table of tables) {
  if (!sql.includes('public.' + table)) errors.push('Missing table: ' + table);
}
for (const privilege of revoked) {
  if (!sql.includes("'" + privilege + "')")) {
    errors.push('Migration must verify authenticated ' + privilege.toUpperCase() + ' is disabled.');
  }
}
for (const privilege of retained) {
  if (!sql.includes("'" + privilege + "')")) {
    errors.push('Migration must preserve authenticated ' + privilege.toUpperCase() + ' CRUD grants.');
  }
}
if (!sql.includes('and not c.relrowsecurity')) errors.push('Migration must verify RLS remains enabled.');
for (const privilege of revoked) {
  if (sql.includes('grant ' + privilege + ' to authenticated')) {
    errors.push('Migration must not restore ' + privilege.toUpperCase() + ' to authenticated.');
  }
}
if (errors.length) {
  console.error(errors.join('\\n'));
  process.exit(1);
}
console.log('Validated least-privilege authenticated grants; CRUD and RLS are preserved.');
