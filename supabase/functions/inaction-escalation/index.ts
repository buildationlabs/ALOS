import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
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

  let casesQuery = supabase
    .from("cases")
    .select(`
        id, 
        client_name, 
        firm_id,
        primary_lawyer_id,
        assigned_associate_id,
        last_activity_at,
        created_at,
        risk_score,
        profiles!assigned_associate_id (email, name),
        firms!firm_id (name)
    `)
    .eq("status", "active");

  if (scopedFirmId) {
    casesQuery = casesQuery.eq("firm_id", scopedFirmId);
  }

  const { data: cases } = await casesQuery;
  if (!cases || cases.length === 0) return jsonResponse({ success: true, processed: 0 });

  for (const matter of cases) {
    const lastActivity = new Date(matter.last_activity_at || matter.created_at);
    const hoursInactive = Math.floor((now.getTime() - lastActivity.getTime()) / (1000 * 60 * 60));

    let level = "";
    let priority = "";
    let notifyPartner = false;

    if (hoursInactive >= 72) { level = "T+72"; priority = "emergency"; notifyPartner = true; }
    else if (hoursInactive >= 48) { level = "T+48"; priority = "critical"; notifyPartner = true; }
    else if (hoursInactive >= 24) { level = "T+24"; priority = "high"; notifyPartner = false; }
    else if (hoursInactive >= 0 && matter.risk_score >= 80) { level = "T+0"; priority = "urgent"; notifyPartner = false; }

    if (level) {
      const { data: existing } = await supabase
        .from("escalations")
        .select("id")
        .eq("case_id", matter.id)
        .eq("level", level)
        .maybeSingle();

      if (!existing) {
        await supabase.from("escalations").insert({
          case_id: matter.id,
          firm_id: matter.firm_id,
          level,
          priority,
          status: "open",
          reason: `Inactivity for ${hoursInactive} hours on high-risk matter.`,
        });

        if (RESEND_API_KEY) {
          const targetEmails: string[] = [];
          const assocProfile = matter.profiles as { email?: string; name?: string } | null;
          if (assocProfile?.email) targetEmails.push(assocProfile.email);

          if (notifyPartner) {
            const { data: extRecipients } = await supabase
              .from("briefing_recipients")
              .select("email")
              .eq("firm_id", matter.firm_id)
              .eq("is_active", true)
              .eq("receive_escalations", true);

            if (extRecipients) {
              extRecipients.forEach((r) => {
                if (!targetEmails.includes(r.email)) targetEmails.push(r.email);
              });
            }
          }

          if (targetEmails.length > 0) {
            const firmName = (matter.firms as { name?: string } | null)?.name || "Your Firm";
            const subject = `[ALOS ${priority.toUpperCase()}] Escalation: ${matter.client_name}`;
            const body = `ALOS has detected a ${level} escalation for ${matter.client_name} at ${firmName}.\n\nPriority: ${priority.toUpperCase()}\nStatus: ${priority === "emergency" ? "IMMEDIATE PARTNER ACTION REQUIRED" : "Needs attention"}\n\nPlease update the case immediately to reset the autonomous tracker.`;

            const res = await fetch("https://api.resend.com/emails", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${RESEND_API_KEY}`,
              },
              body: JSON.stringify({
                from: "ALOS Intelligence <onboarding@resend.dev>",
                to: targetEmails,
                subject,
                text: body,
              }),
            });

            await supabase.from("email_logs").insert({
              firm_id: matter.firm_id,
              recipient: targetEmails.join(", "),
              recipient_email: targetEmails[0],
              email_type: "escalation",
              subject,
              body,
              status: res.ok ? "sent" : "failed",
              meta: { level, hoursInactive, priority },
            });
          }
        }
      }
    }
  }

  return jsonResponse({ success: true, processed: cases.length });
});
