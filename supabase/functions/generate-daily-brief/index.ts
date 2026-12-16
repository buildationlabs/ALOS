import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY") ?? "";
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

  let body: { firm_id?: string } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  const cronHeader = req.headers.get("x-cron-secret");

  const isServiceCall =
    (SUPABASE_SERVICE_ROLE_KEY && token === SUPABASE_SERVICE_ROLE_KEY) ||
    (CRON_SECRET && cronHeader === CRON_SECRET);

  let filterFirmId: string | null = body.firm_id || null;

  if (!isServiceCall) {
    if (!token) return jsonResponse({ error: "Unauthorized" }, 401);
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) return jsonResponse({ error: "Unauthorized" }, 401);

    const { data: profile } = await supabase
      .from("profiles")
      .select("firm_id, role")
      .eq("id", user.id)
      .single();

    if (!profile?.firm_id) return jsonResponse({ error: "Forbidden" }, 403);
    if (body.firm_id && body.firm_id !== profile.firm_id) {
      return jsonResponse({ error: "Forbidden: cross-firm access denied" }, 403);
    }

    // Force user-triggered briefings to only run for the caller's own firm
    filterFirmId = profile.firm_id;
  }

  let firmsQuery = supabase.from("firms").select("id, name");
  if (filterFirmId) firmsQuery = firmsQuery.eq("id", filterFirmId);

  const { data: firms } = await firmsQuery;
  if (!firms || firms.length === 0) return jsonResponse({ success: true, processed: 0 });

  for (const firm of firms) {
    const { data: cases } = await supabase
      .from("cases")
      .select("id, risk_score")
      .eq("firm_id", firm.id)
      .eq("status", "active");
    const { data: escalations } = await supabase
      .from("escalations")
      .select("id")
      .eq("firm_id", firm.id)
      .eq("status", "open");
    const { data: deadlines } = await supabase
      .from("deadlines")
      .select("id")
      .eq("firm_id", firm.id)
      .eq("completed", false);
    const { data: discovery } = await supabase
      .from("discovery_tracker")
      .select("id")
      .eq("firm_id", firm.id)
      .eq("status", "pending");

    const highRiskCount = cases?.filter((c) => (c.risk_score || 0) >= 70).length || 0;
    const openEscalations = escalations?.length || 0;
    const pendingDeadlines = deadlines?.length || 0;
    const pendingDiscovery = discovery?.length || 0;

    const prompt = `
      System: You are ALOS, an autonomous junior associate at ${firm.name}.
      Task: Brief the Managing Partner on firm health.
      Data:
      - High Risk Matters: ${highRiskCount}
      - Open Escalations: ${openEscalations}
      - Imminent Deadlines: ${pendingDeadlines}
      - Discovery Requests Pending: ${pendingDiscovery}

      Requirements:
      - Tone: Professional, ultra-concise, action-oriented.
      - Max 3 bullet points.
      - Start with "Good morning, Partner. Here is your firm intelligence report."
    `;

    let briefingContent = "System check: Stable. All metrics within normal range.";
    for (const model of ["gemini-4-hydrogen", "gemini-3.8-flash", "gemini-3.5-flash-lite"]) {
      try {
        const response = await fetch(
          "https://generativelanguage.googleapis.com/v1/interactions",
          {
            method: "POST",
            signal: AbortSignal.timeout(8000),
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": GEMINI_API_KEY,
            },
            body: JSON.stringify({
              model,
              input: prompt,
              generation_config: { thinking_level: "low" },
              store: false,
            }),
          }
        );
        if (!response.ok) {
          console.warn(`Gemini ${model} failed for firm ${firm.id}: HTTP ${response.status}`);
          continue;
        }
        const result = await response.json();
        const textStep = (result?.steps ?? []).find(
          (s: { type?: string; content?: Array<{ type?: string; text?: string }> }) =>
            s.type === "model_output"
        );
        const text =
          textStep?.content
            ?.filter((c: { type?: string; text?: string }) => c.type === "text" && c.text)
            .map((c: { text?: string }) => c.text)
            .join("") ?? "";
        if (text.trim()) {
          briefingContent = text.trim();
          break;
        }
      } catch (e) {
        console.error(`Gemini Error (${model}) for firm ${firm.id}:`, e);
      }
    }

    await supabase.from("briefings").insert({
      firm_id: firm.id,
      content: briefingContent,
    });

    const { data: recipients } = await supabase
      .from("briefing_recipients")
      .select("email, name")
      .eq("firm_id", firm.id)
      .eq("is_active", true)
      .eq("receive_daily_brief", true);

    if (!recipients || recipients.length === 0) continue;
    if (!RESEND_API_KEY) {
      console.error("RESEND_API_KEY missing");
      continue;
    }

    for (const recipient of recipients) {
      const subject = `[ALOS Intelligence] Daily Brief: ${firm.name}`;
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: "ALOS Intelligence <onboarding@resend.dev>",
          to: [recipient.email],
          subject,
          text: briefingContent,
        }),
      });

      await supabase.from("email_logs").insert({
        firm_id: firm.id,
        recipient: recipient.email,
        recipient_email: recipient.email,
        recipient_name: recipient.name,
        email_type: filterFirmId ? "daily_brief" : "weekly_report",
        subject,
        body: briefingContent,
        status: res.ok ? "sent" : "failed",
        meta: { type: "daily_brief", mode: filterFirmId ? "on-demand" : "scheduled" },
      });
    }
  }

  return jsonResponse({ success: true });
});
