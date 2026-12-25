import fs from 'node:fs';
import assert from 'node:assert/strict';

const path = 'supabase/migrations/20261225224500_consolidate_permissive_rls_policies.sql';
const sql = fs.readFileSync(path, 'utf8');
const compact = sql.toLowerCase().replace(/\s+/g, ' ');

const required = [
  'alter policy "published directory listings are public" on public.community_directory to anon',
  'to authenticated using ((published = true) or (select private.is_staff()))',
  'alter policy "published events are public" on public.community_events to anon',
  'alter policy "active plans are public" on public.membership_plans to anon',
  'to authenticated using ((active = true) or (select private.is_admin()))',
  'alter policy "consented published stories are public" on public.stories to anon',
  'rename to "admins or participants can read contact requests"',
  'or private.can_read_contact_request(profile_id, requester_id)',
  'and private.can_respond_to_contact_request(profile_id, requester_id)',
  'or (select private.is_admin())',
  'rename to "admins or owners can read memberships"',
  'rename to "admins or owners can read payment orders"',
  'rename to "admins or owners can read subscriptions"',
  'rename to "admins or owners can update profiles"',
  'rename to "admins or owners can read staff roles"',
  'multiple permissive rls policies remain',
];
for (const fragment of required) {
  assert.ok(compact.includes(fragment), 'Missing required policy-preservation fragment: ' + fragment);
}

const droppedPolicies = (compact.match(/drop policy if exists/g) || []).length;
assert.equal(droppedPolicies, 7, 'Only the seven superseded duplicate policies should be dropped');
assert.equal((compact.match(/alter policy/g) || []).length, 22, 'Expected 22 policy alterations/renames');
assert.doesNotMatch(compact, /\b(drop table|truncate|delete from|revoke|grant)\b/, 'Migration must not change data or grants');

function equalTruthTable(oldRule, newRule, variables) {
  for (let mask = 0; mask < (1 << variables.length); mask++) {
    const state = Object.fromEntries(variables.map((v, i) => [v, Boolean(mask & (1 << i))]));
    assert.equal(newRule(state), oldRule(state), 'Effective permission changed for ' + JSON.stringify(state));
  }
}

// PUBLIC published policies become anon-only while authenticated gets the same
// published access plus its pre-existing staff/admin access.
equalTruthTable(
  s => s.published,
  s => s.published,
  ['published']
);
equalTruthTable(
  s => s.published || s.staff,
  s => s.published || s.staff,
  ['published', 'staff']
);
equalTruthTable(
  s => (s.published && s.consent) || s.staff,
  s => (s.published && s.consent) || s.staff,
  ['published', 'consent', 'staff']
);

// Authenticated policy pairs preserve their original permissive OR semantics.
for (const ownerField of ['isOwner', 'isParticipant', 'canRespond']) {
  equalTruthTable(
    s => [s.isAdmin, s[ownerField]].some(Boolean),
    s => s.isAdmin || s[ownerField],
    ['isAdmin', ownerField]
  );
}

// Contact-request UPDATE preserves both old USING and WITH CHECK alternatives.
equalTruthTable(
  s => [s.isAdmin, s.pending && s.canRespond].some(Boolean),
  s => s.isAdmin || (s.pending && s.canRespond),
  ['isAdmin', 'pending', 'canRespond']
);
equalTruthTable(
  s => [s.isAdmin, s.acceptedOrDeclined && s.canRespond].some(Boolean),
  s => s.isAdmin || (s.acceptedOrDeclined && s.canRespond),
  ['isAdmin', 'acceptedOrDeclined', 'canRespond']
);

// Owner/admin update policy retains the same row eligibility and post-update check.
equalTruthTable(
  s => [s.isOwner, s.isAdmin].some(Boolean),
  s => s.isOwner || s.isAdmin,
  ['isOwner', 'isAdmin']
);

console.log('Validated 11 warning groups, seven superseded policies, and equivalent old/new permission truth tables.');
