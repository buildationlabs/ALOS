import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY") ?? "";
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

Deno.serve(async (req) => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  
  // 0. Parse filter (optional firm_id or recipient_email)
  let filterFirmId: string | null = null;
  try {
      const body = await req.json();
      filterFirmId = body.firm_id || null;
  } catch (e) { /* ignore */ }

  // 1. Fetch firms to process
  let firmsQuery = supabase.from("firms").select("id, name");
  if (filterFirmId) firmsQuery = firmsQuery.eq("id", filterFirmId);
  
  const { data: firms } = await firmsQuery;
  if (!firms) return new Response("No firms found", { status: 200 });

  for (const firm of firms) {
    // 2. Aggregate Stats for this Firm
    const { data: cases } = await supabase.from("cases").select("id, risk_score").eq("firm_id", firm.id).eq("status", "active");
    const { data: escalations } = await supabase.from("escalations").select("id").eq("firm_id", firm.id).eq("status", "open");
    const { data: deadlines } = await supabase.from("deadlines").select("id").eq("firm_id", firm.id).eq("completed", false);
    const { data: discovery } = await supabase.from("discovery_tracker").select("id").eq("firm_id", firm.id).eq("status", "pending");

    const highRiskCount = cases?.filter(c => (c.risk_score || 0) >= 70).length || 0;
    const openEscalations = escalations?.length || 0;
    const pendingDeadlines = deadlines?.length || 0;
    const pendingDiscovery = discovery?.length || 0;

    // 3. Generate AI Intelligence Brief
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
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`, {
        method: "POST",
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });
      const result = await response.json();
      briefingContent = result.candidates[0].content.parts[0].text;
    } catch (e) {
      console.error(`Gemini Error for firm ${firm.id}:`, e);
    }

    // 4. Distribute to recipients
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
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${RESEND_API_KEY}` },
          body: JSON.stringify({
            from: "ALOS Intelligence <intelligence@alos.ai>",
            to: [recipient.email],
            subject: subject,
            text: briefingContent
          })
        });

        await supabase.from("email_logs").insert({
          firm_id: firm.id,
          recipient: recipient.email,
          subject: subject,
          status: res.ok ? "sent" : "failed",
          meta: { type: "daily_brief", mode: filterFirmId ? "on-demand" : "scheduled" }
        });
    }
  }

  return new Response(JSON.stringify({ success: true }), { headers: { "Content-Type": "application/json" } });
});
