import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: cors });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return reply({ error: "Sign in required" }, 401);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const vpa = Deno.env.get("UPI_MERCHANT_VPA")?.trim();
  const payeeName = Deno.env.get("UPI_PAYEE_NAME")?.trim();
  if (!url || !anonKey || !serviceKey || !vpa || !payeeName) {
    return reply({ error: "Merchant UPI details are not configured. No payment order was created." }, 503);
  }
  if (!/^[A-Za-z0-9._-]{2,64}@[A-Za-z0-9.-]{2,64}$/.test(vpa) || payeeName.length < 2 || payeeName.length > 60) {
    return reply({ error: "Merchant UPI configuration is invalid. No payment order was created." }, 503);
  }

  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error: authError } = await caller.auth.getUser();
  if (authError || !user) return reply({ error: "Invalid session" }, 401);

  let body: { planCode?: string } = {};
  try { body = await req.json(); } catch { return reply({ error: "Invalid JSON" }, 400); }
  if (!["silver", "gold", "platinum"].includes(body.planCode ?? "")) {
    return reply({ error: "Invalid membership plan" }, 400);
  }

  const service = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: plan, error: planError } = await service
    .from("membership_plans")
    .select("code,name,amount_paise,active")
    .eq("code", body.planCode)
    .eq("active", true)
    .single();
  if (planError || !plan || plan.amount_paise <= 0) return reply({ error: "Membership plan unavailable" }, 404);

  // Keep this no-gateway route within the current zero-MDR merchant UPI threshold.
  if (plan.amount_paise > 200000) {
    return reply({ error: "This direct UPI route only supports payments up to ₹2,000. Contact support for this plan." }, 409);
  }

  const reference = "ASM" + crypto.randomUUID().replaceAll("-", "").slice(0, 18).toUpperCase();
  const { data: saved, error: saveError } = await service
    .from("payment_orders")
    .insert({
      user_id: user.id,
      plan_code: plan.code,
      provider: "upi_manual",
      provider_order_id: reference,
      amount_paise: plan.amount_paise,
      currency: "INR",
      status: "created",
    })
    .select("id")
    .single();
  if (saveError || !saved) return reply({ error: "Could not create a UPI order. Please try again." }, 500);

  return reply({
    orderId: saved.id,
    reference,
    amount: plan.amount_paise,
    currency: "INR",
    vpa,
    payeeName,
    planName: plan.name,
  });
});
