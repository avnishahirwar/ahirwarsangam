# Ahirwar Samaj — Free Preview & Backend Setup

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

## Temporary preview indexing
- Public HTML pages include `noindex,nofollow` while using the temporary `pages.dev` host. This lets crawlers read the noindex directive without allowing the preview to be indexed.
- `robots.txt` allows public pages to be crawled for noindex discovery and disallows private account/admin routes; it does not block the entire site.
- Canonical metadata is reserved for the intended future domain. Do not submit the preview URL to Search Console.
- After `ahirwarsamaj.com` is attached and verified, complete legal, consent, authentication and security launch checks first. Then review and remove temporary noindex directives, verify canonical URLs and sitemap, and only then submit the sitemap to Search Console. Check registrar ownership before purchasing the domain again.

## Supabase Auth URLs
In Supabase Dashboard → Authentication → URL Configuration:
- Set Site URL to `https://ahirwarsamaj.pages.dev`.
- Add Redirect URL `https://ahirwarsamaj.pages.dev/dashboard.html`.
- Add Redirect URL `https://ahirwarsamaj.pages.dev/hi/dashboard.html`.
- After the custom domain is purchased and verified, update Site URL and allowlist to the exact HTTPS domain and both dashboard routes.

Email confirmation should remain enabled. SMS OTP is not configured; use email/password until a free, secure SMS option is verified.

## Admin bootstrap
1. Open https://ahirwarsamaj.pages.dev/auth.html and register your own account.
2. Confirm the email and sign in once. This requires the Supabase Auth URL configuration above.
3. In Supabase SQL Editor, look up your own Auth user ID:
   `select id, email from auth.users where email = 'YOUR_ACCOUNT_EMAIL';`
4. Insert only your own account as the initial admin:
   `insert into public.user_roles(user_id, role) values ('YOUR_AUTH_USER_UUID','admin') on conflict (user_id) do update set role = excluded.role;`
5. Visit `https://ahirwarsamaj.pages.dev/admin.html`. Do not assign admin to any unverified account.

The public repository does not contain service-role credentials. Never paste service-role keys or Razorpay secrets into browser code, GitHub, chat, or documentation.

## Razorpay
Read `docs/RAZORPAY_SETUP.md`. Payment is not live. The deployed checkout functions require authenticated users plus server-side Razorpay credentials and Supabase service credentials. The frontend is explicitly disabled; no order can be created until secrets and the payment flag are deliberately configured. Only configure them in the provider's secure Edge Function secret store. Complete merchant KYC, test mode, refund terms, support details, and owner review before live mode.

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
- Treat `avnishahirwar/ahirwarsamaj` as an independent website. Do not merge or share its code, database, storage, analytics, deployment or domains with Friendly Calculator (`https://friendlycalculator.in`).
- Preserve existing work. No removal, destructive change, feature disablement or reorganisation without the owner's explicit approval after explaining benefits and consequences.
- Use free hosting and service tiers. Do not create paid resources or incur recurring charges; domain registration is the only planned user expense.
- Keep English as the primary language and Hindi as the secondary language. Use the same wine-and-gold `अ` emblem and Ahirwar Samaj wordmark across navigation, login and footer surfaces.
- Location filters should support country → state/province/region → district/county where the source dataset has coverage, and permit manual entry when it does not.
- The free geoBoundaries Open API supplies worldwide administrative-area suggestions without an API key. Attribute geoBoundaries and honour the licence shown for each country boundary; coverage and available hierarchy levels vary, so retain manual location entry as a fallback.
- Proposed paid memberships remain fixed-term: Silver 30 days, Gold 60 days, Platinum 90 days. Free membership is always free. Current prices remain unchanged and payment processing stays disabled pending owner approval.
