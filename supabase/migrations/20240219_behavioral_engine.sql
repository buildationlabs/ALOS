-- BEHAVIORAL ENGINE TABLES
-- Supports Behavior 1 (Risk Detection) and Behavior 2 (Escalation)

-- Table for tracking detected risks
CREATE TABLE IF NOT EXISTS public.matter_risks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    matter_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
    risk_type TEXT NOT NULL, -- 'STALLED', 'AT_RISK', 'UNASSIGNED', 'BILLING_RISK', 'CLIENT_RISK'
    severity TEXT NOT NULL, -- 'low', 'medium', 'high', 'critical'
    detected_at TIMESTAMPTZ DEFAULT now(),
    status TEXT DEFAULT 'open', -- 'open', 'resolved', 'ignored'
    description TEXT,
    metadata JSONB DEFAULT '{}'::jsonb
);

-- Table for tracking escalations
CREATE TABLE IF NOT EXISTS public.escalations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    risk_id UUID REFERENCES public.matter_risks(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'open', -- 'open', 'reminder_sent', 'partner_notified', 'critical', 'closed'
    last_action_at TIMESTAMPTZ DEFAULT now(),
    escalation_level INTEGER DEFAULT 0,
    history JSONB DEFAULT '[]'::jsonb
);

-- Table for in-app notifications
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT, -- 'risk', 'escalation', 'system'
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    link TEXT
);

-- Indices for performance
CREATE INDEX IF NOT EXISTS idx_matter_risks_status ON public.matter_risks(status);
CREATE INDEX IF NOT EXISTS idx_escalations_status ON public.escalations(status);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
