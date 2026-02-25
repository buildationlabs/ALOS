-- Phase 1: Database Foundation & Core Schema

-- 1. Update/Refine Cases Table
-- Ensure core fields for risk and tracking exist
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS risk_score INTEGER DEFAULT 0;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS last_activity_at TIMESTAMPTZ DEFAULT now();
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS assigned_to_id UUID REFERENCES auth.users(id);

-- 2. Deadlines Table
CREATE TABLE IF NOT EXISTS public.deadlines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    due_date TIMESTAMPTZ NOT NULL,
    completed BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES auth.users(id)
);

-- 3. Documents Table (Formalize status and required)
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS required BOOLEAN DEFAULT false;
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending'; -- 'pending', 'uploaded', 'verified'
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS uploaded_at TIMESTAMPTZ;

-- 4. Invoices Table
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'unpaid'; -- 'paid', 'unpaid', 'overdue'
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS amount NUMERIC(10, 2);
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS due_date TIMESTAMPTZ;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;

-- 5. Unified Escalations Table (v2)
-- Adding case support and level properly
ALTER TABLE public.escalations ADD COLUMN IF NOT EXISTS case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE;
ALTER TABLE public.escalations ADD COLUMN IF NOT EXISTS level INTEGER DEFAULT 1;
ALTER TABLE public.escalations ADD COLUMN IF NOT EXISTS reason TEXT;

-- 6. Workflow Logs
CREATE TABLE IF NOT EXISTS public.workflow_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_name TEXT NOT NULL,
    case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
    action_taken TEXT,
    decision_reason TEXT,
    payload JSONB DEFAULT '{}'::jsonb,
    executed_at TIMESTAMPTZ DEFAULT now()
);

-- 7. Notifications (v2)
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS confirmed_by_human BOOLEAN DEFAULT false;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ;

-- 8. Tasks Table
CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
    assigned_to_id UUID REFERENCES auth.users(id),
    title TEXT NOT NULL,
    status TEXT DEFAULT 'todo', -- 'todo', 'done'
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Indices for performance
CREATE INDEX IF NOT EXISTS idx_deadlines_case_id ON public.deadlines(case_id);
CREATE INDEX IF NOT EXISTS idx_tasks_case_id ON public.tasks(case_id);
CREATE INDEX IF NOT EXISTS idx_workflow_logs_workflow_name ON public.workflow_logs(workflow_name);
CREATE INDEX IF NOT EXISTS idx_invoices_case_id ON public.invoices(case_id);

-- Enable RLS
ALTER TABLE public.deadlines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

-- Default Policies (Firm-wide sharing for now until multi-tenancy is fully established)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow auth read deadlines') THEN
        CREATE POLICY "Allow auth read deadlines" ON public.deadlines FOR SELECT TO authenticated USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow auth read workflow_logs') THEN
        CREATE POLICY "Allow auth read workflow_logs" ON public.workflow_logs FOR SELECT TO authenticated USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow auth read tasks') THEN
        CREATE POLICY "Allow auth read tasks" ON public.tasks FOR SELECT TO authenticated USING (true);
    END IF;
END
$$;
