# Direct merchant UPI payment setup

## Why this route

Ahirwar Sangam's current one-time plans are ₹99, ₹199 and ₹399. The Government of India's 15 September 2026 announcement says person-to-merchant UPI payments up to ₹2,000 remain free of MDR. This makes a bank-issued merchant UPI QR/VPA a potential zero-MDR collection route without a third-party payment gateway. It does not prove that every bank account/package is free: confirm the merchant account's exact charges with the acquiring bank before launch.

Official reference: https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2310586

## Important distinction

- Use a bank-issued **merchant** UPI ID/QR in the actual merchant's name. Do not use a personal P2P UPI ID or misclassify business collections.
- The current flow is manual: the site creates an order reference, the member pays through their UPI app, and enters the transaction reference/UTR. The payment stays pending. An Admin must find the matching credit in the merchant bank statement and explicitly approve it. A screenshot, browser redirect or user-entered UTR alone never activates a membership.
- Refunds for this route must be sent manually through the bank after review. Record the refund in the existing admin/payment operations process.
- The route is capped at ₹2,000 per order in the Edge Function. A future plan above that amount needs a fresh pricing/fee review.

## Required merchant details

Set these values as Supabase Edge Function environment secrets/configuration; do not commit them to Git:

- `UPI_MERCHANT_VPA`: bank-issued merchant UPI ID (for example, a placeholder such as `merchant@bank`, not a real account).
- `UPI_PAYEE_NAME`: verified merchant/payee display name shown by the bank.

The browser flag `manualUpiEnabled` in `assets/js/supabase-config.js` must remain `false` until the merchant VPA/name are configured, all three Edge Functions are deployed with JWT verification enabled, Admin bank-review is tested, the bank confirms merchant fee treatment, and the owner approves activation.

## Edge Functions

Deploy these source folders to the Ahirwar Sangam Supabase project:

- `create-upi-order`
- `submit-upi-payment-reference`
- `admin-verify-upi-payment`

They use the existing `payment_orders` and `memberships` tables and do not require a database migration. They require the existing server-side Supabase environment values: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`. Never put a service-role key in browser code or Git.

After deployment, set the two merchant values in Supabase Edge Function secrets/configuration. Keep the flag off until a full sandbox-like low-value live verification has been performed with the bank's approved merchant account and the owner has approved the go-live step.

## Admin review procedure

1. Compare the submitted UTR against the bank statement/merchant UPI transaction history.
2. Confirm the exact amount and payee credit, not just a screenshot or the payer's success screen.
3. Select **Verify bank credit & activate** only after the matching credit is visible. The server confirms the caller has the Admin role, records the payment as paid, and activates the fixed-term membership idempotently.
4. Reject only after reviewing the bank record. Investigate pending or delayed transactions before rejecting.

## Not included / launch gates

- The functions and UI are prepared in source but are not deployed by this PR. No UPI ID, QR image, bank account, credential or merchant detail is included.
- No payment is enabled by this change; `manualUpiEnabled` remains `false`.
- The merchant's legal name/form, principal postal address, named Grievance Officer/designation and public support phone must be completed and legal pages reviewed before checkout.
- Bank confirmation of merchant account classification/charges, KYC and written owner approval are required before enabling the flow.
