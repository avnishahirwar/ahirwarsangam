# Ahirwar Samaj

Global Ahirwar Samaj Matrimony & Community Platform — English primary, Hindi secondary.

## Live production site
- Primary domain: https://ahirwarsangam.com/
- WWW domain: https://www.ahirwarsangam.com/
- Cloudflare Pages hostname: https://ahirwarsamaj.pages.dev
- Cloudflare Pages project label: `ahirwarsamaj` (legacy project name); production branch: `main`.
- Both custom domains were verified as active in Cloudflare on 25 December 2026. Do not purchase another domain or change DNS merely to match the legacy Pages project label.
- Git repository: `avnishahirwar/ahirwarsangam`. Production is served from `main`; a feature-branch CI pass does not mean production has been updated.
- Latest production deployment verified in Cloudflare: 19 December 2026, commit `0891582f7490a3c16674dee1b2f7d0c248993bf5`. Re-check the production deployment after every future merge.

## Website pages
- English: `index.html`
- Hindi: `hi/index.html`
- Matrimony, About, FAQ, membership, directory, events, contact, blog and AI/developer integration pages.
- Auth, member dashboard, profile search and restricted admin console are included in English and Hindi where applicable.

## Backend
An existing Supabase project named `ahirwar-matrimony` was restored. Additive database migrations extend the existing schema with the family-aware profile system, privacy controls, contact requests, moderation, community content and membership ledger while preserving existing legacy tables. Supabase public URL and publishable key are configured in `assets/js/supabase-config.js`; no service-role key or payment secret is committed.

## Payments
Displayed proposal prices: Free ₹0, Silver ₹99/30 days, Gold ₹199/60 days, Platinum ₹399/90 days. Paid plans are fixed-term, one-time purchases, not automatic recurring debits. Razorpay checkout is disabled. The provider's current Merchant Terms list websites that promise online matchmaking as a prohibited business type; because this platform provides matrimonial discovery, written eligibility clearance is required before any Razorpay KYC submission. See `docs/RAZORPAY_ONBOARDING.md`. The authenticated `create-razorpay-order` and `verify-razorpay-payment` Edge Functions are deployed with JWT verification required. They return a configuration error until Razorpay server-side secrets are set. No payment orders or memberships exist in the database, and no charges have been taken. Cashfree is not integrated. Obtain written merchant-category eligibility for this exact matrimonial/community model before implementing or enabling a Cashfree checkout. Configure provider secrets only in Supabase's secure secret store after merchant onboarding, test-mode verification, policy review and explicit launch approval.

## Quality checks and security
GitHub Actions workflow `.github/workflows/deploy-pages.yml` runs HTML metadata, language and local-link validation. Cloudflare Pages performs the actual deployment. `_headers` adds baseline browser security headers. The primary homepage currently declares `index,follow`; account/admin routes remain `noindex,nofollow`. `robots.txt` allows crawlers to discover the public sitemap and disallows private account/admin routes. Validate canonical URLs, language alternates and sitemap entries on the live custom domain before Search Console submission.

## Setup
See `docs/SETUP.md`, `docs/RAZORPAY_SETUP.md` and `docs/ADMIN_SETUP.md`.

The bilingual Admin console includes moderation, community publishing, contact requests, plan management, read-only memberships/payments, limited legacy data, staff roles, member account directory and website-page links. Admin-only operations are protected by Supabase RLS; the member-account directory uses the JWT-verified `admin-user-directory` Edge Function.

## Important
Sample profile cards are design placeholders, not real members. The backend currently contains 1 Auth account, 1 legacy profile row and 2 member-profile rows; these have not been verified as consented public member listings. The public community directory, event and story tables currently contain zero rows. Do not publish any matrimonial profile or photograph without informed consent. Never commit service-role keys, passwords, Razorpay secrets or other credentials.

## Real-person photography and consent
- Use genuine photographs of real Ahirwar Samaj members/community participants only when the people depicted have given informed, documented permission for this website and the specific intended use.
- Do not use AI-generated people, synthetic faces, or generic stock photography as if they were Ahirwar members, couples, families, or success stories.
- Never publish a matrimonial profile photo, family photo, testimonial portrait, or identifiable event photo without the depicted person's permission. For minors, do not publish matrimonial profiles; obtain appropriate guardian consent before any separately approved community-event image.
- Until approved real photographs are supplied, keep existing imagery clearly illustrative or use neutral design treatments. Do not invent member identities, testimonials, or success stories.
- Optimise approved images for fast delivery (responsive dimensions, modern formats, compression) and provide accurate, non-identifying alt text where appropriate.

## Project separation and preservation rules
- This website is a standalone project in `avnishahirwar/ahirwarsangam`. Keep its source code, data, Supabase project, storage, domains, analytics and deployments separate from Friendly Calculator (`https://friendlycalculator.in`). Never merge, copy across, or point the two projects at one another's data or infrastructure.
- Preserve existing pages, content and features. Do not delete, disable, overwrite or reorganise existing functionality without the owner's explicit approval; first explain the benefits and trade-offs.
- Keep hosting and backend on free tiers. The user-authorised spend is the domain purchase only; do not enable paid products, subscriptions or add-ons without explicit approval.
