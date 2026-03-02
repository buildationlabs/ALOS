import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY") ?? "";

Deno.serve(async (req) => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const { document_id, firm_id, case_id, storage_path } = await req.json();

  if (!document_id || !storage_path) {
    return new Response("Missing parameters", { status: 400 });
  }

  // 1. Fetch File from Storage
  const { data: fileData, error: downloadError } = await supabase.storage
    .from("case-documents")
    .download(storage_path);

  if (downloadError) {
    return new Response(`Storage Error: ${downloadError.message}`, { status: 500 });
  }

  const text = await fileData.text();
  
  // 2. Simple Chunking (e.g., 1000 characters)
  const chunks = text.match(/.{1,1000}/gs) || [];
  
  for (const chunk of chunks) {
    // 3. Generate Embedding via Gemini
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${GEMINI_API_KEY}`, {
      method: "POST",
      body: JSON.stringify({
        model: "models/text-embedding-004",
        content: { parts: [{ text: chunk }] }
      })
    });
    
    const { embedding } = await res.json();
    
    // 4. Store in DB
    if (embedding?.values) {
        await supabase.from("document_sections").insert({
            document_id,
            firm_id,
            case_id,
            content: chunk,
            embedding: embedding.values
        });
    }
  }

  return new Response(JSON.stringify({ success: true, chunks: chunks.length }), { headers: { "Content-Type": "application/json" } });
});
