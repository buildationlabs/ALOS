import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

Deno.serve(async (req) => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  // 1. Fetch deadlines in the next 48 hours that are not completed
  const now = new Date();
  const fortyEightHoursFromNow = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  const { data: deadlines, error: dlError } = await supabase
    .from("deadlines")
    .select(`
      id, 
      title, 
      due_date, 
      case_id,
      cases:case_id (
        client_name,
        assigned_to_id,
        primary_lawyer_id
      )
    `)
    .eq("completed", false)
    .gt("due_date", now.toISOString())
    .lt("due_date", fortyEightHoursFromNow.toISOString());

  if (dlError) {
    return new Response(JSON.stringify({ error: dlError.message }), { status: 500 });
  }

  const results = [];

  for (const dl of deadlines) {
    const caseData = dl.cases as any;
    const recipientId = caseData.assigned_to_id || caseData.primary_lawyer_id;

    // A. Check if notification already exists for this deadline to prevent spam
    const { data: existingNotif } = await supabase
      .from("notifications")
      .select("id")
      .eq("case_id", dl.case_id)
      .ilike("title", `%Deadline Alert%${dl.title}%`)
      .maybeSingle();

    if (!existingNotif) {
      // B. Create Urgent Notification
      await supabase.from("notifications").insert({
        case_id: dl.case_id,
        user_id: recipientId,
        title: `URGENT: Deadline Alert - ${dl.title}`,
        message: `The deadline "${dl.title}" for ${caseData.client_name} is due on ${new Date(dl.due_date).toLocaleString()}. Immediate action required.`,
        type: "risk",
        confirmed_by_human: false // Staged for approval if it needs external sending
      });

      // C. Create Task
      await supabase.from("tasks").insert({
        case_id: dl.case_id,
        assigned_to_id: recipientId,
        title: `Complete: ${dl.title}`,
        status: "todo"
      });

      // D. Log Decision
      await supabase.from("workflow_logs").insert({
        workflow_name: "deadline-alert",
        case_id: dl.case_id,
        action_taken: "Alert & Task Created",
        decision_reason: `Deadline approaching within 48h: ${dl.due_date}`,
        payload: { deadline_id: dl.id, title: dl.title }
      });

      results.push({ deadline: dl.title, case: caseData.client_name });
    }
  }

  return new Response(
    JSON.stringify({ success: true, deadlines_processed: deadlines.length, actions: results }),
    { headers: { "Content-Type": "application/json" } }
  );
});
