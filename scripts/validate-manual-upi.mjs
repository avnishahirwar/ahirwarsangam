import fs from 'node:fs';

const read = (path) => fs.readFileSync(path, 'utf8');
const config = read('assets/js/supabase-config.js');
const english = read('membership.html');
const hindi = read('hi/membership.html');
const admin = read('assets/js/admin-panel.js');
const createOrder = read('supabase/functions/create-upi-order/index.ts');
const submitReference = read('supabase/functions/submit-upi-payment-reference/index.ts');
const verifyAdmin = read('supabase/functions/admin-verify-upi-payment/index.ts');

const checks = [
  [config.includes('manualUpiEnabled: false'), 'Manual UPI must stay disabled by default'],
  [english.includes("create-upi-order") && english.includes("submit-upi-payment-reference"), 'English membership page must use the secure UPI functions'],
  [hindi.includes("create-upi-order") && hindi.includes("submit-upi-payment-reference"), 'Hindi membership page must use the secure UPI functions'],
  [createOrder.includes('provider: "upi_manual"') && createOrder.includes('amount_paise > 200000'), 'UPI orders must be server-created and capped at ₹2,000'],
  [submitReference.includes('.eq("user_id", user.id)') && submitReference.includes('.is("provider_payment_id", null)'), 'Members may submit a UTR only for their own pending order'],
  [!submitReference.includes('status: "paid"'), 'A member-submitted UTR must never mark an order paid'],
  [verifyAdmin.includes('role?.role !== "admin"') && verifyAdmin.includes('confirmBankCredit !== true'), 'Only an Admin can explicitly confirm bank credit'],
  [verifyAdmin.includes('upsert(') && verifyAdmin.includes('payment_order_id'), 'Membership activation must be idempotent per order'],
  [admin.includes('admin-verify-upi-payment') && admin.includes("r.provider==='upi_manual'"), 'Admin ledger must expose manual UPI review only for UPI orders'],
];

const failures = checks.filter(([ok]) => !ok).map(([,message]) => message);
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log('Manual UPI security and bilingual flow checks passed.');
