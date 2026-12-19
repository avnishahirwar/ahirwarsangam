import fs from 'node:fs';

const stageMigration = fs.readFileSync('supabase/migrations/20261219130000_restore_member_profile_column_privacy.sql', 'utf8').toLowerCase();
const finalizeMigration = fs.readFileSync('supabase/migrations/20261219150000_finalize_member_profile_column_privacy.sql', 'utf8').toLowerCase();
const locationPrivacy = fs.readFileSync('supabase/migrations/202612190010_add_district_to_member_profiles.sql', 'utf8').toLowerCase();
const basePrivacy = fs.readFileSync('supabase/migrations/202612190002_secure_profile_search.sql', 'utf8').toLowerCase();
const en = fs.readFileSync('dashboard.html', 'utf8');
const hi = fs.readFileSync('hi/dashboard.html', 'utf8');
const admin = fs.readFileSync('assets/js/admin-panel.js', 'utf8');
const searchEn = fs.readFileSync('search.html', 'utf8');
const searchHi = fs.readFileSync('hi/search.html', 'utf8');
const errors = [];

function requireText(source, text, message) {
  if (!source.includes(text.toLowerCase())) errors.push(message);
}

// Stage 1 must add the privacy-safe RPC and policy helpers without cutting off
// the currently deployed dashboard's legacy column reads.
requireText(stageMigration, 'private.can_request_contact_profile(profile_id)', 'Contact-request inserts must use a server-side owner/block helper.');
requireText(stageMigration, 'private.can_read_contact_request(profile_id, requester_id)', 'Contact-request reads must use a server-side participant helper.');
requireText(stageMigration, 'private.can_respond_to_contact_request(profile_id, requester_id)', 'Contact-request responses must use a server-side recipient helper.');
requireText(stageMigration, 'private.is_valid_accepted_contact_pair(contact_request_id, requester_id, recipient_id)', 'Conversation creation must verify the accepted request participant pair.');
requireText(stageMigration, "cr.status = 'accepted'", 'The accepted-contact RPC must return accepted requests only.');
requireText(stageMigration, 'cr.requester_id = (select auth.uid())', 'The accepted-contact RPC must be scoped to the signed-in user.');
requireText(stageMigration, 'mp.created_by = (select auth.uid())', 'The accepted-contact RPC must match the profile creator.');
requireText(stageMigration, 'mp.profile_owner_id = (select auth.uid())', 'The accepted-contact RPC must match the profile owner.');
requireText(stageMigration, 'revoke all on function public.get_my_accepted_contact_participants() from public, anon', 'The accepted-contact RPC must not be executable by public or anon.');
requireText(stageMigration, 'grant execute on function public.get_my_accepted_contact_participants() to authenticated', 'The accepted-contact RPC must be executable by authenticated members.');
requireText(stageMigration, "has_table_privilege(\n    'authenticated', 'public.member_profiles', 'select'", 'Stage 1 must keep the legacy dashboard table grant until the new UI is deployed.');
if (/revoke\s+select\s+on\s+table\s+public\.member_profiles\s+from\s+authenticated/i.test(stageMigration)) {
  errors.push('Stage 1 must not revoke the legacy table-wide SELECT grant.');
}

// Stage 2 performs the access cutover after the RPC-based dashboard is live.
requireText(finalizeMigration, 'revoke select on table public.member_profiles from authenticated', 'Stage 2 must revoke the table-wide member_profiles SELECT grant.');
requireText(finalizeMigration, "has_table_privilege(\n    'authenticated', 'public.member_profiles', 'select'", 'Stage 2 must verify that inherited table-wide SELECT is also absent.');
for (const sensitive of ['date_of_birth', 'consent_confirmed_at', 'created_by', 'profile_owner_id']) {
  requireText(finalizeMigration, `has_column_privilege('authenticated', 'public.member_profiles', '${sensitive}', 'select')`, 'Stage 2 must verify that ' + sensitive + ' is no longer selectable.');
}
requireText(finalizeMigration, "has_column_privilege('authenticated', 'public.member_profiles', 'full_name', 'select')", 'Stage 2 must retain required safe profile fields.');
requireText(finalizeMigration, "has_column_privilege('authenticated', 'public.member_profiles', 'district', 'select')", 'Stage 2 must retain district search access.');
requireText(finalizeMigration, "has_function_privilege('anon', 'public.get_my_accepted_contact_participants()', 'execute')", 'Stage 2 must verify the RPC remains private from anon.');

requireText(basePrivacy, 'grant select (', 'The original safe member profile column allow-list must remain in place.');
requireText(basePrivacy, 'create or replace view public.public_member_profiles', 'The privacy-safe profile search view must remain available.');

for (const sensitive of ['date_of_birth', 'consent_confirmed_at', 'created_by', 'profile_owner_id']) {
  const allow = basePrivacy.match(/grant\s+select\s*\(([\s\S]*?)\)\s*on\s+public\.member_profiles\s+to\s+authenticated/i);
  if (allow && allow[1].toLowerCase().includes(sensitive)) {
    errors.push('The original SELECT allow-list must exclude ' + sensitive + '.');
  }
}
if (/grant\s+select\s+on\s+public\.member_profiles\s+to\s+authenticated/i.test(stageMigration + '\n' + finalizeMigration)) {
  errors.push('The privacy migrations must not re-grant table-wide SELECT.');
}

const baseGrants = [...basePrivacy.matchAll(/grant\s+select\s*\(([\s\S]*?)\)\s*on\s+public\.member_profiles\s+to\s+authenticated/gi)];
const locationGrants = [...locationPrivacy.matchAll(/grant\s+select\s*\(([\s\S]*?)\)\s*on\s+public\.member_profiles\s+to\s+authenticated/gi)];
const allowedColumns = new Set([...baseGrants, ...locationGrants].flatMap(grant => grant[1].split(',')).map(column => column.trim().toLowerCase()).filter(Boolean));
requireText(locationPrivacy, 'grant select (country_iso3, admin1_code, admin2_region, admin2_code, district)', 'The additive location migration must preserve explicitly granted safe district fields.');
for (const [label, source] of [['English dashboard', en], ['Hindi dashboard', hi], ['Admin panel', admin]]) {
  const selects = [...source.matchAll(/\.from\(['\"]member_profiles['\"]\)\.select\(['\"]([^'\"]+)['\"]\)/gi)];
  if (!selects.length) errors.push(label + ' must retain its expected member_profiles read path.');
  for (const match of selects) {
    const columns = match[1].split(',').map(column => column.trim().toLowerCase());
    if (columns.includes('*') || columns.some(column => !allowedColumns.has(column))) {
      errors.push(label + ' selects a column outside the safe member_profiles allow-list: ' + match[1]);
    }
  }
  if (label !== 'Admin panel') {
    requireText(source, "client.rpc('get_my_accepted_contact_participants')", label + ' must use the scoped accepted-contact RPC.');
  }
  if (/from\(['\"]member_profiles['\"]\)\.select\(['\"]created_by,profile_owner_id['\"]\)/i.test(source)) {
    errors.push(label + ' must not select creator or profile-owner account IDs.');
  }
}
requireText(searchEn, ".from('public_member_profiles')", 'English public search must use the privacy-safe profile view.');
requireText(searchHi, ".from('public_member_profiles')", 'Hindi public search must use the privacy-safe profile view.');

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('Validated staged member-profile RPC rollout, final column grants, and privacy-safe dashboard reads.');
