import fs from 'node:fs';

const path = 'supabase/migrations/20261219160000_revoke_authenticated_community_truncate.sql';
const sql = fs.readFileSync(path, 'utf8').toLowerCase();
const tables = [
  'public.community_directory',
  'public.community_events',
  'public.membership_plans',
  'public.reports',
  'public.stories'
];
const errors = [];

if (!sql.includes('revoke truncate on table')) {
  errors.push('Migration must revoke only the TRUNCATE privilege.');
}
if (!sql.includes('from authenticated')) {
  errors.push('TRUNCATE must be revoked from the authenticated role.');
}
for (const table of tables) {
  if (!sql.includes(table)) errors.push('Migration is missing ' + table + '.');
  if (!sql.includes(`has_table_privilege('authenticated', '${table}', 'truncate')`)) {
    errors.push('Migration must verify TRUNCATE is denied on ' + table + '.');
  }
}
if (/\b(drop|delete|truncate)\s+(table|from)\b/i.test(sql)) {
  errors.push('Migration must not remove tables or rows.');
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('Validated least-privilege TRUNCATE revocation for community tables.');
