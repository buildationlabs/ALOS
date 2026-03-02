import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

Deno.serve(async (req) => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const now = new Date();

  // 1. Fetch cases needing escalation check
  const { data: cases } = await supabase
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

  if (!cases) return new Response("No active cases", { status: 200 });

  for (const matter of cases) {
    const lastActivity = new Date(matter.last_activity_at || matter.created_at);
    const hoursInactive = Math.floor((now.getTime() - lastActivity.getTime()) / (1000 * 60 * 60));
    
    let level = "";
    let priority = "";
    let notifyPartner = false;

    // T+Ladder Logic
    if (hoursInactive >= 72) { level = "T+72"; priority = "emergency"; notifyPartner = true; }
    else if (hoursInactive >= 48) { level = "T+48"; priority = "critical"; notifyPartner = true; }
    else if (hoursInactive >= 24) { level = "T+24"; priority = "high"; notifyPartner = false; }
    else if (hoursInactive >= 0 && matter.risk_score >= 80) { level = "T+0"; priority = "urgent"; notifyPartner = false; }

    if (level) {
        // Check if already escalated at this level
        const { data: existing } = await supabase
            .from("escalations")
            .select("id")
            .eq("case_id", matter.id)
            .eq("level", level)
            .maybeSingle();

        if (!existing) {
            // A. Record Escalation
            await supabase.from("escalations").insert({
                case_id: matter.id,
                firm_id: matter.firm_id,
                level: level,
                priority: priority,
                status: "open",
                reason: `Inactivity for ${hoursInactive} hours on high-risk matter.`
            });

            // B. Send Real Emails (Behavior 2 Core)
            if (RESEND_API_KEY) {
                // 1. Get primary contact (Assigned Associate)
                const targetEmails: string[] = [];
                if (matter.profiles?.email) targetEmails.push(matter.profiles.email);

                // 2. Get Escalation Contacts (configured in Settings > Recipients)
                if (notifyPartner) {
                    const { data: extRecipients } = await supabase
                        .from("briefing_recipients")
                        .select("email")
                        .eq("firm_id", matter.firm_id)
                        .eq("is_active", true)
                        .eq("receive_escalations", true);
                    
                    if (extRecipients) {
                        extRecipients.forEach(r => {
                            if (!targetEmails.includes(r.email)) targetEmails.push(r.email);
                        });
                    }
                }

                if (targetEmails.length > 0) {
                    const subject = `[ALOS ${priority.toUpperCase()}] Escalation: ${matter.client_name}`;
                    const body = `ALOS has detected a ${level} escalation for ${matter.client_name} at ${matter.firms.name}.\n\nPriority: ${priority.toUpperCase()}\nStatus: ${priority === 'emergency' ? 'IMMEDIATE PARTNER ACTION REQUIRED' : 'Needs attention'}\n\nPlease update the case immediately to reset the autonomous tracker.`;
                    
                    const res = await fetch("https://api.resend.com/emails", {
                        method: "POST",
                        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${RESEND_API_KEY}` },
                        body: JSON.stringify({
                            from: "ALOS Intelligence <alerts@alos.ai>",
                            to: targetEmails,
                            subject: subject,
                            text: body
                        })
                    });

                    // C. Log Email (Behavior 2 specs)
                    await supabase.from("email_logs").insert({
                        firm_id: matter.firm_id,
                        recipient: targetEmails.join(", "),
                        subject: subject,
                        status: res.ok ? "sent" : "failed",
                        meta: { level, hoursInactive, priority }
                    });
                }
            }
        }
    }
  }

  return new Response(JSON.stringify({ success: true }), { headers: { "Content-Type": "application/json" } });
});
