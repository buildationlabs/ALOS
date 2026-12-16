import { createClient } from "@/utils/supabase/server";

/**
 * Behavior 5: Operational Query Tools
 * Safe wrappers for database queries called by Gemini.
 */

export async function query_matters(filter?: { status?: string, risk_level?: string }) {
    const supabase = await createClient();
    let query = supabase.from('cases').select('id, client_name, case_type, status, risk_score, last_activity_at');

    if (filter?.status) query = query.eq('status', filter.status);
    if (filter?.risk_level === 'high') query = query.gt('risk_score', 60);

    const { data, error } = await query.limit(10);
    if (error) throw error;
    return data;
}

export async function query_deadlines(daysAhead: number = 7) {
    const supabase = await createClient();
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + daysAhead);

    const { data, error } = await supabase
        .from('cases')
        .select('id, client_name, next_hearing_date')
        .lte('next_hearing_date', futureDate.toISOString())
        .gte('next_hearing_date', new Date().toISOString());

    if (error) throw error;
    return data;
}

export async function query_billing(status: string = 'pending') {
    const supabase = await createClient();
    const { data, error } = await supabase
        .from('invoices')
        .select('id, client_name, amount, status, due_date')
        .eq('status', status);

    if (error) throw error;
    return data;
}

export async function query_users() {
    const supabase = await createClient();
    const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, role, firm_id');

    if (error) throw error;
    return data;
}
