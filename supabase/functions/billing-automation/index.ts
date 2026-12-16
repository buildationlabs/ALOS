import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const CRON_SECRET = Deno.env.get("CRON_SECRET");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const now = new Date();

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  const cronHeader = req.headers.get("x-cron-secret");

  const isServiceCall =
    (SUPABASE_SERVICE_ROLE_KEY && token === SUPABASE_SERVICE_ROLE_KEY) ||
    (CRON_SECRET && cronHeader === CRON_SECRET);

  let scopedFirmId: string | null = null;

  if (!isServiceCall) {
    if (!token) return jsonResponse({ error: "Unauthorized" }, 401);
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) return jsonResponse({ error: "Unauthorized" }, 401);

    const { data: profile } = await supabase
      .from("profiles")
      .select("firm_id, role")
      .eq("id", user.id)
      .single();

    if (!profile?.firm_id || !["managing_partner", "admin"].includes(profile.role)) {
      return jsonResponse({ error: "Forbidden: partner or admin role required" }, 403);
    }
    scopedFirmId = profile.firm_id;
  }

  if (now.getDate() === 1 || req.url.includes("force=monthly")) {
    let retainerQuery = supabase
      .from("cases")
      .select("id, firm_id, client_name, billing_amount")
      .eq("billing_status", "monthly_retainer");

    if (scopedFirmId) retainerQuery = retainerQuery.eq("firm_id", scopedFirmId);

    const { data: retainerCases } = await retainerQuery;

    if (retainerCases) {
      for (const matter of retainerCases) {
        await supabase.from("invoices").insert({
          case_id: matter.id,
          firm_id: matter.firm_id,
          client_name: matter.client_name,
          amount: matter.billing_amount || 1000.0,
          status: "draft",
          generated_by: "auto_monthly",
          due_date: new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000).toISOString(),
        });
        await supabase.from("workflow_logs").insert({
          workflow_name: "billing-automation",
          firm_id: matter.firm_id,
          action_taken: "Monthly Invoice Drafted",
          case_id: matter.id,
        });
      }
    }
  }

  let overdueQuery = supabase
    .from("invoices")
    .select("id, case_id, firm_id, client_name, amount, due_date")
    .eq("status", "sent")
    .lt("due_date", now.toISOString());

  if (scopedFirmId) overdueQuery = overdueQuery.eq("firm_id", scopedFirmId);

  const { data: overdueInvoices } = await overdueQuery;

  if (overdueInvoices) {
    for (const inv of overdueInvoices) {
      await supabase.from("invoices").update({ status: "overdue" }).eq("id", inv.id);
      await supabase.from("notifications").insert({
        case_id: inv.case_id,
        firm_id: inv.firm_id,
        title: `OVERDUE INVOICE: ${inv.client_name}`,
        message: `Invoice for ${inv.client_name} (${inv.amount}) is overdue since ${new Date(inv.due_date).toLocaleDateString()}. Escalating to Admin.`,
        type: "system",
        confirmed_by_human: false,
      });
      await supabase.from("workflow_logs").insert({
        workflow_name: "billing-automation",
        case_id: inv.case_id,
        firm_id: inv.firm_id,
        action_taken: "Invoice Marked Overdue",
        payload: { invoice_id: inv.id },
      });
    }
  }

  return jsonResponse({ success: true, processed: now.toISOString() });
});
