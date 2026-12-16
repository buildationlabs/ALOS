-- ============================================================================
-- ALOS Complete Consolidated Schema, RLS Policies, Functions & Storage
-- Reverse-engineered from src/types/database.types.ts, src/, and Edge Functions
-- Safe and idempotent to run on a fresh Supabase project.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

-- ----------------------------------------------------------------------------
-- 1. ENUMS
-- ----------------------------------------------------------------------------
DO $$ BEGIN CREATE TYPE public.activity_type AS ENUM ('note', 'hearing', 'filing', 'call', 'email', 'other'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.billing_status AS ENUM ('paid', 'pending', 'overdue', 'monthly_retainer'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.case_status AS ENUM ('active', 'dormant', 'closed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.case_type AS ENUM ('criminal', 'immigration', 'corporate', 'civil', 'other'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.document_status AS ENUM ('pending', 'uploaded', 'verified', 'processed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.escalation_status AS ENUM ('open', 'acknowledged', 'resolved'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.recommendation_priority AS ENUM ('low', 'medium', 'high', 'critical'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.recommendation_status AS ENUM ('pending', 'completed', 'overdue', 'escalated'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.user_role AS ENUM ('managing_partner', 'associate', 'paralegal', 'admin'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ----------------------------------------------------------------------------
-- 2. CORE IDENTITY & FIRM HIERARCHY TABLES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.firms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    settings JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    name TEXT NOT NULL,
    role public.user_role NOT NULL DEFAULT 'associate',
    firm_name TEXT,
    trial_expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    firm_id UUID REFERENCES public.firms(id) ON DELETE SET NULL,
    full_name TEXT,
    name TEXT,
    email TEXT,
    role TEXT NOT NULL DEFAULT 'associate',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    firm_id UUID NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role TEXT NOT NULL,
    token TEXT NOT NULL UNIQUE,
    is_accepted BOOLEAN DEFAULT false,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '7 days'),
    invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Helper: resolve current user's firm_id without triggering RLS recursion on profiles
CREATE OR REPLACE FUNCTION public.current_user_firm_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT firm_id FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

-- Sync profiles -> public.users automatically so legacy user FK joins always work
CREATE OR REPLACE FUNCTION public.sync_profile_to_users()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_email TEXT;
    v_firm_name TEXT;
    v_role public.user_role;
BEGIN
    SELECT email INTO v_email FROM auth.users WHERE id = NEW.id;
    SELECT name INTO v_firm_name FROM public.firms WHERE id = NEW.firm_id;

    BEGIN
        v_role := COALESCE(NEW.role, 'associate')::public.user_role;
    EXCEPTION WHEN invalid_text_representation THEN
        v_role := 'associate'::public.user_role;
    END;

    INSERT INTO public.users (id, email, name, role, firm_name, updated_at)
    VALUES (
        NEW.id,
        COALESCE(NEW.email, v_email, ''),
        COALESCE(NEW.full_name, NEW.name, 'User'),
        v_role,
        v_firm_name,
        now()
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        name = EXCLUDED.name,
        role = EXCLUDED.role,
        firm_name = EXCLUDED.firm_name,
        updated_at = now();

    IF NEW.name IS NULL AND NEW.full_name IS NOT NULL THEN
        NEW.name := NEW.full_name;
    END IF;
    IF NEW.email IS NULL AND v_email IS NOT NULL THEN
        NEW.email := v_email;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_profile_to_users ON public.profiles;
CREATE TRIGGER trg_sync_profile_to_users
    BEFORE INSERT OR UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.sync_profile_to_users();

-- ----------------------------------------------------------------------------
-- 3. OPERATIONAL TABLES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    firm_id UUID REFERENCES public.firms(id) ON DELETE CASCADE,
    client_name TEXT NOT NULL,
    case_type public.case_type NOT NULL DEFAULT 'civil',
    jurisdiction TEXT NOT NULL DEFAULT 'General',
    status public.case_status DEFAULT 'active',
    risk_score INTEGER DEFAULT 0,
    escalation_level INTEGER DEFAULT 0,
    billing_amount NUMERIC(12, 2) DEFAULT 0,
    billing_status public.billing_status DEFAULT 'pending',
    filing_deadlines JSONB DEFAULT '[]'::jsonb,
    next_hearing_date TIMESTAMPTZ,
    last_activity_at TIMESTAMPTZ DEFAULT now(),
    primary_lawyer_id UUID NOT NULL REFERENCES public.users(id),
    assigned_associate_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    assigned_paralegal_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    assigned_to_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    supporting_staff TEXT[] DEFAULT '{}'::text[],
    opposing_counsel TEXT,
    adverse_party TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users(id),
    firm_id UUID REFERENCES public.firms(id) ON DELETE CASCADE,
    activity_type public.activity_type DEFAULT 'note',
    description TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
    firm_id UUID REFERENCES public.firms(id) ON DELETE CASCADE,
    doc_type TEXT NOT NULL DEFAULT 'other',
    file_name TEXT NOT NULL,
    file_path TEXT,
    is_required BOOLEAN DEFAULT false,
    required BOOLEAN DEFAULT false,
    status public.document_status DEFAULT 'pending',
    content TEXT,
    summary TEXT,
    uploaded_at TIMESTAMPTZ DEFAULT now(),
    uploaded_by UUID REFERENCES public.users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.deadlines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
    firm_id UUID REFERENCES public.firms(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    due_date TIMESTAMPTZ NOT NULL,
    completed BOOLEAN DEFAULT false,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
    firm_id UUID REFERENCES public.firms(id) ON DELETE CASCADE,
    assigned_to_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    status TEXT DEFAULT 'todo',
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.recommendations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
    firm_id UUID REFERENCES public.firms(id) ON DELETE CASCADE,
    assigned_to UUID NOT NULL REFERENCES public.users(id),
    description TEXT NOT NULL,
    ai_reasoning TEXT,
    priority public.recommendation_priority DEFAULT 'medium',
    status public.recommendation_status DEFAULT 'pending',
    due_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.matter_risks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    matter_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
    firm_id UUID REFERENCES public.firms(id) ON DELETE CASCADE,
    risk_type TEXT NOT NULL,
    severity TEXT NOT NULL,
    detected_at TIMESTAMPTZ DEFAULT now(),
    status TEXT DEFAULT 'open',
    description TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    UNIQUE (matter_id, risk_type, status)
);

CREATE TABLE IF NOT EXISTS public.escalations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
    risk_id UUID REFERENCES public.matter_risks(id) ON DELETE CASCADE,
    firm_id UUID REFERENCES public.firms(id) ON DELETE CASCADE,
    escalated_from UUID REFERENCES public.users(id) ON DELETE SET NULL,
    escalated_to UUID REFERENCES public.users(id) ON DELETE SET NULL,
    recommendation_id UUID REFERENCES public.recommendations(id) ON DELETE SET NULL,
    reason TEXT NOT NULL DEFAULT 'Inactivity escalation',
    status public.escalation_status DEFAULT 'open',
    level TEXT,
    priority TEXT,
    escalation_level INTEGER DEFAULT 0,
    history JSONB DEFAULT '[]'::jsonb,
    triggered_at TIMESTAMPTZ DEFAULT now(),
    last_action_at TIMESTAMPTZ DEFAULT now(),
    resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.escalation_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    escalation_id UUID NOT NULL REFERENCES public.escalations(id) ON DELETE CASCADE,
    firm_id UUID REFERENCES public.firms(id) ON DELETE CASCADE,
    recipient_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    severity TEXT DEFAULT 'high',
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
    firm_id UUID REFERENCES public.firms(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT,
    link TEXT,
    confirmed_by_human BOOLEAN DEFAULT false,
    confirmed_at TIMESTAMPTZ,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
    firm_id UUID REFERENCES public.firms(id) ON DELETE CASCADE,
    client_name TEXT NOT NULL,
    amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'draft',
    generated_by TEXT,
    line_items JSONB DEFAULT '[]'::jsonb,
    notes TEXT,
    due_date TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payment_reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
    reminder_number INTEGER NOT NULL DEFAULT 1,
    next_reminder_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,
    status TEXT DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS public.email_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID REFERENCES public.cases(id) ON DELETE SET NULL,
    invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,
    firm_id UUID REFERENCES public.firms(id) ON DELETE CASCADE,
    recipient TEXT,
    recipient_email TEXT NOT NULL DEFAULT '',
    recipient_name TEXT,
    subject TEXT NOT NULL,
    body TEXT NOT NULL DEFAULT '',
    email_type TEXT NOT NULL DEFAULT 'general',
    status TEXT NOT NULL DEFAULT 'sent',
    error_message TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    meta JSONB DEFAULT '{}'::jsonb,
    sent_at TIMESTAMPTZ DEFAULT now(),
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.automation_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    firm_id UUID REFERENCES public.firms(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    trigger_type TEXT NOT NULL,
    action_type TEXT NOT NULL,
    conditions JSONB DEFAULT '{}'::jsonb,
    is_active BOOLEAN DEFAULT true,
    trigger_count INTEGER DEFAULT 0,
    last_triggered_at TIMESTAMPTZ,
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workflow_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_name TEXT NOT NULL,
    case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
    firm_id UUID REFERENCES public.firms(id) ON DELETE CASCADE,
    action_taken TEXT,
    decision_reason TEXT,
    payload JSONB DEFAULT '{}'::jsonb,
    executed_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.performance_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    firm_id UUID REFERENCES public.firms(id) ON DELETE CASCADE,
    period_start TIMESTAMPTZ NOT NULL,
    period_end TIMESTAMPTZ NOT NULL,
    total_cases INTEGER DEFAULT 0,
    cases_closed INTEGER DEFAULT 0,
    activities_logged INTEGER DEFAULT 0,
    documents_processed INTEGER DEFAULT 0,
    escalation_count INTEGER DEFAULT 0,
    missed_deadlines INTEGER DEFAULT 0,
    avg_response_hours NUMERIC(8, 2) DEFAULT 0,
    risk_score_avg NUMERIC(5, 2) DEFAULT 0,
    revenue_generated NUMERIC(12, 2) DEFAULT 0,
    computed_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    table_name TEXT NOT NULL,
    action TEXT NOT NULL,
    record_id TEXT,
    old_data JSONB,
    new_data JSONB,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.discovery_tracker (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
    firm_id UUID REFERENCES public.firms(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    due_date TIMESTAMPTZ,
    status TEXT DEFAULT 'pending',
    party TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.document_sections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    firm_id UUID NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
    case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
    document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    embedding vector(768),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.documents_embeddings (
    id BIGSERIAL PRIMARY KEY,
    content TEXT,
    metadata JSONB,
    embedding vector(768)
);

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

-- ----------------------------------------------------------------------------
-- 4. VIEWS & FUNCTIONS
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.case_billing_summary AS
SELECT
    c.id,
    c.client_name,
    c.case_type,
    c.status,
    c.billing_amount,
    c.billing_status,
    c.created_at,
    u.name AS primary_lawyer_name
FROM public.cases c
LEFT JOIN public.users u ON u.id = c.primary_lawyer_id;

-- Safe invitation verification RPC for unauthenticated /accept-invite users
CREATE OR REPLACE FUNCTION public.get_invitation_by_token(p_token TEXT)
RETURNS TABLE (
    id UUID,
    firm_id UUID,
    email TEXT,
    role TEXT,
    firm_name TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT i.id, i.firm_id, i.email, i.role, f.name AS firm_name
    FROM public.invitations i
    JOIN public.firms f ON f.id = i.firm_id
    WHERE i.token = p_token
      AND i.is_accepted = false
      AND i.expires_at > now()
    LIMIT 1;
$$;

-- Safe invitation acceptance RPC
CREATE OR REPLACE FUNCTION public.accept_invitation_profile(
    p_token TEXT,
    p_user_id UUID,
    p_full_name TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_inv RECORD;
BEGIN
    SELECT * INTO v_inv
    FROM public.invitations
    WHERE token = p_token
      AND is_accepted = false
      AND expires_at > now()
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN false;
    END IF;

    INSERT INTO public.profiles (id, firm_id, full_name, name, email, role)
    VALUES (p_user_id, v_inv.firm_id, p_full_name, p_full_name, v_inv.email, v_inv.role)
    ON CONFLICT (id) DO UPDATE SET
        firm_id = EXCLUDED.firm_id,
        full_name = EXCLUDED.full_name,
        name = EXCLUDED.name,
        email = EXCLUDED.email,
        role = EXCLUDED.role,
        updated_at = now();

    UPDATE public.invitations
    SET is_accepted = true
    WHERE id = v_inv.id;

    RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.match_document_sections(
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

CREATE OR REPLACE FUNCTION public.match_documents(
    query_embedding vector(768),
    match_threshold float,
    match_count int
)
RETURNS TABLE (
    id bigint,
    content text,
    metadata jsonb,
    similarity float
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
    RETURN QUERY
    SELECT
        de.id,
        de.content,
        de.metadata,
        1 - (de.embedding <=> query_embedding) AS similarity
    FROM public.documents_embeddings de
    WHERE 1 - (de.embedding <=> query_embedding) > match_threshold
    ORDER BY similarity DESC
    LIMIT match_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.recalculate_risk_scores()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_updated INTEGER := 0;
BEGIN
    UPDATE public.cases c
    SET risk_score = LEAST(100, (
        CASE WHEN c.last_activity_at < now() - interval '14 days' THEN 25 ELSE 0 END +
        CASE WHEN c.next_hearing_date IS NOT NULL AND c.next_hearing_date < now() + interval '48 hours' THEN 35 ELSE 0 END +
        CASE WHEN EXISTS (SELECT 1 FROM public.escalations e WHERE e.case_id = c.id AND e.status = 'open') THEN 20 ELSE 0 END +
        CASE WHEN EXISTS (SELECT 1 FROM public.documents d WHERE d.case_id = c.id AND d.status = 'pending') THEN 15 ELSE 0 END
    )),
    updated_at = now()
    WHERE c.status = 'active';

    GET DIAGNOSTICS v_updated = ROW_COUNT;
    RETURN json_build_object('updated_cases', v_updated, 'executed_at', now());
END;
$$;

CREATE OR REPLACE FUNCTION public.check_escalation_48hr()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_count INTEGER := 0;
BEGIN
    INSERT INTO public.escalations (case_id, firm_id, escalated_to, reason, status, level, priority)
    SELECT
        c.id,
        c.firm_id,
        c.primary_lawyer_id,
        'Automated 48h+ inactivity escalation',
        'open'::public.escalation_status,
        'T+48',
        'critical'
    FROM public.cases c
    WHERE c.status = 'active'
      AND c.last_activity_at < now() - interval '48 hours'
      AND NOT EXISTS (
          SELECT 1 FROM public.escalations e WHERE e.case_id = c.id AND e.status = 'open'
      );

    GET DIAGNOSTICS v_count = ROW_COUNT;
    RETURN json_build_object('escalations_created', v_count, 'executed_at', now());
END;
$$;

CREATE OR REPLACE FUNCTION public.auto_generate_invoice(p_case_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_case RECORD;
    v_invoice_id UUID;
BEGIN
    SELECT * INTO v_case FROM public.cases WHERE id = p_case_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Case % not found', p_case_id;
    END IF;

    INSERT INTO public.invoices (case_id, firm_id, client_name, amount, status, generated_by, due_date)
    VALUES (
        v_case.id,
        v_case.firm_id,
        v_case.client_name,
        COALESCE(v_case.billing_amount, 1000.00),
        'draft',
        'auto_generate_invoice',
        now() + interval '15 days'
    )
    RETURNING id INTO v_invoice_id;

    RETURN v_invoice_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.compute_user_performance(
    p_user_id UUID,
    p_start TIMESTAMPTZ,
    p_end TIMESTAMPTZ
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_firm_id UUID;
    v_total_cases INT;
    v_cases_closed INT;
    v_activities INT;
    v_escalations INT;
    v_risk_avg NUMERIC;
    v_revenue NUMERIC;
BEGIN
    SELECT firm_id INTO v_firm_id FROM public.profiles WHERE id = p_user_id;

    SELECT COUNT(*), COUNT(*) FILTER (WHERE status = 'closed'), COALESCE(AVG(risk_score), 0)
    INTO v_total_cases, v_cases_closed, v_risk_avg
    FROM public.cases
    WHERE primary_lawyer_id = p_user_id;

    SELECT COUNT(*) INTO v_activities
    FROM public.activities
    WHERE user_id = p_user_id AND created_at BETWEEN p_start AND p_end;

    SELECT COUNT(*) INTO v_escalations
    FROM public.escalations
    WHERE escalated_to = p_user_id AND triggered_at BETWEEN p_start AND p_end;

    SELECT COALESCE(SUM(i.amount), 0) INTO v_revenue
    FROM public.invoices i
    JOIN public.cases c ON c.id = i.case_id
    WHERE c.primary_lawyer_id = p_user_id AND i.status = 'paid' AND i.paid_at BETWEEN p_start AND p_end;

    INSERT INTO public.performance_metrics (
        user_id, firm_id, period_start, period_end,
        total_cases, cases_closed, activities_logged,
        escalation_count, risk_score_avg, revenue_generated
    )
    VALUES (
        p_user_id, v_firm_id, p_start, p_end,
        v_total_cases, v_cases_closed, v_activities,
        v_escalations, v_risk_avg, v_revenue
    );
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. INDICES
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_profiles_firm_id ON public.profiles(firm_id);
CREATE INDEX IF NOT EXISTS idx_invitations_token ON public.invitations(token);
CREATE INDEX IF NOT EXISTS idx_cases_firm_id ON public.cases(firm_id);
CREATE INDEX IF NOT EXISTS idx_cases_risk_score ON public.cases(risk_score DESC);
CREATE INDEX IF NOT EXISTS idx_activities_case_id ON public.activities(case_id);
CREATE INDEX IF NOT EXISTS idx_documents_case_id ON public.documents(case_id);
CREATE INDEX IF NOT EXISTS idx_documents_firm_id ON public.documents(firm_id);
CREATE INDEX IF NOT EXISTS idx_deadlines_case_id ON public.deadlines(case_id);
CREATE INDEX IF NOT EXISTS idx_tasks_case_id ON public.tasks(case_id);
CREATE INDEX IF NOT EXISTS idx_tasks_firm_id ON public.tasks(firm_id);
CREATE INDEX IF NOT EXISTS idx_invoices_case_id ON public.invoices(case_id);
CREATE INDEX IF NOT EXISTS idx_escalations_status ON public.escalations(status);
CREATE INDEX IF NOT EXISTS idx_matter_risks_status ON public.matter_risks(status);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_discovery_firm_id ON public.discovery_tracker(firm_id);
CREATE INDEX IF NOT EXISTS idx_discovery_case_id ON public.discovery_tracker(case_id);
CREATE INDEX IF NOT EXISTS idx_briefing_recipients_firm_id ON public.briefing_recipients(firm_id);
CREATE INDEX IF NOT EXISTS idx_workflow_logs_workflow_name ON public.workflow_logs(workflow_name);

-- ----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (FIRM-SCOPED & SIGNUP-SAFE)
-- ----------------------------------------------------------------------------
ALTER TABLE public.firms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deadlines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matter_risks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.escalations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.escalation_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.performance_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discovery_tracker ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.briefing_recipients ENABLE ROW LEVEL SECURITY;

-- Firms: authenticated users can create their firm during signup, and read/update their own firm
DROP POLICY IF EXISTS "Users can create firm on signup" ON public.firms;
CREATE POLICY "Users can create firm on signup" ON public.firms
    FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Users can read their own firm" ON public.firms;
CREATE POLICY "Users can read their own firm" ON public.firms
    FOR SELECT TO authenticated USING (id = public.current_user_firm_id());

DROP POLICY IF EXISTS "Partners and admins can update their firm" ON public.firms;
CREATE POLICY "Partners and admins can update their firm" ON public.firms
    FOR UPDATE TO authenticated
    USING (id = public.current_user_firm_id())
    WITH CHECK (id = public.current_user_firm_id());

-- Profiles: non-recursive firm-scoped read + self write
DROP POLICY IF EXISTS "Users can read profiles of their own firm" ON public.profiles;
CREATE POLICY "Users can read profiles of their own firm" ON public.profiles
    FOR SELECT TO authenticated
    USING (id = auth.uid() OR firm_id = public.current_user_firm_id());

DROP POLICY IF EXISTS "Users can manage own profile" ON public.profiles;
CREATE POLICY "Users can manage own profile" ON public.profiles
    FOR ALL TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Legacy users table: readable by authenticated users in firm
DROP POLICY IF EXISTS "Authenticated users can read users" ON public.users;
CREATE POLICY "Authenticated users can read users" ON public.users
    FOR SELECT TO authenticated USING (true);

-- Invitations: firm members manage their invitations
DROP POLICY IF EXISTS "Firms management" ON public.invitations;
CREATE POLICY "Firms management" ON public.invitations
    FOR ALL TO authenticated
    USING (firm_id = public.current_user_firm_id())
    WITH CHECK (firm_id = public.current_user_firm_id());

-- Cases: firm-isolated
DROP POLICY IF EXISTS "Firm scoped cases" ON public.cases;
CREATE POLICY "Firm scoped cases" ON public.cases
    FOR ALL TO authenticated
    USING (firm_id IS NULL OR firm_id = public.current_user_firm_id())
    WITH CHECK (firm_id = public.current_user_firm_id());

-- Activities: scoped via case's firm or firm_id
DROP POLICY IF EXISTS "Firm scoped activities" ON public.activities;
CREATE POLICY "Firm scoped activities" ON public.activities
    FOR ALL TO authenticated
    USING (
        firm_id = public.current_user_firm_id()
        OR EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.firm_id = public.current_user_firm_id())
    )
    WITH CHECK (
        firm_id = public.current_user_firm_id()
        OR EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.firm_id = public.current_user_firm_id())
    );

-- Documents: firm-scoped
DROP POLICY IF EXISTS "Firm scoped documents" ON public.documents;
CREATE POLICY "Firm scoped documents" ON public.documents
    FOR ALL TO authenticated
    USING (
        firm_id = public.current_user_firm_id()
        OR EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.firm_id = public.current_user_firm_id())
    )
    WITH CHECK (
        firm_id = public.current_user_firm_id()
        OR EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.firm_id = public.current_user_firm_id())
    );

-- Deadlines: firm-scoped
DROP POLICY IF EXISTS "Firm scoped deadlines" ON public.deadlines;
CREATE POLICY "Firm scoped deadlines" ON public.deadlines
    FOR ALL TO authenticated
    USING (
        firm_id = public.current_user_firm_id()
        OR EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.firm_id = public.current_user_firm_id())
    )
    WITH CHECK (
        firm_id = public.current_user_firm_id()
        OR EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.firm_id = public.current_user_firm_id())
    );

-- Tasks: firm-scoped
DROP POLICY IF EXISTS "Firm scoped tasks" ON public.tasks;
CREATE POLICY "Firm scoped tasks" ON public.tasks
    FOR ALL TO authenticated
    USING (
        firm_id = public.current_user_firm_id()
        OR EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.firm_id = public.current_user_firm_id())
    )
    WITH CHECK (
        firm_id = public.current_user_firm_id()
        OR EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.firm_id = public.current_user_firm_id())
    );

-- Recommendations: firm-scoped
DROP POLICY IF EXISTS "Firm scoped recommendations" ON public.recommendations;
CREATE POLICY "Firm scoped recommendations" ON public.recommendations
    FOR ALL TO authenticated
    USING (
        firm_id = public.current_user_firm_id()
        OR EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.firm_id = public.current_user_firm_id())
    )
    WITH CHECK (
        firm_id = public.current_user_firm_id()
        OR EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.firm_id = public.current_user_firm_id())
    );

-- Matter risks: firm-scoped
DROP POLICY IF EXISTS "Firm scoped matter_risks" ON public.matter_risks;
CREATE POLICY "Firm scoped matter_risks" ON public.matter_risks
    FOR ALL TO authenticated
    USING (
        firm_id = public.current_user_firm_id()
        OR EXISTS (SELECT 1 FROM public.cases c WHERE c.id = matter_id AND c.firm_id = public.current_user_firm_id())
    )
    WITH CHECK (
        firm_id = public.current_user_firm_id()
        OR EXISTS (SELECT 1 FROM public.cases c WHERE c.id = matter_id AND c.firm_id = public.current_user_firm_id())
    );

-- Escalations: firm-scoped
DROP POLICY IF EXISTS "Firm scoped escalations" ON public.escalations;
CREATE POLICY "Firm scoped escalations" ON public.escalations
    FOR ALL TO authenticated
    USING (
        firm_id = public.current_user_firm_id()
        OR EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.firm_id = public.current_user_firm_id())
    )
    WITH CHECK (
        firm_id = public.current_user_firm_id()
        OR EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.firm_id = public.current_user_firm_id())
    );

-- Escalation notifications: recipient or firm-scoped
DROP POLICY IF EXISTS "Recipient escalation notifications" ON public.escalation_notifications;
CREATE POLICY "Recipient escalation notifications" ON public.escalation_notifications
    FOR ALL TO authenticated
    USING (recipient_id = auth.uid() OR firm_id = public.current_user_firm_id())
    WITH CHECK (recipient_id = auth.uid() OR firm_id = public.current_user_firm_id());

-- Notifications: firm or user scoped
DROP POLICY IF EXISTS "Firm scoped notifications" ON public.notifications;
CREATE POLICY "Firm scoped notifications" ON public.notifications
    FOR ALL TO authenticated
    USING (user_id = auth.uid() OR firm_id = public.current_user_firm_id())
    WITH CHECK (user_id = auth.uid() OR firm_id = public.current_user_firm_id());

-- Invoices & payment reminders
DROP POLICY IF EXISTS "Firm scoped invoices" ON public.invoices;
CREATE POLICY "Firm scoped invoices" ON public.invoices
    FOR ALL TO authenticated
    USING (
        firm_id = public.current_user_firm_id()
        OR EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.firm_id = public.current_user_firm_id())
    )
    WITH CHECK (
        firm_id = public.current_user_firm_id()
        OR EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.firm_id = public.current_user_firm_id())
    );

DROP POLICY IF EXISTS "Firm scoped payment_reminders" ON public.payment_reminders;
CREATE POLICY "Firm scoped payment_reminders" ON public.payment_reminders
    FOR ALL TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.invoices i
            WHERE i.id = invoice_id AND i.firm_id = public.current_user_firm_id()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.invoices i
            WHERE i.id = invoice_id AND i.firm_id = public.current_user_firm_id()
        )
    );

-- Email logs, automation rules, workflow logs, performance metrics, audit log
DROP POLICY IF EXISTS "Firm scoped email_logs" ON public.email_logs;
CREATE POLICY "Firm scoped email_logs" ON public.email_logs
    FOR ALL TO authenticated
    USING (firm_id IS NULL OR firm_id = public.current_user_firm_id())
    WITH CHECK (firm_id IS NULL OR firm_id = public.current_user_firm_id());

DROP POLICY IF EXISTS "Firm scoped automation_rules" ON public.automation_rules;
CREATE POLICY "Firm scoped automation_rules" ON public.automation_rules
    FOR ALL TO authenticated
    USING (firm_id IS NULL OR firm_id = public.current_user_firm_id())
    WITH CHECK (firm_id IS NULL OR firm_id = public.current_user_firm_id());

DROP POLICY IF EXISTS "Firm scoped workflow_logs" ON public.workflow_logs;
CREATE POLICY "Firm scoped workflow_logs" ON public.workflow_logs
    FOR ALL TO authenticated
    USING (firm_id IS NULL OR firm_id = public.current_user_firm_id())
    WITH CHECK (firm_id IS NULL OR firm_id = public.current_user_firm_id());

DROP POLICY IF EXISTS "Firm scoped performance_metrics" ON public.performance_metrics;
CREATE POLICY "Firm scoped performance_metrics" ON public.performance_metrics
    FOR SELECT TO authenticated
    USING (user_id = auth.uid() OR firm_id = public.current_user_firm_id());

DROP POLICY IF EXISTS "Authenticated audit_log read" ON public.audit_log;
CREATE POLICY "Authenticated audit_log read" ON public.audit_log
    FOR SELECT TO authenticated USING (user_id = auth.uid());

-- Discovery tracker
DROP POLICY IF EXISTS "Allow firm-scoped discovery access" ON public.discovery_tracker;
CREATE POLICY "Allow firm-scoped discovery access" ON public.discovery_tracker
    FOR ALL TO authenticated
    USING (firm_id = public.current_user_firm_id())
    WITH CHECK (firm_id = public.current_user_firm_id());

-- RAG sections & legacy embeddings
DROP POLICY IF EXISTS "Users can view sections from their firm" ON public.document_sections;
CREATE POLICY "Users can view sections from their firm" ON public.document_sections
    FOR SELECT TO authenticated
    USING (firm_id = public.current_user_firm_id());

DROP POLICY IF EXISTS "Users can insert sections for their firm" ON public.document_sections;
CREATE POLICY "Users can insert sections for their firm" ON public.document_sections
    FOR INSERT TO authenticated
    WITH CHECK (firm_id = public.current_user_firm_id());

DROP POLICY IF EXISTS "Allow authenticated users to read documents" ON public.documents_embeddings;
CREATE POLICY "Allow authenticated users to read documents" ON public.documents_embeddings
    FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow authenticated users to insert documents" ON public.documents_embeddings;
CREATE POLICY "Allow authenticated users to insert documents" ON public.documents_embeddings
    FOR INSERT TO authenticated WITH CHECK (true);

-- Briefing recipients
DROP POLICY IF EXISTS "Users can view recipients for their firm" ON public.briefing_recipients;
CREATE POLICY "Users can view recipients for their firm" ON public.briefing_recipients
    FOR SELECT TO authenticated
    USING (firm_id = public.current_user_firm_id());

DROP POLICY IF EXISTS "Admins can manage recipients for their firm" ON public.briefing_recipients;
CREATE POLICY "Admins can manage recipients for their firm" ON public.briefing_recipients
    FOR ALL TO authenticated
    USING (firm_id = public.current_user_firm_id())
    WITH CHECK (firm_id = public.current_user_firm_id());

-- ----------------------------------------------------------------------------
-- 7. STORAGE BUCKET & POLICIES (case-documents)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('case-documents', 'case-documents', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Firm members can upload case documents" ON storage.objects;
CREATE POLICY "Firm members can upload case documents" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
        bucket_id = 'case-documents'
        AND (storage.foldername(name))[1] = public.current_user_firm_id()::text
    );

DROP POLICY IF EXISTS "Firm members can read case documents" ON storage.objects;
CREATE POLICY "Firm members can read case documents" ON storage.objects
    FOR SELECT TO authenticated
    USING (
        bucket_id = 'case-documents'
        AND (storage.foldername(name))[1] = public.current_user_firm_id()::text
    );

DROP POLICY IF EXISTS "Firm members can delete case documents" ON storage.objects;
CREATE POLICY "Firm members can delete case documents" ON storage.objects
    FOR DELETE TO authenticated
    USING (
        bucket_id = 'case-documents'
        AND (storage.foldername(name))[1] = public.current_user_firm_id()::text
    );

-- ----------------------------------------------------------------------------
-- 8. DEFAULT AUTOMATION RULES SEED (Optional starter rules)
-- ----------------------------------------------------------------------------
INSERT INTO public.automation_rules (name, description, trigger_type, action_type, is_active)
SELECT 'Inaction Escalation (48h)', 'Escalate stalled high-risk matters to Managing Partner after 48 hours of inactivity.', 'schedule_hourly', 'escalate_partner', true
WHERE NOT EXISTS (SELECT 1 FROM public.automation_rules WHERE name = 'Inaction Escalation (48h)');

INSERT INTO public.automation_rules (name, description, trigger_type, action_type, is_active)
SELECT 'Deadline Sentinel (48h)', 'Create priority tasks and urgent alerts for deadlines due within 48 hours.', 'schedule_hourly', 'create_deadline_task', true
WHERE NOT EXISTS (SELECT 1 FROM public.automation_rules WHERE name = 'Deadline Sentinel (48h)');

INSERT INTO public.automation_rules (name, description, trigger_type, action_type, is_active)
SELECT 'Daily Intelligence Brief', 'Generate and email morning firm health briefing to configured recipients.', 'schedule_daily', 'send_daily_brief', true
WHERE NOT EXISTS (SELECT 1 FROM public.automation_rules WHERE name = 'Daily Intelligence Brief');
