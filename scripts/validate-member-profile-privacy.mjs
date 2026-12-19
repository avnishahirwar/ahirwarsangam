name: Validate Ahirwar Samaj
on:
  push:
    branches: [main]
  pull_request:
    branches: [main, security/bind-messaging-participants]
  workflow_dispatch:
permissions:
  contents: read
concurrency:
  group: site-validation-${{ github.ref }}
  cancel-in-progress: true
jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
        with:
          persist-credentials: false
      - name: Validate website pages and links
        run: node scripts/validate-site.mjs
      - name: Validate messaging security migrations
        run: node scripts/validate-messaging-security.mjs
      - name: Validate member profile privacy grants
        run: node scripts/validate-member-profile-privacy.mjs
      - name: Validate authenticated community table privileges
        run: node scripts/validate-community-truncate-privileges.mjs
      - name: Validate authenticated non-client table privileges
        run: node scripts/validate-authenticated-table-privileges.mjs
      - name: Check global location helper JavaScript syntax
        run: node --check assets/js/location-hierarchy.js
      - name: Validate global location data and bilingual picker
        run: node scripts/validate-location-data.mjs
      - name: Check admin panel JavaScript syntax
        run: node --check assets/js/admin-panel.js
      - name: Check public community listings JavaScript syntax
        run: node --check assets/js/community-listings.js
      - name: Validate published contact details
        run: |
          for file in contact.html privacy.html terms.html refund.html hi/contact.html hi/privacy.html hi/terms.html hi/refund.html; do
            grep -q 'Avnish Ahirwar' "$file"
            grep -q 'avnishahirwar415@gmail.com' "$file"
          done
          for file in contact.html privacy.html terms.html refund.html; do grep -q 'Bhopal, Madhya Pradesh, India' "$file"; done
          for file in hi/contact.html hi/privacy.html hi/terms.html hi/refund.html; do grep -q 'भोपाल, मध्य प्रदेश, भारत' "$file"; done
      - name: Validate critical project files
        run: |
          test -s index.html
          test -s hi/index.html
          test -s robots.txt
          test -s sitemap.xml
          test -s llms.txt
          test -s auth.html
          test -s dashboard.html
          test -s search.html
          test -s membership.html
          test -s admin.html
          test -s hi/admin.html
          test -s assets/js/admin-panel.js
          test -s docs/ADMIN_SETUP.md
          test -s supabase/functions/admin-user-directory/index.ts
          test -s supabase/migrations/20261219123000_admin_operational_console_access.sql
          test -s supabase/migrations/20261219124000_authenticated_member_profile_select_grant.sql
          test -s supabase/migrations/20261219120000_admin_staff_content_read_policies.sql
          test -s assets/js/location-hierarchy.js
          test -s assets/js/community-listings.js
          test -s events.html
          test -s directory.html
          test -s hi/events.html
          test -s hi/directory.html
          test -s contact.html
          test -s hi/contact.html
          test -s privacy.html
          test -s hi/privacy.html
          test -s supabase/migrations/202612190001_initial_schema.sql
          test -s supabase/migrations/202612190007_legacy_table_grants.sql
          test -s supabase/migrations/202612190009_global_location_and_short_memberships.sql
          test -s supabase/migrations/202612190010_add_district_to_member_profiles.sql
          test -s supabase/migrations/20261218194303_index_foreign_key_lookup_columns.sql
          test -s supabase/migrations/20261218194540_guard_member_profile_ownership.sql
          test -s supabase/migrations/20261219064821_bind_messaging_participants_and_recipients.sql
          test -s supabase/migrations/20261219065248_tighten_member_messaging_rls_and_grants.sql
          test -s supabase/migrations/20261219071000_revoke_anonymous_report_access.sql
          test -s supabase/migrations/20261219143000_restrict_anonymous_community_table_grants.sql
          test -s supabase/migrations/20261219160000_revoke_authenticated_community_truncate.sql
          test -s supabase/migrations/20261219170000_revoke_authenticated_nonclient_table_privileges.sql
          test -s supabase/migrations/20261219180000_scope_accepted_contact_rpc_definer.sql
          test -s scripts/validate-messaging-security.mjs
          test -s scripts/validate-community-truncate-privileges.mjs
          test -s scripts/validate-authenticated-table-privileges.mjs
          test -s supabase/migrations/20261219130000_restore_member_profile_column_privacy.sql
          test -s supabase/migrations/20261219150000_finalize_member_profile_column_privacy.sql
          test -s scripts/validate-member-profile-privacy.mjs
