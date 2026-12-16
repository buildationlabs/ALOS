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

  let casesQuery = supabase
    .from("cases")
    .select(`
        id, 
        client_name, 
        case_type,
        risk_score, 
        primary_lawyer_id,
        firm_id,
        last_activity_at,
        created_at,
        opposing_counsel,
        adverse_party,
        documents (id, status, required),
        deadlines (id, due_date, completed),
        invoices (id, status, due_date),
        escalations (id, level, status)
    `)
    .eq("status", "active");

  if (scopedFirmId) {
    casesQuery = casesQuery.eq("firm_id", scopedFirmId);
  }

  const { data: cases, error: casesError } = await casesQuery;

  if (casesError) {
    return jsonResponse({ error: casesError.message }, 500);
  }

  const now = new Date();

  for (const matter of cases || []) {
    let score = 0;
    const reasons: string[] = [];

    if (!matter.adverse_party) {
      score += 15;
      reasons.push("Missing adverse party details.");
    }
    if (matter.opposing_counsel && matter.opposing_counsel.toLowerCase().includes("llp")) {
      score += 10;
      reasons.push("High-complexity opposition detected (Big Law).");
    }

    const complexityMap: Record<string, number> = {
      class_action: 10,
      commercial: 8,
      intellectual_property: 8,
    };
    score += complexityMap[matter.case_type] || 5;

    const lastActivity = new Date(matter.last_activity_at || matter.created_at);
    const daysInactive = Math.floor((now.getTime() - lastActivity.getTime()) / (1000 * 60 * 60 * 24));
    if (daysInactive > 14) {
      score += 15;
      reasons.push(`Inactivity alert: ${daysInactive} days without updates.`);
    }

    const openEsc = (matter.escalations as { status?: string }[] | null)?.filter((e) => e.status === "open") || [];
    if (openEsc.length > 0) {
      score += 15;
      reasons.push("Unresolved escalation active.");
    }

    const dls = (matter.deadlines as { completed?: boolean; due_date: string }[] | null) || [];
    const next7Days = dls.filter(
      (d) => !d.completed && new Date(d.due_date).getTime() < now.getTime() + 7 * 24 * 60 * 60 * 1000
    );
    if (next7Days.length > 3) {
      score += 10;
      reasons.push("Critical deadline density (3+ in 7 days).");
    }

    const docs = (matter.documents as { required?: boolean; status?: string }[] | null) || [];
    const missing = docs.filter((d) => d.required && d.status === "pending");
    if (missing.length > 0) {
      score += 10;
      reasons.push(`${missing.length} mandatory documents missing.`);
    }

    const invs = (matter.invoices as { status?: string }[] | null) || [];
    if (invs.some((i) => i.status === "overdue")) {
      score += 10;
      reasons.push("Arrears detected: Overdue invoices.");
    }

    const finalScore = Math.min(100, score);

    if (finalScore !== matter.risk_score) {
      await supabase.from("cases").update({ risk_score: finalScore }).eq("id", matter.id);

      if (reasons.length > 0) {
        await supabase.from("matter_risks").upsert(
          {
            matter_id: matter.id,
            firm_id: matter.firm_id,
            risk_type: "ALOS_AUTONOMOUS_SCAN",
            severity: finalScore >= 80 ? "critical" : finalScore >= 50 ? "high" : "medium",
            description: reasons.join(" | "),
            status: "open",
          },
          { onConflict: "matter_id, risk_type, status" }
        );
      }
    }
  }

  return jsonResponse({ success: true, processed: cases?.length || 0 });
});
