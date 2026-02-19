import { createClient } from "@/utils/supabase/server";
import { summarizeDocument } from "./gemini";

/**
 * Behavior 4: RAG Document Summary
 * Pipeline for extracting text, embedding, and summarizing legal documents.
 */

export async function processDocumentSummary(documentId: string) {
    const supabase = await createClient();

    // 1. Fetch document content (assuming text is already extracted or in storage)
    // In a full RAG pipeline, this would involve vector search.
    // Here we'll implement the "Associate Summary" flow.
    const { data: doc, error } = await supabase
        .from('documents')
        .select('*')
        .eq('id', documentId)
        .single();

    if (error || !doc) {
        console.error("Document not found for RAG summary:", error);
        return "Document content unavailable.";
    }

    // 2. Perform summary via Gemini (Associate behavior)
    // Behavior 4 Rule: Case folder summaries, timeline, key facts ONLY.
    const summary = await summarizeDocument(doc.content || "No content extracted.");

    // 3. Store summary back in DB
    await supabase.from('documents').update({
        summary,
        status: 'processed'
    }).eq('id', documentId);

    return summary;
}
