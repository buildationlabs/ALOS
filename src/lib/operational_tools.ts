import { createClient } from "@/utils/supabase/server";

/**
 * Operational Query Tools
 * Safe wrappers for firm-scoped database queries invoked by ALOS Intelligence.
 */

export async function query_matters(filter?: { status?: string; risk_level?: string }) {
    const supabase = await createClient();
    let query = supabase
        .from("cases")
        .select(
            "id, client_name, case_type, jurisdiction, status, risk_score, next_hearing_date, last_activity_at",
            { count: "exact" }
        )
        .order("risk_score", { ascending: false });

    if (filter?.status) query = query.eq("status", filter.status);
    if (filter?.risk_level === "high") query = query.gt("risk_score", 60);
    else if (filter?.risk_level === "medium") query = query.gte("risk_score", 30).lte("risk_score", 60);
    else if (filter?.risk_level === "low") query = query.lt("risk_score", 30);

    const { data, count, error } = await query.limit(25);
    if (error) throw error;

    return {
        total_count: count ?? (data?.length ?? 0),
        cases: data ?? [],
    };
}

export async function query_deadlines(daysAhead: number = 7) {
    const supabase = await createClient();
    const now = new Date();
    const futureDate = new Date(now);
    futureDate.setDate(futureDate.getDate() + daysAhead);

    const [deadlinesRes, hearingsRes] = await Promise.all([
        supabase
            .from("deadlines")
            .select("id, title, due_date, completed, cases(client_name)")
            .eq("completed", false)
            .lte("due_date", futureDate.toISOString())
            .order("due_date", { ascending: true })
            .limit(20),
        supabase
            .from("cases")
            .select("id, client_name, next_hearing_date")
            .lte("next_hearing_date", futureDate.toISOString())
            .gte("next_hearing_date", now.toISOString())
            .order("next_hearing_date", { ascending: true })
            .limit(20),
    ]);

    if (deadlinesRes.error) throw deadlinesRes.error;
    if (hearingsRes.error) throw hearingsRes.error;

    const deadlines = deadlinesRes.data ?? [];
    const upcoming_hearings = hearingsRes.data ?? [];

    return {
        total_count: deadlines.length + upcoming_hearings.length,
        deadlines,
        upcoming_hearings,
    };
}

export async function query_billing(status?: string) {
    const supabase = await createClient();
    let query = supabase
        .from("invoices")
        .select("id, client_name, amount, status, due_date", { count: "exact" })
        .order("due_date", { ascending: true });

    if (status) {
        query = query.eq("status", status);
    }

    const { data, count, error } = await query.limit(25);
    if (error) throw error;

    return {
        total_count: count ?? (data?.length ?? 0),
        invoices: data ?? [],
    };
}

export async function query_escalations(status: string = "open") {
    const supabase = await createClient();
    let query = supabase
        .from("escalations")
        .select("id, reason, status, priority, level, triggered_at, cases(client_name)", {
            count: "exact",
        })
        .order("triggered_at", { ascending: false });

    if (status && status !== "all") {
        query = query.eq("status", status);
    }

    const { data, count, error } = await query.limit(25);
    if (error) throw error;

    return {
        total_count: count ?? (data?.length ?? 0),
        escalations: data ?? [],
    };
}

export async function query_discovery(status: string = "pending") {
    const supabase = await createClient();
    let query = supabase
        .from("discovery_tracker")
        .select("id, title, party, due_date, status, cases(client_name)", { count: "exact" })
        .order("due_date", { ascending: true });

    if (status && status !== "all") {
        query = query.eq("status", status);
    }

    const { data, count, error } = await query.limit(25);
    if (error) throw error;

    return {
        total_count: count ?? (data?.length ?? 0),
        discovery_items: data ?? [],
    };
}

export async function query_firm_overview() {
    const supabase = await createClient();

    const [
        casesRes,
        highRiskRes,
        escalationsRes,
        discoveryRes,
        documentsRes,
        invoicesRes,
        deadlinesRes,
    ] = await Promise.all([
        supabase
            .from("cases")
            .select("id, client_name, case_type, status, risk_score, next_hearing_date", {
                count: "exact",
            })
            .order("risk_score", { ascending: false })
            .limit(10),
        supabase.from("cases").select("id", { count: "exact", head: true }).gt("risk_score", 60),
        supabase
            .from("escalations")
            .select("id", { count: "exact", head: true })
            .eq("status", "open"),
        supabase
            .from("discovery_tracker")
            .select("id", { count: "exact", head: true })
            .eq("status", "pending"),
        supabase
            .from("documents")
            .select("id", { count: "exact", head: true })
            .eq("status", "pending"),
        supabase
            .from("invoices")
            .select("id", { count: "exact", head: true })
            .eq("status", "pending"),
        supabase
            .from("deadlines")
            .select("id", { count: "exact", head: true })
            .eq("completed", false),
    ]);

    if (casesRes.error) throw casesRes.error;

    return {
        total_cases: casesRes.count ?? (casesRes.data?.length ?? 0),
        high_risk_cases: highRiskRes.count ?? 0,
        open_escalations: escalationsRes.count ?? 0,
        pending_discovery: discoveryRes.count ?? 0,
        pending_documents: documentsRes.count ?? 0,
        pending_invoices: invoicesRes.count ?? 0,
        upcoming_deadlines: deadlinesRes.count ?? 0,
        cases_preview: casesRes.data ?? [],
    };
}

export async function query_users() {
    const supabase = await createClient();
    const { data, error } = await supabase.from("profiles").select("id, full_name, role, firm_id");

    if (error) throw error;
    return data;
}
