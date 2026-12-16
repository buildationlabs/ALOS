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

  const now = new Date();
  const fortyEightHoursFromNow = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  let dlQuery = supabase
    .from("deadlines")
    .select(`
      id, 
      title, 
      due_date, 
      case_id,
      firm_id,
      cases:case_id (
        client_name,
        firm_id,
        assigned_to_id,
        primary_lawyer_id
      )
    `)
    .eq("completed", false)
    .gt("due_date", now.toISOString())
    .lt("due_date", fortyEightHoursFromNow.toISOString());

  if (scopedFirmId) {
    dlQuery = dlQuery.eq("firm_id", scopedFirmId);
  }

  const { data: deadlines, error: dlError } = await dlQuery;

  if (dlError) {
    return jsonResponse({ error: dlError.message }, 500);
  }

  const results = [];

  for (const dl of deadlines || []) {
    const caseData = dl.cases as any;
    const recipientId = caseData?.assigned_to_id || caseData?.primary_lawyer_id;
    const firmId = dl.firm_id || caseData?.firm_id || null;

    const { data: existingNotif } = await supabase
      .from("notifications")
      .select("id")
      .eq("case_id", dl.case_id)
      .ilike("title", `%Deadline Alert%${dl.title}%`)
      .maybeSingle();

    if (!existingNotif) {
      await supabase.from("notifications").insert({
        case_id: dl.case_id,
        firm_id: firmId,
        user_id: recipientId,
        title: `URGENT: Deadline Alert - ${dl.title}`,
        message: `The deadline "${dl.title}" for ${caseData?.client_name || "client"} is due on ${new Date(dl.due_date).toLocaleString()}. Immediate action required.`,
        type: "risk",
        confirmed_by_human: false,
      });

      await supabase.from("tasks").insert({
        case_id: dl.case_id,
        firm_id: firmId,
        assigned_to_id: recipientId,
        title: `Complete: ${dl.title}`,
        status: "todo",
      });

      await supabase.from("workflow_logs").insert({
        workflow_name: "deadline-alert",
        case_id: dl.case_id,
        firm_id: firmId,
        action_taken: "Alert & Task Created",
        decision_reason: `Deadline approaching within 48h: ${dl.due_date}`,
        payload: { deadline_id: dl.id, title: dl.title },
      });

      results.push({ deadline: dl.title, case: caseData?.client_name });
    }
  }

  return jsonResponse({
    success: true,
    deadlines_processed: deadlines?.length || 0,
    actions: results,
  });
});
