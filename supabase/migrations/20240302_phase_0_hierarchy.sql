-- Phase 0: Firm-Centric Hierarchy & Invitations

-- 1. Create Firms table
CREATE TABLE IF NOT EXISTS public.firms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    settings JSONB DEFAULT '{}'::jsonb
);

-- 2. Create Profiles table (linking Auth Users to Firms)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    firm_id UUID REFERENCES public.firms(id),
    full_name TEXT,
    role TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Add firm_id to existing operational tables
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS firm_id UUID REFERENCES public.firms(id);

-- 4. Create Invitations table
CREATE TABLE IF NOT EXISTS public.invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    firm_id UUID NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role TEXT NOT NULL,
    token TEXT NOT NULL UNIQUE,
    is_accepted BOOLEAN DEFAULT false,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '7 days'),
    created_at TIMESTAMPTZ DEFAULT now(),
    invited_by UUID REFERENCES auth.users(id)
);

-- Indices
CREATE INDEX IF NOT EXISTS idx_profiles_firm_id ON public.profiles(firm_id);
CREATE INDEX IF NOT EXISTS idx_cases_firm_id ON public.cases(firm_id);
CREATE INDEX IF NOT EXISTS idx_invitations_token ON public.invitations(token);

-- Enable RLS
ALTER TABLE public.firms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

-- Policies
-- Note: Simplified policies for initial rollout. 
-- In production, these should be more restrictive based on role.

CREATE POLICY "Users can read their own firm" ON public.firms
    FOR SELECT TO authenticated USING (
        id IN (SELECT firm_id FROM public.profiles WHERE id = auth.uid())
    );

CREATE POLICY "Users can read profiles of their own firm" ON public.profiles
    FOR SELECT TO authenticated USING (
        firm_id IN (SELECT firm_id FROM public.profiles WHERE id = auth.uid())
    );

CREATE POLICY "Users can see their own profile" ON public.profiles
    FOR ALL TO authenticated USING (auth.uid() = id);

CREATE POLICY "Firms management" ON public.invitations
    FOR ALL TO authenticated USING (
        firm_id IN (SELECT firm_id FROM public.profiles WHERE id = auth.uid())
    );
