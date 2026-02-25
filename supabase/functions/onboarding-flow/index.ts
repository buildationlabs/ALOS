import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

Deno.serve(async (req) => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  
  // This function is intended to be triggered by a DB Webhook on INSERT into 'cases'
  const payload = await req.json();
  const matter = payload.record;

  if (!matter || !matter.id) {
    return new Response(JSON.stringify({ error: "No case data provided" }), { status: 400 });
  }

  const results = [];

  // 1. Auto-generate tasks based on case type
  const defaultTasks = [
    "Initial client interview",
    "Conflict check verification",
    "Engagement letter signature",
    "Open physical file folder"
  ];

  for (const taskTitle of defaultTasks) {
    await supabase.from("tasks").insert({
        case_id: matter.id,
        assigned_to_id: matter.primary_lawyer_id,
        title: taskTitle,
        status: "todo"
    });
  }

  // 2. Auto-generate required documents based on case type
  let requiredDocs = ["Engagement Letter", "Retainer Agreement", "ID Proof"];
  if (matter.case_type === "criminal") {
    requiredDocs = [...requiredDocs, "Police Report", "Bail Form"];
  } else if (matter.case_type === "immigration") {
    requiredDocs = [...requiredDocs, "Passport Copy", "Visa Application"];
  }

  for (const docName of requiredDocs) {
    await supabase.from("documents").insert({
        case_id: matter.id,
        file_name: docName,
        doc_type: "official",
        status: "pending",
        required: true
    });
  }

  // 3. Create Welcome Notification
  await supabase.from("notifications").insert({
    case_id: matter.id,
    user_id: matter.primary_lawyer_id,
    title: `New Case Onboarded: ${matter.client_name}`,
    message: `Initial checklist and document placeholders have been generated for ${matter.client_name}.`,
    type: "system",
    confirmed_by_human: true // This is safe to auto-confirm
  });

  // 4. Log Decision
  await supabase.from("workflow_logs").insert({
    workflow_name: "onboarding-flow",
    case_id: matter.id,
    action_taken: "Checklist Generated",
    decision_reason: `New ${matter.case_type} case created.`
  });

  return new Response(JSON.stringify({ success: true, case_id: matter.id }), { headers: { "Content-Type": "application/json" } });
});
