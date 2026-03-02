-- Phase 1: Litigation Tool Infrastructure

-- 1. Correct Tables for Hierarchy
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS firm_id UUID REFERENCES public.firms(id);
ALTER TABLE public.deadlines ADD COLUMN IF NOT EXISTS firm_id UUID REFERENCES public.firms(id);
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS firm_id UUID REFERENCES public.firms(id);
ALTER TABLE public.escalations ADD COLUMN IF NOT EXISTS firm_id UUID REFERENCES public.firms(id);
ALTER TABLE public.matter_risks ADD COLUMN IF NOT EXISTS firm_id UUID REFERENCES public.firms(id);
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS firm_id UUID REFERENCES public.firms(id);
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS firm_id UUID REFERENCES public.firms(id);

-- 2. Discovery Tracker Table
CREATE TABLE IF NOT EXISTS public.discovery_tracker (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
    firm_id UUID REFERENCES public.firms(id),
    title TEXT NOT NULL,
    description TEXT,
    due_date TIMESTAMPTZ,
    status TEXT DEFAULT 'pending', -- pending, sent, received, reviewed
    party TEXT, -- internal, opposing
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Storage Bucket Setup (Directives for User)
-- Run this in SQL Editor to create bucket:
-- INSERT INTO storage.buckets (id, name, public) VALUES ('case-documents', 'case-documents', false);

-- 4. Indices
CREATE INDEX IF NOT EXISTS idx_documents_firm_id ON public.documents(firm_id);
CREATE INDEX IF NOT EXISTS idx_discovery_firm_id ON public.discovery_tracker(firm_id);
CREATE INDEX IF NOT EXISTS idx_discovery_case_id ON public.discovery_tracker(case_id);

-- 5. RLS Policies (Firm Isolation)
ALTER TABLE public.discovery_tracker ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow firm-scoped discovery access') THEN
        CREATE POLICY "Allow firm-scoped discovery access" ON public.discovery_tracker
        FOR ALL TO authenticated
        USING (firm_id = (SELECT firm_id FROM public.profiles WHERE id = auth.uid()))
        WITH CHECK (firm_id = (SELECT firm_id FROM public.profiles WHERE id = auth.uid()));
    END IF;
END $$;
