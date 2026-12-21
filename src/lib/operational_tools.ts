import { createClient } from "@/utils/supabase/server";

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

export interface TeamMemberSnapshot {
    id: string;
    full_name: string;
    email: string;
    role: string;
    primary_case_count: number;
    assigned_case_count: number;
    assigned_clients: string[];
}

export interface CaseSnapshot {
    id: string;
    client_name: string;
    case_type: string;
    jurisdiction: string;
    status: string;
    risk_score: number;
    escalation_level: number;
    billing_amount: number;
    billing_status: string;
    next_hearing_date: string | null;
    last_activity_at: string | null;
    opposing_counsel: string | null;
    adverse_party: string | null;
    primary_lawyer_id: string | null;
    primary_lawyer_name: string | null;
    assigned_associate_id: string | null;
    assigned_associate_name: string | null;
    assigned_paralegal_id: string | null;
    assigned_paralegal_name: string | null;
    supporting_staff: string[];
    created_at: string | null;
}

export interface FirmContextSnapshot {
    firm_name: string;
    counts: {
        total_cases: number;
        active_cases: number;
        high_risk_cases: number;
        open_escalations: number;
        pending_discovery: number;
        pending_documents: number;
        total_documents: number;
        pending_invoices: number;
        total_invoices: number;
        upcoming_deadlines: number;
        open_tasks: number;
        team_members: number;
    };
    team_members: TeamMemberSnapshot[];
    cases: CaseSnapshot[];
    escalations: Array<{
        id: string;
        reason: string;
        status: string;
        priority: string | null;
        level: string | null;
        client_name: string | null;
        triggered_at: string | null;
    }>;
    deadlines: Array<{
        id: string;
        title: string;
        due_date: string;
        completed: boolean;
        client_name: string | null;
    }>;
    discovery_items: Array<{
        id: string;
        title: string;
        party: string | null;
        due_date: string | null;
        status: string;
        client_name: string | null;
    }>;
    documents: Array<{
        id: string;
        file_name: string;
        doc_type: string;
        status: string;
        summary: string | null;
        client_name: string | null;
    }>;
    invoices: Array<{
        id: string;
        client_name: string;
        amount: number;
        status: string;
        due_date: string | null;
    }>;
    tasks: Array<{
        id: string;
        title: string;
        status: string;
        assigned_to_name: string | null;
        client_name: string | null;
    }>;
    recent_activities: Array<{
        id: string;
        activity_type: string;
        description: string;
        user_name: string | null;
        client_name: string | null;
        created_at: string | null;
    }>;
}

function getClientNameRelation(rel: unknown): string | null {
    if (!rel) return null;
    if (Array.isArray(rel)) {
        const first = rel[0] as { client_name?: unknown } | undefined;
        return typeof first?.client_name === "string" ? first.client_name : null;
    }
    if (typeof rel === "object" && "client_name" in rel) {
        const val = (rel as { client_name?: unknown }).client_name;
        return typeof val === "string" ? val : null;
    }
    return null;
}

function getUserNameRelation(rel: unknown): string | null {
    if (!rel) return null;
    if (Array.isArray(rel)) {
        const first = rel[0] as { name?: unknown; full_name?: unknown } | undefined;
        if (typeof first?.full_name === "string") return first.full_name;
        return typeof first?.name === "string" ? first.name : null;
    }
    if (typeof rel === "object") {
        const obj = rel as { name?: unknown; full_name?: unknown };
        if (typeof obj.full_name === "string") return obj.full_name;
        if (typeof obj.name === "string") return obj.name;
    }
    return null;
}

/**
 * Fetches a complete, firm-scoped operational snapshot in one parallel round-trip
 * so AI endpoints have immediate ground truth on every case, person, and operational metric.
 */
