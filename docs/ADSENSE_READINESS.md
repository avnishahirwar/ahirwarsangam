# Ahirwar Sangam — AdSense readiness and activation checklist

Updated: 26 December 2026

## Verified account and site evidence

- The repository and public root `/ads.txt` contain the seller declaration `google.com, pub-7201974268016404, DIRECT, f08c47fec0942fa0`.
- Gmail evidence from Google AdSense identifies `pub-7201974268016404` as the publisher account ID. The account was previously approved for a Blogger site in January 2025. A December 2026 AdSense rejection email refers to `friendlycalculator.in`, not Ahirwar Sangam.
- No account email or site-status evidence was found showing that `ahirwarsangam.com` has been added to AdSense or approved. A publisher ID in `ads.txt` does not by itself approve a domain or start ad serving.

## Changes prepared in this release

- Added Google's `google-adsense-account` site-verification meta tag to the English and Hindi homepages. This is a verification method, not an ad-serving tag.
- Added advertising-cookie, vendor and personalised-ad opt-out disclosures to the English and Hindi Privacy Policy.
- Added two new original, bilingual editorial guides: online matrimony safety and conversation questions before a match.
- Added both language pairs to the blog directories and sitemap. Reciprocal hreflang metadata and CI validation are included.
- Added a CI guard confirming the publisher declaration, site-verification meta, privacy disclosures and that ad scripts are absent from public profile, matrimony, sign-in, dashboard, admin and search pages.

## Why actual ad serving remains disabled

- Google AdSense account approval is not the same as site-specific approval. Google must accept `ahirwarsangam.com` in the AdSense Sites review. The available app connectors are read-only for Search Console and do not expose AdSense Sites review or Auto Ads configuration.
- No `adsbygoogle.js` script or ad unit has been placed yet. This is intentional: loading ad tags can cause cookies or tracking requests even when no ad is visibly rendered.
- Before serving personalised ads to users in the EEA, UK or Switzerland, Google requires a Google-certified CMP integrated with the IAB TCF. Configure Google Privacy & Messaging (or another certified CMP) in the AdSense account before any ad tags are loaded.
- Public member profiles are user-generated personal content and are deliberately excluded from ad placements. Google's guidance requires all user-generated content on pages with ad code to comply with its publisher policies and warns against monetising non-family-safe dating-profile content.

## Account-owner steps

1. Sign in to the existing Google AdSense account associated with publisher ID `pub-7201974268016404`.
2. Open Sites → Add site and enter `ahirwarsangam.com`. The `google-adsense-account` verification meta tag is now present on both homepages; select the available meta-tag verification method if prompted.
3. Submit the domain for Google review and wait for the site-specific status to become Ready. Google controls the review and does not guarantee approval or a decision date.
4. In Privacy & Messaging, configure the required Google-certified CMP / IAB TCF message for EEA, UK and Switzerland traffic. Review applicable US state privacy messages if serving those regions.
5. After the domain is Ready and CMP settings are configured, create one responsive display ad unit in AdSense for the public editorial guides only. Supply its numeric slot ID for implementation. Keep profiles, matrimony result listings, sign-in, dashboard, admin, search and forms excluded.
6. After the ad unit is installed on the editorial pages, check the public pages, ads.txt status, policy centre and ad rendering in the AdSense account.

Official references:
- Add a new site to AdSense: https://support.google.com/adsense/answer/12169212
- AdSense publisher ID and ads.txt: https://support.google.com/adsense/answer/105516 and https://support.google.com/adsense/answer/12171612
- Required privacy content: https://support.google.com/adsense/answer/1348695
- AdSense cookies: https://support.google.com/adsense/answer/7549925
- EEA / UK / Switzerland certified CMP requirements: https://support.google.com/adsense/answer/13554116
- User-generated content guidance: https://support.google.com/adsense/answer/1355699
- Dating and profile-content guidance: https://support.google.com/adsense/answer/3011913

## Current status

Site-verification code and editorial/privacy preparation: implemented in this PR.
AdSense site added / site review requested / site approved / CMP verified / ad unit created / ads serving: not yet completed or verified.
