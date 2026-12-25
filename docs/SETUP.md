# Ahirwar Sangam — Production & Backend Setup

## Current architecture
- Static bilingual website: English primary, Hindi secondary.
- Hosting: Cloudflare Pages Free, project `ahirwarsamaj`, repository-connected to `main`.
- Production domain: https://ahirwarsangam.com/ (also https://www.ahirwarsangam.com/).
- Cloudflare Pages fallback hostname: https://ahirwarsamaj.pages.dev.
- Both custom domains were verified active in Cloudflare on 25 December 2026. The Pages project keeps the legacy project name `ahirwarsamaj`; do not buy another domain or change DNS to match that label.
- Existing Supabase project: `ahirwar-matrimony` (Free organization, restored and ACTIVE_HEALTHY).
- Additive database migrations preserve the legacy `profiles`, `favorites`, and `subscriptions` tables.
- Supabase Auth, RLS-protected family/self profiles, member-only search, contact requests, moderation, events, directory, reports and membership ledgers.
- Both Razorpay Edge Functions (`create-razorpay-order` and `verify-razorpay-payment`) are deployed with JWT verification required. Payment secrets are not configured, and the website payment feature flag remains false. No payments are accepted.
- GitHub Actions runs static quality validation only. Cloudflare Pages handles automatic deployment from GitHub.

## Cloudflare Pages deployment
1. The Cloudflare Pages project already exists: `ahirwarsamaj`.
2. It is connected to the GitHub repository `avnishahirwar/ahirwarsangam` (the project name `ahirwarsamaj` is a legacy Cloudflare label), production branch `main`.
3. Every push to `main` triggers a Cloudflare production deployment.
4. Production address: https://ahirwarsangam.com/ (www alias also active); fallback Pages address: https://ahirwarsamaj.pages.dev.
5. Project is configured as a static site (build command `exit 0`, output directory `.`); no build service or paid plan was selected.
6. Verify deployment state in Cloudflare Dashboard → Workers & Pages → ahirwarsamaj → Deployments.

GitHub Pages was not used because the GitHub integration could validate the repository but could not create the Pages site (the Pages API returned `Resource not accessible by integration`). The GitHub workflow is now CI validation only; it no longer attempts a GitHub Pages deploy.

## Domain and indexing
- The production custom domains `https://ahirwarsangam.com/` and `https://www.ahirwarsangam.com/` are active in Cloudflare Pages (verified 25 December 2026).
- `https://ahirwarsamaj.pages.dev` remains the Cloudflare Pages fallback hostname; do not treat a feature-branch preview as the production site.
- The homepage currently uses `index,follow`; private account/admin pages remain `noindex,nofollow`. Keep canonical URLs pointed to `ahirwarsangam.com`.
- Before Search Console submission, validate every sitemap URL, canonical and hreflang pair on the live domain. Keep `robots.txt` accessible so crawlers can discover the sitemap and noindex instructions for private pages.

## Supabase Auth URLs
In Supabase Dashboard → Authentication → URL Configuration (manual dashboard action still needs verification):
- Set Site URL to `https://ahirwarsangam.com`.
- Add Redirect URL `https://ahirwarsangam.com/dashboard.html`.
- Add Redirect URL `https://ahirwarsangam.com/hi/dashboard.html`.
- Also allow the equivalent `www` routes: `https://www.ahirwarsangam.com/dashboard.html` and `https://www.ahirwarsangam.com/hi/dashboard.html`.
- Keep email confirmation enabled. The current `auth.html` notice names these values, but the Auth Dashboard configuration and an end-to-end signup/sign-in/redirect test have not been verified. Do not call registration launch-ready until both are completed.

Email confirmation should remain enabled. SMS OTP is not configured; use email/password until a free, secure SMS option is verified.

## Admin bootstrap
The owner account and initial `admin` role were created and verified on 19 December 2026. Do not repeat the bootstrap INSERT or create another admin account. To check existing access after Auth URL settings are confirmed, sign in at `https://ahirwarsangam.com/auth.html?mode=login` and open `https://ahirwarsangam.com/admin.html`. Do not grant admin to any other account without explicit approval.

The public repository does not contain service-role credentials. Never paste service-role keys or Razorpay secrets into browser code, GitHub, chat, or documentation.

