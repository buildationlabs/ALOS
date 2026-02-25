import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

Deno.serve(async (req) => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  // 1. Fetch cases with potential inactivity
  // We check last_activity_at or created_at
  const { data: cases, error: casesError } = await supabase
    .from("cases")
    .select("id, client_name, risk_score, last_activity_at, created_at, assigned_to_id, primary_lawyer_id")
    .eq("status", "active");

  if (casesError) {
    return new Response(JSON.stringify({ error: casesError.message }), { status: 500 });
  }

  const results = [];
  const now = new Date();

  for (const matter of cases) {
    const lastActivity = new Date(matter.last_activity_at || matter.created_at);
    const daysInactive = Math.floor((now.getTime() - lastActivity.getTime()) / (1000 * 60 * 60 * 24));

    let newLevel = 0;
    let reason = "";

    if (daysInactive >= 21) {
      newLevel = 3;
      reason = "Critical: 21+ days of total inactivity.";
    } else if (daysInactive >= 14) {
      newLevel = 2;
      reason = "Urgent: 14+ days of inactivity. Escalating to Partner.";
    } else if (daysInactive >= 7) {
      newLevel = 1;
      reason = "Reminder: 7+ days of inactivity detected.";
    }

    if (newLevel > 0) {
      // Check current escalation level to avoid duplicates
      const { data: currentEsc } = await supabase
        .from("escalations")
        .select("level")
        .eq("case_id", matter.id)
        .eq("status", "open")
        .maybeSingle();

      if (!currentEsc || currentEsc.level < newLevel) {
        // A. Create/Update Escalation
        const { error: escErr } = await supabase.from("escalations").upsert({
          case_id: matter.id,
          level: newLevel,
          reason,
          status: "open",
          escalated_to: matter.primary_lawyer_id, // MP gets the escalation
          triggered_at: now.toISOString()
        }, { onConflict: 'case_id, level' });

        // B. Stage Notification for Human Approval
        // Notifications are unconfirmed by default
        await supabase.from("notifications").insert({
          case_id: matter.id,
          user_id: matter.primary_lawyer_id,
          title: `Escalation Required: ${matter.client_name}`,
          message: `${reason} Please approve notification to associate.`,
          type: "escalation",
          confirmed_by_human: false
        });

        // C. Update Case Risk Score
        const riskBump = newLevel * 10;
        await supabase.from("cases").update({ 
           risk_score: Math.min(100, (matter.risk_score || 0) + riskBump) 
        }).eq("id", matter.id);

        // D. Log Decision
        await supabase.from("workflow_logs").insert({
          workflow_name: "inaction-escalation",
          case_id: matter.id,
          action_taken: `Escalated to Level ${newLevel}`,
          decision_reason: reason,
          payload: { daysInactive, previousLevel: currentEsc?.level || 0 }
        });

        results.push({ case_id: matter.id, action: "escalated", level: newLevel });
      }
    }
  }

  return new Response(
    JSON.stringify({ success: true, processed: cases.length, actions: results }),
    { headers: { "Content-Type": "application/json" } }
  );
});
