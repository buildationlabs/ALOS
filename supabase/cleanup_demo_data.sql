-- ALOS DATABASE CLEANUP SCRIPT
-- WARNING: This will delete all data in the following tables.
-- Run this in the Supabase SQL Editor.

-- Disable triggers temporarily to avoid foreign key issues during bulk delete
SET session_replication_role = 'replica';

TRUNCATE TABLE public.activities CASCADE;
TRUNCATE TABLE public.invoices CASCADE;
TRUNCATE TABLE public.documents CASCADE;
TRUNCATE TABLE public.recommendations CASCADE;
TRUNCATE TABLE public.tasks CASCADE;
TRUNCATE TABLE public.cases CASCADE;
TRUNCATE TABLE public.users CASCADE;
TRUNCATE TABLE public.matter_risks CASCADE;
TRUNCATE TABLE public.escalations CASCADE;
TRUNCATE TABLE public.notifications CASCADE;

-- Re-enable triggers
SET session_replication_role = 'origin';

-- Note: To delete users from auth.users, you must use the Supabase Auth UI 
-- or a specialized edge function with service_role privileges.
-- The following command is for information only:
-- DELETE FROM auth.users;