## Legal and grievance readiness
- The Consumer Protection (E-Commerce) (Amendment) Rules, 2026 are notified to take effect on 1 January 2027. Counsel should confirm whether the Ahirwar Sangam service model falls within their scope before paid launch.
- If applicable, the amended rules call for prominent display of the platform's legal name, principal geographic address, website details, customer-care contacts and grievance-officer contacts; complaint acknowledgement is due within 48 hours and resolution within one month.
- Current legal pages list an email contact only; a public customer-care/support phone number is not present. The operator's legal identity/principal address, named grievance-officer designation and contact details (including a working phone/mobile number), and legal-policy review must be confirmed before payments or broader public onboarding.

## Payment gateway status
- Checkout is disabled in the frontend (`paymentsEnabled: false`), and there are zero rows in `payment_orders` and `memberships`.
- No Cashfree adapter or checkout integration is present in the GitHub repository. Cashfree merchant eligibility for this matrimony/community model is not yet confirmed; obtain written confirmation for the exact business model before building or enabling checkout.
- Membership prices are proposals for fixed-term, one-time access; automatic recurring billing is not approved.
- Do not add provider secrets, submit merchant KYC, switch payment flags, or activate live payments without written provider eligibility, final legal policies, test-mode verification and explicit owner launch approval.

## Razorpay
Read `docs/RAZORPAY_SETUP.md`. Razorpay checkout remains disabled. The deployed `create-razorpay-order` and `verify-razorpay-payment` functions require an authenticated user plus server-side credentials, which are not configured. Do not submit KYC for a matrimony business without written eligibility clearance from Razorpay.

## Security notes
- Supabase advisor checks re-run on 25 December 2026: no health findings; the security advisor reports leaked-password protection disabled. The performance advisor reports 6 foreign-key indexes missing, 11 multiple-permissive-policy combinations and 19 indexes currently unused. The unused-index warnings are not a reason to drop indexes on an empty/new workload. Do not consolidate RLS policies or alter grants without targeted regression tests.
- Enable leaked-password protection in Supabase Dashboard → Authentication → Password Security before public launch.
- Matrimonial profile search is authenticated-only.
- Exact date of birth, account owner IDs and payment secrets are not exposed in the public profile view.
- Profile publication is moderator-controlled.
- Photos use a private storage bucket; do not make the bucket public.
- Legacy public profile listing has been restricted; authenticated users can read their own legacy profile row only.
- Legacy users cannot directly create or edit subscription records; payment activation must happen through trusted server-side verification.
- Public directory, event and story content must be reviewed before publication.
- The latest critical-severity check was empty; the warning-level items listed above remain open for remediation.

## Real-person photography and consent
- Use actual photographs of real Ahirwar Samaj members/community participants only with informed, documented permission covering this website and the intended use.
- Never use AI-generated faces or stock photographs as if they depict Ahirwar members, couples, families, or real member stories.
- Do not expose matrimonial/profile photos or identifiable family/event photos without consent. Do not create or publish matrimonial profiles for anyone under 18.
- Existing illustrative imagery must not be represented as a real member. Replace it only after approved photographs are supplied; preserve the surrounding layout and content.
- Compress and size approved imagery for mobile and fast loading, and write accurate alt text without exposing private identifying details.

## Project separation, cost and change approval
- Treat `avnishahirwar/ahirwarsangam` as an independent website. Do not merge or share its code, database, storage, analytics, deployment or domains with Friendly Calculator (`https://friendlycalculator.in`).
- Preserve existing work. No removal, destructive change, feature disablement or reorganisation without the owner's explicit approval after explaining benefits and consequences.
- Use free hosting and service tiers. Do not create paid resources or incur recurring charges; domain registration is the only planned user expense.
- Keep English as the primary language and Hindi as the secondary language. Use the same wine-and-gold `अ` emblem and Ahirwar Samaj wordmark across navigation, login and footer surfaces.
- Location filters should support country → state/province/region → district/county where the source dataset has coverage, and permit manual entry when it does not.
- The free geoBoundaries Open API supplies worldwide administrative-area suggestions without an API key. Attribute geoBoundaries and honour the licence shown for each country boundary; coverage and available hierarchy levels vary, so retain manual location entry as a fallback.
- Proposed paid memberships remain fixed-term: Silver 30 days, Gold 60 days, Platinum 90 days. Free membership is always free. Current prices remain unchanged and payment processing stays disabled pending owner approval.
