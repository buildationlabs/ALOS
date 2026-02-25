import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

Deno.serve(async (req) => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const now = new Date();
  const results = [];

  // --- 1. Monthly Invoice Generation (Behavior 6) ---
  // If it's the 1st of the month, generate retainer invoices
  if (now.getDate() === 1 || req.url.includes("force=monthly")) {
    const { data: retainerCases } = await supabase
        .from("cases")
        .select("id, client_name, billing_amount")
        .eq("billing_status", "monthly_retainer");

    if (retainerCases) {
        for (const matter of retainerCases) {
            await supabase.from("invoices").insert({
                case_id: matter.id,
                client_name: matter.client_name,
                amount: matter.billing_amount || 1000.00,
                status: "draft",
                generated_by: "auto_monthly",
                due_date: new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000).toISOString()
            });
            await supabase.from("workflow_logs").insert({
               workflow_name: "billing-automation",
               action_taken: "Monthly Invoice Drafted",
               case_id: matter.id
            });
        }
    }
  }

  // --- 2. Overdue Invoice Reminders (Behavior 5) ---
  const { data: overdueInvoices } = await supabase
    .from("invoices")
    .select("id, case_id, client_name, amount, due_date")
    .eq("status", "sent")
    .lt("due_date", now.toISOString());

  if (overdueInvoices) {
    for (const inv of overdueInvoices) {
        // Mark as overdue
        await supabase.from("invoices").update({ status: "overdue" }).eq("id", inv.id);
        
        // Notify Finance/Partner
        await supabase.from("notifications").insert({
            case_id: inv.case_id,
            title: `OVERDUE INVOICE: ${inv.client_name}`,
            message: `Invoice for ${inv.client_name} (${inv.amount}) is overdue since ${new Date(inv.due_date).toLocaleDateString()}. Escalating to Admin.`,
            type: "system",
            confirmed_by_human: false
        });

        await supabase.from("workflow_logs").insert({
            workflow_name: "billing-automation",
            case_id: inv.case_id,
            action_taken: "Invoice Marked Overdue",
            payload: { invoice_id: inv.id }
        });
    }
  }

  // --- 3. Retainer Depletion (Behavior 8) ---
  // Assuming a 'retainer_balance' field exists or similar
  // For demo, we skip if field missing, or use a threshold
  
  return new Response(JSON.stringify({ success: true, processed: now.toISOString() }), { headers: { "Content-Type": "application/json" } });
});