export async function buildFirmContextSnapshot(
    existingClient?: SupabaseServerClient
): Promise<FirmContextSnapshot> {
    const supabase = existingClient ?? (await createClient());

    const [
        firmsRes,
        profilesRes,
        casesRes,
        escalationsRes,
        deadlinesRes,
        discoveryRes,
        documentsRes,
        invoicesRes,
        tasksRes,
        activitiesRes,
    ] = await Promise.all([
        supabase.from("firms").select("id, name").limit(1),
        supabase
            .from("profiles")
            .select("id, full_name, name, email, role")
            .order("created_at", { ascending: true }),
        supabase
            .from("cases")
            .select(
                "id, client_name, case_type, jurisdiction, status, risk_score, escalation_level, billing_amount, billing_status, next_hearing_date, last_activity_at, opposing_counsel, adverse_party, primary_lawyer_id, assigned_associate_id, assigned_paralegal_id, supporting_staff, created_at",
                { count: "exact" }
            )
            .order("created_at", { ascending: false })
            .limit(50),
        supabase
            .from("escalations")
            .select("id, reason, status, priority, level, triggered_at, cases(client_name)")
            .order("triggered_at", { ascending: false })
            .limit(25),
        supabase
            .from("deadlines")
            .select("id, title, due_date, completed, cases(client_name)")
            .eq("completed", false)
            .order("due_date", { ascending: true })
            .limit(25),
        supabase
            .from("discovery_tracker")
            .select("id, title, party, due_date, status, cases(client_name)")
            .order("due_date", { ascending: true })
            .limit(25),
        supabase
            .from("documents")
            .select("id, file_name, doc_type, status, summary, cases(client_name)", {
                count: "exact",
            })
            .order("uploaded_at", { ascending: false })
            .limit(25),
        supabase
            .from("invoices")
            .select("id, client_name, amount, status, due_date", { count: "exact" })
            .order("due_date", { ascending: true })
            .limit(25),
        supabase
            .from("tasks")
            .select("id, title, status, assigned_to_id, cases(client_name)")
            .order("created_at", { ascending: false })
            .limit(25),
        supabase
            .from("activities")
            .select("id, activity_type, description, created_at, user:profiles(full_name, name), cases(client_name)")
            .order("created_at", { ascending: false })
            .limit(15),
    ]);

    const profiles = profilesRes.data ?? [];
    const nameById = new Map<string, string>();
    for (const p of profiles) {
        const displayName = (p.full_name || p.name || p.email || "Unknown").trim();
        nameById.set(p.id, displayName);
    }

    const rawCases = casesRes.data ?? [];
    const cases: CaseSnapshot[] = rawCases.map((c) => ({
        id: c.id,
        client_name: c.client_name,
        case_type: c.case_type,
        jurisdiction: c.jurisdiction,
        status: c.status,
        risk_score: Number(c.risk_score ?? 0),
        escalation_level: Number(c.escalation_level ?? 0),
        billing_amount: Number(c.billing_amount ?? 0),
        billing_status: c.billing_status,
        next_hearing_date: c.next_hearing_date,
        last_activity_at: c.last_activity_at,
        opposing_counsel: c.opposing_counsel,
        adverse_party: c.adverse_party,
        primary_lawyer_id: c.primary_lawyer_id,
        primary_lawyer_name: c.primary_lawyer_id ? nameById.get(c.primary_lawyer_id) ?? null : null,
        assigned_associate_id: c.assigned_associate_id,
        assigned_associate_name: c.assigned_associate_id
            ? nameById.get(c.assigned_associate_id) ?? null
            : null,
        assigned_paralegal_id: c.assigned_paralegal_id,
        assigned_paralegal_name: c.assigned_paralegal_id
            ? nameById.get(c.assigned_paralegal_id) ?? null
            : null,
        supporting_staff: Array.isArray(c.supporting_staff) ? c.supporting_staff : [],
        created_at: c.created_at,
    }));

    const team_members: TeamMemberSnapshot[] = profiles.map((p) => {
        const primaryCases = cases.filter((c) => c.primary_lawyer_id === p.id);
        const assignedCases = cases.filter(
            (c) =>
                c.primary_lawyer_id === p.id ||
                c.assigned_associate_id === p.id ||
                c.assigned_paralegal_id === p.id
        );
        return {
            id: p.id,
            full_name: (p.full_name || p.name || p.email || "Team Member").trim(),
            email: p.email || "",
            role: p.role || "associate",
            primary_case_count: primaryCases.length,
            assigned_case_count: assignedCases.length,
            assigned_clients: assignedCases.map((c) => c.client_name),
        };
    });

    const escalations = (escalationsRes.data ?? []).map((e) => ({
        id: e.id,
        reason: e.reason,
        status: e.status,
        priority: e.priority,
        level: e.level,
        client_name: getClientNameRelation(e.cases),
        triggered_at: e.triggered_at,
    }));

    const deadlines = (deadlinesRes.data ?? []).map((d) => ({
        id: d.id,
        title: d.title,
        due_date: d.due_date,
        completed: Boolean(d.completed),
        client_name: getClientNameRelation(d.cases),
    }));

    const discovery_items = (discoveryRes.data ?? []).map((d) => ({
        id: d.id,
        title: d.title,
        party: d.party,
        due_date: d.due_date,
        status: d.status,
        client_name: getClientNameRelation(d.cases),
    }));

    const documents = (documentsRes.data ?? []).map((d) => ({
        id: d.id,
        file_name: d.file_name,
        doc_type: d.doc_type,
        status: d.status,
        summary: d.summary,
        client_name: getClientNameRelation(d.cases),
    }));

    const invoices = (invoicesRes.data ?? []).map((inv) => ({
        id: inv.id,
        client_name: inv.client_name,
        amount: Number(inv.amount ?? 0),
        status: inv.status,
        due_date: inv.due_date,
    }));

    const tasks = (tasksRes.data ?? []).map((t) => ({
        id: t.id,
        title: t.title,
        status: t.status,
        assigned_to_name: t.assigned_to_id ? nameById.get(t.assigned_to_id) ?? null : null,
        client_name: getClientNameRelation(t.cases),
    }));

    const recent_activities = (activitiesRes.data ?? []).map((a) => ({
        id: a.id,
        activity_type: a.activity_type,
        description: a.description,
        user_name: getUserNameRelation(a.user),
        client_name: getClientNameRelation(a.cases),
        created_at: a.created_at,
    }));

    const totalCases = casesRes.count ?? cases.length;
    const activeCases = cases.filter((c) => c.status === "active").length;
    const highRiskCases = cases.filter((c) => c.risk_score > 60).length;
    const openEscalations = escalations.filter((e) => e.status === "open").length;
    const pendingDiscovery = discovery_items.filter((d) => d.status === "pending").length;
    const pendingDocuments = documents.filter((d) => d.status === "pending").length;
    const pendingInvoices = invoices.filter((i) => i.status === "pending").length;
    const openTasks = tasks.filter((t) => t.status !== "done" && t.status !== "completed").length;

    return {
        firm_name: firmsRes.data?.[0]?.name || "Law Firm",
        counts: {
            total_cases: totalCases,
            active_cases: activeCases,
            high_risk_cases: highRiskCases,
            open_escalations: openEscalations,
            pending_discovery: pendingDiscovery,
            pending_documents: pendingDocuments,
            total_documents: documentsRes.count ?? documents.length,
            pending_invoices: pendingInvoices,
            total_invoices: invoicesRes.count ?? invoices.length,
            upcoming_deadlines: deadlines.length,
            open_tasks: openTasks,
            team_members: team_members.length,
        },
        team_members,
        cases,
        escalations,
        deadlines,
        discovery_items,
        documents,
        invoices,
        tasks,
        recent_activities,
    };
}

