-- Finalizing Briefing Recipients Schema for Firm-Centricity
CREATE TABLE IF NOT EXISTS public.briefing_recipients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    firm_id UUID REFERENCES public.firms(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    role TEXT,
    is_active BOOLEAN DEFAULT true,
    receive_daily_brief BOOLEAN DEFAULT true,
    receive_escalations BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.briefing_recipients ENABLE ROW LEVEL SECURITY;

-- Scoped Policies
CREATE POLICY "Users can view recipients for their firm"
    ON public.briefing_recipients FOR SELECT
    USING (firm_id = (SELECT firm_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Admins can manage recipients for their firm"
    ON public.briefing_recipients FOR ALL
    USING (firm_id = (SELECT firm_id FROM public.profiles WHERE id = auth.uid()))
    WITH CHECK (firm_id = (SELECT firm_id FROM public.profiles WHERE id = auth.uid()));

-- Add index
CREATE INDEX IF NOT EXISTS idx_briefing_recipients_firm_id ON public.briefing_recipients(firm_id);
