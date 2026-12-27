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
  if (!url || !anonKey || !serviceKey) return reply({ error: "Admin payment review is not configured" }, 503);

  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error: authError } = await caller.auth.getUser();
  if (authError || !user) return reply({ error: "Invalid session" }, 401);

  const service = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: role, error: roleError } = await service
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (roleError || role?.role !== "admin") return reply({ error: "Administrator permission required" }, 403);

  let body: { orderId?: string; decision?: string; confirmBankCredit?: boolean } = {};
  try { body = await req.json(); } catch { return reply({ error: "Invalid JSON" }, 400); }
  if (!body.orderId || !["approve", "reject"].includes(body.decision ?? "")) {
    return reply({ error: "Invalid payment review request" }, 400);
  }
  if (body.decision === "approve" && body.confirmBankCredit !== true) {
    return reply({ error: "Confirm that the matching funds are visible in the merchant bank statement" }, 400);
  }

  const { data: order, error: orderError } = await service
    .from("payment_orders")
    .select("id,user_id,plan_code,provider,provider_payment_id,status,paid_at")
    .eq("id", body.orderId)
    .eq("provider", "upi_manual")
    .maybeSingle();
  if (orderError || !order) return reply({ error: "Manual UPI order not found" }, 404);

  if (body.decision === "reject") {
    if (order.status !== "created") return reply({ error: "Only pending UPI orders can be rejected" }, 409);
    const { data: rejected, error: rejectError } = await service
      .from("payment_orders")
      .update({ status: "failed" })
      .eq("id", order.id)
      .eq("status", "created")
      .select("id")
      .maybeSingle();
    if (rejectError || !rejected) return reply({ error: "The payment claim could not be rejected" }, 409);
    return reply({ reviewed: true, status: "failed" });
  }

  if (!order.provider_payment_id) return reply({ error: "No UPI transaction reference has been submitted" }, 409);
  if (!["created", "paid"].includes(order.status)) return reply({ error: "This payment order cannot be activated" }, 409);

  let paidAt = order.paid_at;
  if (order.status === "created") {
    paidAt = new Date().toISOString();
    const { data: paid, error: payError } = await service
      .from("payment_orders")
      .update({ status: "paid", paid_at: paidAt })
      .eq("id", order.id)
      .eq("status", "created")
      .select("id")
      .maybeSingle();
    if (payError || !paid) {
      const { data: latest } = await service.from("payment_orders").select("status,paid_at").eq("id", order.id).single();
      if (latest?.status !== "paid") return reply({ error: "The payment record changed; review it again" }, 409);
      paidAt = latest.paid_at;
    }
  }

  const { data: plan, error: planError } = await service
    .from("membership_plans")
    .select("duration_days")
    .eq("code", order.plan_code)
    .eq("active", true)
    .single();
  if (planError || !plan) return reply({ error: "Bank credit verified; membership plan needs administrator review" }, 202);

  const start = paidAt ? new Date(paidAt) : new Date();
  const end = new Date(start.getTime() + plan.duration_days * 86400000);
  const { error: membershipError } = await service
    .from("memberships")
    .upsert({
      user_id: order.user_id,
      plan_code: order.plan_code,
      payment_order_id: order.id,
      starts_at: start.toISOString(),
      ends_at: end.toISOString(),
      status: "active",
    }, { onConflict: "payment_order_id", ignoreDuplicates: true });
  if (membershipError) return reply({ error: "Bank credit verified; membership activation needs administrator review" }, 202);

  return reply({ reviewed: true, verified: true, status: "paid" });
});
