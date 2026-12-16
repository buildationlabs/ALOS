import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY") ?? "";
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
  const { document_id, firm_id, case_id, storage_path } = await req.json();

  if (!document_id || !storage_path) {
    return jsonResponse({ error: "Missing parameters" }, 400);
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  const cronHeader = req.headers.get("x-cron-secret");

  const isServiceCall =
    (SUPABASE_SERVICE_ROLE_KEY && token === SUPABASE_SERVICE_ROLE_KEY) ||
    (CRON_SECRET && cronHeader === CRON_SECRET);

  if (!isServiceCall) {
    if (!token) return jsonResponse({ error: "Unauthorized" }, 401);
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) return jsonResponse({ error: "Unauthorized" }, 401);

    const { data: profile } = await supabase
      .from("profiles")
      .select("firm_id")
      .eq("id", user.id)
      .single();

    if (!profile?.firm_id || (firm_id && firm_id !== profile.firm_id)) {
      return jsonResponse({ error: "Forbidden: cross-firm document access denied" }, 403);
    }

    const { data: docRow } = await supabase
      .from("documents")
      .select("id, firm_id, case_id, file_path")
      .eq("id", document_id)
      .single();

    if (!docRow || docRow.firm_id !== profile.firm_id || docRow.file_path !== storage_path) {
      return jsonResponse({ error: "Forbidden: document ownership mismatch" }, 403);
    }
  }

  const { data: fileData, error: downloadError } = await supabase.storage
    .from("case-documents")
    .download(storage_path);

  if (downloadError) {
    return jsonResponse({ error: `Storage Error: ${downloadError.message}` }, 500);
  }

  const text = await fileData.text();
  const chunks = text.match(/.{1,1000}/gs) || [];

  for (const chunk of chunks) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2:embedContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "models/gemini-embedding-2",
          content: { parts: [{ text: chunk }] },
          outputDimensionality: 768,
        }),
      }
    );

    const { embedding } = await res.json();

    if (embedding?.values) {
      await supabase.from("document_sections").insert({
        document_id,
        firm_id,
        case_id,
        content: chunk,
        embedding: embedding.values,
      });
    }
  }

  return jsonResponse({ success: true, chunks: chunks.length });
});
