import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

Deno.serve(async (req) => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  // FETCH DATA - Comprehensive Litigation Signals
  const { data: cases, error: casesError } = await supabase
    .from("cases")
    .select(`
        id, 
        client_name, 
        case_type,
        risk_score, 
        primary_lawyer_id,
        firm_id,
        last_activity_at,
        opposing_counsel,
        adverse_party,
        documents (id, status, required),
        deadlines (id, due_date, completed),
        invoices (id, status, due_date),
        escalations (id, level, status)
    `)
    .eq("status", "active");

  if (casesError) {
    return new Response(JSON.stringify({ error: casesError.message }), { status: 500 });
  }

  const results = [];
  const now = new Date();

  for (const matter of cases) {
    let score = 0;
    const reasons = [];

    // --- Signal 1: Conflict Status (Weight: 20%) ---
    if (!matter.adverse_party) {
        score += 15;
        reasons.push("Missing adverse party details.");
    }

    // --- Signal 2: Opposition Complexity (Weight: 10%) ---
    if (matter.opposing_counsel && matter.opposing_counsel.toLowerCase().includes("llp")) {
        score += 10; // Simple heuristic for big-firm opposition
        reasons.push("High-complexity opposition detected (Big Law).");
    }

    // --- Signal 3: Matter Complexity (Weight: 10%) ---
    const complexityMap: Record<string, number> = { 'class_action': 10, 'commercial': 8, 'intellectual_property': 8 };
    const typeScore = complexityMap[matter.case_type] || 5;
    score += typeScore;

    // --- Signal 4: Stalled Momentum (Weight: 15%) ---
    const lastActivity = new Date(matter.last_activity_at || matter.created_at);
    const daysInactive = Math.floor((now.getTime() - lastActivity.getTime()) / (1000 * 60 * 60 * 24));
    if (daysInactive > 14) {
        score += 15;
        reasons.push(`Inactivity alert: ${daysInactive} days without updates.`);
    }

    // --- Signal 5: Escalation History (Weight: 15%) ---
    const openEsc = matter.escalations?.filter(e => e.status === 'open') || [];
    if (openEsc.length > 0) {
        score += 15;
        reasons.push("Unresolved escalation active.");
    }

    // --- Signal 6: Deadline Density (Weight: 10%) ---
    const dls = (matter.deadlines as any[]) || [];
    const next7Days = dls.filter(d => !d.completed && new Date(d.due_date).getTime() < (now.getTime() + 7 * 24 * 60 * 60 * 1000));
    if (next7Days.length > 3) {
        score += 10;
        reasons.push("Critical deadline density (3+ in 7 days).");
    }

    // --- Signal 7: Document Compliance (Weight: 10%) ---
    const docs = (matter.documents as any[]) || [];
    const missing = docs.filter(d => d.required && d.status === 'pending');
    if (missing.length > 0) {
        score += 10;
        reasons.push(`${missing.length} mandatory documents missing.`);
    }

    // --- Signal 8: Financial Health (Weight: 10%) ---
    const invs = (matter.invoices as any[]) || [];
    const overdue = invs.filter(i => i.status === 'overdue');
    if (overdue.length > 0) {
        score += 10;
        reasons.push("Arrears detected: Overdue invoices.");
    }

    // Final Normalize
    const finalScore = Math.min(100, score);
    
    if (finalScore !== matter.risk_score) {
        await supabase.from("cases").update({ risk_score: finalScore }).eq("id", matter.id);
        
        // Log to matter_risks (Behavior 1)
        if (reasons.length > 0) {
            await supabase.from("matter_risks").insert({
                matter_id: matter.id,
                firm_id: matter.firm_id,
                risk_type: 'ALOS_AUTONOMOUS_SCAN',
                severity: finalScore >= 80 ? 'critical' : finalScore >= 50 ? 'high' : 'medium',
                description: reasons.join(' | '),
                status: 'open'
            });
        }
    }
  }

  return new Response(JSON.stringify({ success: true, processed: cases.length }), { headers: { "Content-Type": "application/json" } });
});
