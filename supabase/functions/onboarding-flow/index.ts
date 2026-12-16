import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const CRON_SECRET = Deno.env.get("CRON_SECRET");

Deno.serve(async (req) => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const payload = await req.json();
  const matter = payload.record;

  if (!matter || !matter.id) {
    return new Response(JSON.stringify({ error: "No case data provided" }), { status: 400 });
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  const cronHeader = req.headers.get("x-cron-secret");

  const isServiceCall =
    (SUPABASE_SERVICE_ROLE_KEY && token === SUPABASE_SERVICE_ROLE_KEY) ||
    (CRON_SECRET && cronHeader === CRON_SECRET);

  if (!isServiceCall) {
    if (!token) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("firm_id")
      .eq("id", user.id)
      .single();

    if (!profile?.firm_id || profile.firm_id !== matter.firm_id) {
      return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403 });
    }
  }

  const defaultTasks = [
    "Initial client interview",
    "Conflict check verification",
    "Engagement letter signature",
    "Open physical file folder",
  ];

  for (const taskTitle of defaultTasks) {
    await supabase.from("tasks").insert({
      case_id: matter.id,
      firm_id: matter.firm_id,
      assigned_to_id: matter.primary_lawyer_id,
      title: taskTitle,
      status: "todo",
    });
  }

  let requiredDocs = ["Engagement Letter", "Retainer Agreement", "ID Proof"];
  if (matter.case_type === "criminal") {
    requiredDocs = [...requiredDocs, "Police Report", "Bail Form"];
  } else if (matter.case_type === "immigration") {
    requiredDocs = [...requiredDocs, "Passport Copy", "Visa Application"];
  }

  for (const docName of requiredDocs) {
    await supabase.from("documents").insert({
      case_id: matter.id,
      firm_id: matter.firm_id,
      file_name: docName,
      doc_type: "official",
      status: "pending",
      required: true,
    });
  }

  await supabase.from("notifications").insert({
    case_id: matter.id,
    firm_id: matter.firm_id,
    user_id: matter.primary_lawyer_id,
    title: `New Case Onboarded: ${matter.client_name}`,
    message: `Initial checklist and document placeholders have been generated for ${matter.client_name}.`,
    type: "system",
    confirmed_by_human: true,
  });

  await supabase.from("workflow_logs").insert({
    workflow_name: "onboarding-flow",
    case_id: matter.id,
    firm_id: matter.firm_id,
    action_taken: "Checklist Generated",
    decision_reason: `New ${matter.case_type} case created.`,
  });

  return new Response(JSON.stringify({ success: true, case_id: matter.id }), {
    headers: { "Content-Type": "application/json" },
  });
});
