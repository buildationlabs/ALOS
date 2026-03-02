-- Phase 2 Behavior 5: RAG Infrastructure
-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Table for document segments and embeddings
CREATE TABLE IF NOT EXISTS public.document_sections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    firm_id UUID REFERENCES public.firms(id) NOT NULL,
    case_id UUID REFERENCES public.cases(id) NOT NULL,
    document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    embedding vector(768), -- Adjusted for Gemini embeddings
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Index for similarity search
CREATE INDEX ON public.document_sections USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

-- Enable RLS
ALTER TABLE public.document_sections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view sections from their firm"
    ON public.document_sections FOR SELECT
    USING (firm_id = (SELECT firm_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Users can insert sections for their firm"
    ON public.document_sections FOR INSERT
    WITH CHECK (firm_id = (SELECT firm_id FROM public.profiles WHERE id = auth.uid()));

-- Add trigger or helper function for similarity search
CREATE OR REPLACE FUNCTION match_document_sections (
  query_embedding vector(768),
  match_threshold float,
  match_count int,
  p_firm_id UUID
)
RETURNS TABLE (
  id UUID,
  content TEXT,
  similarity float,
  document_id UUID
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    ds.id,
    ds.content,
    1 - (ds.embedding <=> query_embedding) AS similarity,
    ds.document_id
  FROM public.document_sections ds
  WHERE ds.firm_id = p_firm_id
    AND 1 - (ds.embedding <=> query_embedding) > match_threshold
  ORDER BY ds.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
