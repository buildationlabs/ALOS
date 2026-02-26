import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

Deno.serve(async (req) => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  // FETCH DATA
  const { data: cases, error: casesError } = await supabase
    .from("cases")
    .select(`
        id, 
        client_name, 
        risk_score, 
        primary_lawyer_id,
        documents (id, status, required),
        deadlines (id, due_date, completed),
        invoices (id, status, due_date)
    `)
    .eq("status", "active");

  if (casesError) {
    return new Response(JSON.stringify({ error: casesError.message }), { status: 500 });
  }

  const results = [];
  const now = new Date();

  for (const matter of cases) {
    let newRiskScore = 0;
    const reasons = [];

    // --- 1. Document Check (Behavior 4) ---
    const docs = (matter.documents as any[]) || [];
    const missingRequired = docs.filter(d => d.required && d.status === 'pending');
    if (missingRequired.length > 0) {
        newRiskScore += 20;
        reasons.push(`${missingRequired.length} required documents pending.`);
    }

    // --- 2. Deadline Check (Behavior 2 - integrated into risk) ---
    const dls = (matter.deadlines as any[]) || [];
    const upcoming = dls.filter(d => !d.completed && new Date(d.due_date).getTime() < (now.getTime() + 48 * 60 * 60 * 1000));
    if (upcoming.length > 0) {
        newRiskScore += 40;
        reasons.push(`Deadline approaching within 48h.`);
    }

    // --- 3. Invoice Check (Behavior 5 - integrated into risk) ---
    const invs = (matter.invoices as any[]) || [];
    const overdue = invs.filter(i => i.status === 'overdue' || (i.status === 'sent' && new Date(i.due_date).getTime() < now.getTime()));
    if (overdue.length > 0) {
        newRiskScore += 15;
        reasons.push(`Overdue invoice detected.`);
    }

    // --- 4. Final Risk Update ---
    // Ensure we don't exceed 100
    const finalScore = Math.min(100, newRiskScore);
    
    // Update DB if score changed
    if (finalScore !== matter.risk_score) {
        await supabase.from("cases").update({ risk_score: finalScore }).eq("id", matter.id);
        
        // --- 5. Log to matter_risks (Behavior 1 Foundation) ---
        if (reasons.length > 0) {
            const severity = finalScore >= 80 ? 'critical' : finalScore >= 50 ? 'high' : finalScore >= 30 ? 'medium' : 'low';
            await supabase.from("matter_risks").insert({
                matter_id: matter.id,
                risk_type: reasons[0].includes('document') ? 'DOCUMENT_MISSING' : reasons[0].includes('Deadline') ? 'AT_RISK' : 'GENERAL',
                severity,
                description: reasons.join(' '),
                status: 'open'
            });
        }

        // --- 6. High Risk Alert (Behavior 3) ---
        if (finalScore >= 80) {
            await supabase.from("notifications").insert({
                case_id: matter.id,
                user_id: matter.primary_lawyer_id,
                title: `CRITICAL RISK: ${matter.client_name} (Score: ${finalScore})`,
                message: `ALOS has detected multiple risk factors: ${reasons.join(' ')} Immediate partner oversight required.`,
                type: "risk",
                confirmed_by_human: false
            });

            await supabase.from("workflow_logs").insert({
                workflow_name: "risk-monitor",
                case_id: matter.id,
                action_taken: `High Risk Alert Triggered`,
                decision_reason: reasons.join('|'),
                payload: { score: finalScore }
            });
        }
    }
  }

  return new Response(JSON.stringify({ success: true, processed: cases.length }), { headers: { "Content-Type": "application/json" } });
});