/**
 * Formats the live firm snapshot cleanly for grounding LLM prompts on turn 1.
 */
export function formatFirmSnapshotForPrompt(snapshot: FirmContextSnapshot): string {
    return JSON.stringify(
        {
            firm_name: snapshot.firm_name,
            counts: snapshot.counts,
            team_members: snapshot.team_members,
            cases: snapshot.cases,
            escalations: snapshot.escalations,
            deadlines: snapshot.deadlines,
            discovery_items: snapshot.discovery_items,
            documents: snapshot.documents,
            invoices: snapshot.invoices,
            tasks: snapshot.tasks,
            recent_activities: snapshot.recent_activities,
        },
        null,
        2
    );
}

/**
 * Smart deterministic answer generator over the live firm snapshot.
 * Used only as a safety net when Gemini API is temporarily unreachable or times out.
 */
export function answerOperationalQueryFromSnapshot(
    userInput: string,
    snapshot: FirmContextSnapshot
): string {
    const q = userInput.toLowerCase().trim();
    const { counts } = snapshot;

    // 1. Check if the user asked about a specific case, client, opposing counsel, or adverse party
    const matchedCase = snapshot.cases.find(
        (c) =>
            (c.client_name && q.includes(c.client_name.toLowerCase())) ||
            (c.opposing_counsel && q.includes(c.opposing_counsel.toLowerCase())) ||
            (c.adverse_party && q.includes(c.adverse_party.toLowerCase()))
    );

    if (matchedCase) {
        const parts = [
            `**${matchedCase.client_name}** (${matchedCase.case_type}, status: ${matchedCase.status})`,
            `• Jurisdiction: ${matchedCase.jurisdiction || "Not specified"}`,
            `• Risk Score: ${matchedCase.risk_score} (${matchedCase.risk_score > 60 ? "High" : matchedCase.risk_score >= 30 ? "Medium" : "Low"})`,
            `• Primary Lawyer: ${matchedCase.primary_lawyer_name || "Unassigned"}`,
            matchedCase.assigned_associate_name
                ? `• Assigned Associate: ${matchedCase.assigned_associate_name}`
                : null,
            matchedCase.assigned_paralegal_name
                ? `• Assigned Paralegal: ${matchedCase.assigned_paralegal_name}`
                : null,
            matchedCase.opposing_counsel
                ? `• Opposing Counsel: ${matchedCase.opposing_counsel}`
                : null,
            matchedCase.adverse_party ? `• Adverse Party: ${matchedCase.adverse_party}` : null,
            `• Billing: ${matchedCase.billing_status} ($${matchedCase.billing_amount.toFixed(2)})`,
            matchedCase.next_hearing_date
                ? `• Next Hearing: ${new Date(matchedCase.next_hearing_date).toLocaleDateString()}`
                : "• Next Hearing: None scheduled",
        ].filter(Boolean);
        return parts.join("\n");
    }

    // 2. Check if the user asked about a specific team member / person
    const matchedPerson = snapshot.team_members.find(
        (m) =>
            (m.full_name && q.includes(m.full_name.toLowerCase())) ||
            (m.email && q.includes(m.email.toLowerCase()))
    );
    if (matchedPerson) {
        const clientsText =
            matchedPerson.assigned_clients.length > 0
                ? matchedPerson.assigned_clients.join(", ")
                : "No cases currently assigned";
        return [
            `**${matchedPerson.full_name}** (${matchedPerson.role.replace(/_/g, " ")})`,
            `• Email: ${matchedPerson.email || "Not provided"}`,
            `• Assigned Cases (${matchedPerson.assigned_case_count}): ${clientsText}`,
        ].join("\n");
    }

    // 3. Team / people listing
    if (/\b(team|staff|people|person|lawyer|lawyers|associate|associates|partner|partners|member|members|who is|who's|users)\b/.test(q)) {
        if (snapshot.team_members.length === 0) {
            return `No team members were found in ${snapshot.firm_name}.`;
        }
        const lines = snapshot.team_members.map(
            (m) =>
                `• **${m.full_name}** — ${m.role.replace(/_/g, " ")} (${m.email || "no email"}) • ${m.assigned_case_count} assigned case(s)`
        );
        return `${snapshot.firm_name} currently has **${counts.team_members} team member(s)**:\n${lines.join("\n")}`;
    }

    // 4. Escalations
    if (/\bescalat/.test(q)) {
        const open = snapshot.escalations.filter((e) => e.status === "open");
        if (open.length === 0) {
            return "There are currently **0 open escalations** in your firm's workspace.";
        }
        return `There are **${open.length} open escalation(s)**:\n${open
            .slice(0, 5)
            .map((e) => `• ${e.client_name ? `${e.client_name}: ` : ""}${e.reason} (${e.priority || "normal"})`)
            .join("\n")}`;
    }

    // 5. Deadlines / hearings / calendar
    if (/\b(deadline|deadlines|hearing|hearings|calendar|due)\b/.test(q)) {
        const hearings = snapshot.cases.filter((c) => c.next_hearing_date);
        if (snapshot.deadlines.length === 0 && hearings.length === 0) {
            return "There are currently **no upcoming deadlines or scheduled hearings** in your firm's workspace.";
        }
        const lines: string[] = [];
        for (const d of snapshot.deadlines.slice(0, 5)) {
            lines.push(`• Deadline: **${d.title}**${d.client_name ? ` (${d.client_name})` : ""} — due ${new Date(d.due_date).toLocaleDateString()}`);
        }
        for (const h of hearings.slice(0, 5)) {
            lines.push(`• Hearing: **${h.client_name}** — ${new Date(h.next_hearing_date!).toLocaleDateString()}`);
        }
        return `Here are your upcoming deadlines and hearings:\n${lines.join("\n")}`;
    }

    // 6. Billing / invoices
    if (/\b(billing|invoice|invoices|paid|retainer|revenue|owe|payment)\b/.test(q)) {
        if (counts.total_invoices === 0) {
            return "There are currently **no invoices** recorded for your firm.";
        }
        const lines = snapshot.invoices
            .slice(0, 5)
            .map((inv) => `• **${inv.client_name}** — $${inv.amount.toFixed(2)} (${inv.status})`);
        return `Your firm has **${counts.total_invoices} invoice(s)** (${counts.pending_invoices} pending):\n${lines.join("\n")}`;
    }

    // 7. Discovery
    if (/\bdiscovery\b/.test(q)) {
        if (counts.pending_discovery === 0) {
            return "There are currently **0 pending discovery requests**.";
        }
        const pending = snapshot.discovery_items.filter((d) => d.status === "pending");
        return `You have **${counts.pending_discovery} pending discovery request(s)**:\n${pending
            .slice(0, 5)
            .map((d) => `• **${d.title}**${d.client_name ? ` (${d.client_name})` : ""}${d.party ? ` — ${d.party}` : ""}`)
            .join("\n")}`;
    }

    // 8. Documents
    if (/\b(document|documents|doc|docs|file|files|uploaded)\b/.test(q)) {
        if (counts.total_documents === 0) {
            return "There are currently **no documents** uploaded in your firm's workspace.";
        }
        return `Your firm has **${counts.total_documents} document(s)** (${counts.pending_documents} pending review):\n${snapshot.documents
            .slice(0, 5)
            .map((d) => `• **${d.file_name}** (${d.doc_type}, ${d.status})${d.client_name ? ` — ${d.client_name}` : ""}`)
            .join("\n")}`;
    }

    // 9. Tasks
    if (/\b(task|tasks|todo|to-do)\b/.test(q)) {
        if (snapshot.tasks.length === 0) {
            return "There are currently **no tasks** recorded in your firm's workspace.";
        }
        return `Your firm has **${snapshot.tasks.length} task(s)** (${counts.open_tasks} open):\n${snapshot.tasks
            .slice(0, 5)
            .map((t) => `• **${t.title}** (${t.status})${t.client_name ? ` — ${t.client_name}` : ""}`)
            .join("\n")}`;
    }

    // 10. High-risk cases
    if (/\bhigh[- ]?risk\b/.test(q)) {
        const high = snapshot.cases.filter((c) => c.risk_score > 60);
        if (high.length === 0) {
            return `There are currently **0 high-risk cases** (out of ${counts.total_cases} total case(s) in ${snapshot.firm_name}).`;
        }
        return `You have **${high.length} high-risk case(s)**:\n${high
            .slice(0, 5)
            .map((c) => `• **${c.client_name}** — risk score ${c.risk_score} (${c.case_type}, ${c.status})`)
            .join("\n")}`;
    }

    // 11. General cases / firm overview
    if (counts.total_cases === 0) {
        return `No, **${snapshot.firm_name}** currently has **0 cases** recorded in the workspace. You can open your first case from the dashboard whenever you are ready.\n\nOther counts: ${counts.open_escalations} open escalations, ${counts.pending_discovery} pending discovery, ${counts.pending_documents} pending documents, and ${counts.team_members} team member(s).`;
    }

    const caseLines = snapshot.cases.slice(0, 10).map((c) => {
        const extras = [
            c.jurisdiction ? c.jurisdiction : null,
            `risk ${c.risk_score}`,
            c.primary_lawyer_name ? `lead: ${c.primary_lawyer_name}` : null,
            c.opposing_counsel ? `opposing: ${c.opposing_counsel}` : null,
            c.adverse_party ? `vs. ${c.adverse_party}` : null,
        ]
            .filter(Boolean)
            .join(", ");
        return `• **${c.client_name}** (${c.case_type}, ${c.status}) — ${extras}`;
    });

    return `Yes — **${snapshot.firm_name}** currently has **${counts.total_cases} case(s)** (${counts.active_cases} active, ${counts.high_risk_cases} high-risk, ${counts.open_escalations} open escalations, ${counts.pending_discovery} pending discovery):\n${caseLines.join("\n")}`;
}

export async function query_matters(filter?: { status?: string; risk_level?: string }) {
    const supabase = await createClient();
    let query = supabase
        .from("cases")
        .select(
            "id, client_name, case_type, jurisdiction, status, risk_score, next_hearing_date, last_activity_at, opposing_counsel, adverse_party, billing_amount, billing_status, primary_lawyer_id, assigned_associate_id, assigned_paralegal_id",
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

export async function query_deadlines(daysAhead: number = 14) {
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

export async function query_documents(status?: string) {
    const supabase = await createClient();
    let query = supabase
        .from("documents")
        .select("id, file_name, doc_type, status, summary, uploaded_at, cases(client_name)", {
            count: "exact",
        })
        .order("uploaded_at", { ascending: false });

    if (status && status !== "all") {
        query = query.eq("status", status);
    }

    const { data, count, error } = await query.limit(25);
    if (error) throw error;

    return {
        total_count: count ?? (data?.length ?? 0),
        documents: data ?? [],
    };
}

export async function query_tasks(status?: string) {
    const supabase = await createClient();
    let query = supabase
        .from("tasks")
        .select("id, title, status, assigned_to_id, created_at, cases(client_name)", {
            count: "exact",
        })
        .order("created_at", { ascending: false });

    if (status && status !== "all") {
        query = query.eq("status", status);
    }

    const { data, count, error } = await query.limit(25);
    if (error) throw error;

    return {
        total_count: count ?? (data?.length ?? 0),
        tasks: data ?? [],
    };
}

export async function query_firm_overview() {
    const snapshot = await buildFirmContextSnapshot();
    return {
        firm_name: snapshot.firm_name,
        ...snapshot.counts,
        cases_preview: snapshot.cases.slice(0, 10),
        team_members: snapshot.team_members,
    };
}

export async function query_users() {
    const snapshot = await buildFirmContextSnapshot();
    return {
        total_count: snapshot.team_members.length,
        team_members: snapshot.team_members,
    };
}

export async function query_person_details(nameOrEmail: string) {
    const snapshot = await buildFirmContextSnapshot();
    const needle = nameOrEmail.trim().toLowerCase();

    const matchingTeam = snapshot.team_members.filter(
        (m) =>
            m.full_name.toLowerCase().includes(needle) ||
            m.email.toLowerCase().includes(needle) ||
            m.role.toLowerCase().includes(needle)
    );

    const matchingCases = snapshot.cases.filter(
        (c) =>
            c.client_name.toLowerCase().includes(needle) ||
            (c.opposing_counsel && c.opposing_counsel.toLowerCase().includes(needle)) ||
            (c.adverse_party && c.adverse_party.toLowerCase().includes(needle)) ||
            (c.primary_lawyer_name && c.primary_lawyer_name.toLowerCase().includes(needle)) ||
            (c.assigned_associate_name && c.assigned_associate_name.toLowerCase().includes(needle)) ||
            (c.assigned_paralegal_name && c.assigned_paralegal_name.toLowerCase().includes(needle))
    );

    return {
        query: nameOrEmail,
        matching_team_members: matchingTeam,
        matching_cases: matchingCases,
    };
}
