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
  if (!url || !anonKey || !serviceKey) return reply({ error: "Payment service is not configured" }, 503);

  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error: authError } = await caller.auth.getUser();
  if (authError || !user) return reply({ error: "Invalid session" }, 401);

  let body: { orderId?: string; utr?: string } = {};
  try { body = await req.json(); } catch { return reply({ error: "Invalid JSON" }, 400); }
  const orderId = body.orderId?.trim();
  const utr = body.utr?.trim();
  if (!orderId || !utr || !/^[A-Za-z0-9-]{8,35}$/.test(utr)) {
    return reply({ error: "Enter a valid order and UPI transaction reference" }, 400);
  }

  const service = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: order, error: orderError } = await service
    .from("payment_orders")
    .select("id,provider,provider_payment_id,status")
    .eq("id", orderId)
    .eq("user_id", user.id)
    .eq("provider", "upi_manual")
    .maybeSingle();
  if (orderError || !order) return reply({ error: "UPI order was not found for this account" }, 404);
  if (order.status !== "created") return reply({ error: "This order is no longer accepting payment references" }, 409);

  if (order.provider_payment_id) {
    if (order.provider_payment_id.toLowerCase() === utr.toLowerCase()) {
      return reply({ submitted: true, status: "pending_verification" });
    }
    return reply({ error: "A transaction reference has already been submitted for this order" }, 409);
  }

  const { data: updated, error: updateError } = await service
    .from("payment_orders")
    .update({ provider_payment_id: utr })
    .eq("id", order.id)
    .eq("status", "created")
    .is("provider_payment_id", null)
    .select("id")
    .maybeSingle();
  if (updateError) {
    // The database's unique provider_payment_id constraint prevents reusing a UTR.
    return reply({ error: "This UPI reference could not be saved. Check that it has not already been used." }, 409);
  }
  if (!updated) return reply({ error: "The order changed. Refresh the page and check its status." }, 409);

  return reply({ submitted: true, status: "pending_verification" });
});
