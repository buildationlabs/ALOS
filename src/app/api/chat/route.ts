import { createGoogleGenerativeAI } from "@ai-sdk/google";
import {
    convertToModelMessages,
    createUIMessageStream,
    createUIMessageStreamResponse,
    stepCountIs,
    streamText,
    tool,
    type UIMessage,
} from "ai";
import { z } from "zod";
import { createClient } from "@/utils/supabase/server";
import { getOrderedModels, markModelFailure } from "@/lib/gemini";
import {
    answerOperationalQueryFromSnapshot,
    buildFirmContextSnapshot,
    formatFirmSnapshotForPrompt,
} from "@/lib/operational_tools";

export const maxDuration = 30;

function extractLastUserText(messages: UIMessage[]): string {
    for (let i = messages.length - 1; i >= 0; i--) {
        const msg = messages[i];
        if (msg?.role !== "user") continue;
        if (Array.isArray(msg.parts)) {
            const text = msg.parts
                .filter((p): p is { type: "text"; text: string } => p.type === "text" && typeof p.text === "string")
                .map((p) => p.text)
                .join(" ")
                .trim();
            if (text) return text;
        }
    }
    return "";
}

export async function POST(req: Request) {
    const supabase = await createClient();
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 401,
            headers: { "Content-Type": "application/json" },
        });
    }

    const { data: profile } = await supabase
        .from("profiles")
        .select("firm_id, full_name, name, role")
        .eq("id", user.id)
        .single();

    if (!profile?.firm_id) {
        return new Response(JSON.stringify({ error: "Forbidden" }), {
            status: 403,
            headers: { "Content-Type": "application/json" },
        });
    }

    const body = await req.json();
    const uiMessages: UIMessage[] = Array.isArray(body?.messages) ? body.messages : [];
    const lastUserText = extractLastUserText(uiMessages);

    const snapshot = await buildFirmContextSnapshot(supabase);
    const snapshotText = formatFirmSnapshotForPrompt(snapshot);
    const userDisplayName = profile.full_name || profile.name || user.email || "Counsel";

    const apiKey = (
        process.env.GEMINI_API_KEY ||
        process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
        ""
    ).trim();

    const modelMessages = await convertToModelMessages(uiMessages);

    const systemPrompt = `You are ALOS (Autonomous Legal Operating System), the firm's Digital Junior Associate speaking directly with ${userDisplayName} (${profile.role}).

CORE MANDATE:
1. OPERATE & ANSWER ACCURATELY: Use the LIVE FIRM DATABASE SNAPSHOT below as immediate ground truth for firm counts, cases, clients, opposing counsel, adverse parties, team members, lawyers, escalations, deadlines, discovery, documents, billing, invoices, tasks, and recent activities.
2. NEVER HALLUCINATE: If a count is 0 or a list is empty, clearly tell the user there are currently none recorded.
3. FULL PERSON & CASE DETAILS: When asked about any person (team member, lawyer, client, opposing counsel, or adverse party) or case, provide the complete relevant details available (role, email, assigned cases, jurisdiction, risk score, status, opposing counsel, adverse party, billing status/amount, next hearing date).
4. EXECUTE ACTIONS: Use tools when fetching fresh deep details or executing actions like drafting internal memos or creating case tasks.
5. TONE: Natural, conversational yet crisp and professional—like a sharp senior-ready legal assistant. Use clean bullet points when listing multiple records.

LIVE FIRM DATABASE SNAPSHOT:
${snapshotText}`;

    const tools = {
        get_firm_overview: tool({
            description: "Get fresh firm-wide operational counts, cases, and team members.",
            inputSchema: z.object({}),
            execute: async () => {
                const fresh = await buildFirmContextSnapshot(supabase);
                return JSON.stringify({
                    firm_name: fresh.firm_name,
                    ...fresh.counts,
                    cases: fresh.cases.slice(0, 15),
                    team_members: fresh.team_members,
                });
            },
        }),
        get_recent_cases: tool({
            description: "Get the most recent cases for the firm.",
            inputSchema: z.object({
                limit: z.number().optional().describe("Number of cases to return, default 10"),
            }),
            execute: async ({ limit = 10 }) => {
                const fresh = await buildFirmContextSnapshot(supabase);
                return JSON.stringify({
                    total_count: fresh.counts.total_cases,
                    cases: fresh.cases.slice(0, limit),
                });
            },
        }),
        get_case_details: tool({
            description:
                "Get comprehensive details for a specific case including activities, documents, deadlines, tasks, and escalations.",
            inputSchema: z.object({
                case_id: z.string().optional(),
                client_name: z.string().optional(),
            }),
            execute: async ({ case_id, client_name }) => {
                let query = supabase
                    .from("cases")
                    .select("*, activities(*), documents(*), deadlines(*), tasks(*), escalations(*)");
                if (case_id) query = query.eq("id", case_id);
                else if (client_name) query = query.ilike("client_name", `%${client_name}%`);

                const { data, error } = await query.limit(3);
                return error ? `Error: ${error.message}` : JSON.stringify(data ?? []);
            },
        }),
        search_cases: tool({
            description:
                "Search cases by client name, type, jurisdiction, status, opposing counsel, or adverse party.",
            inputSchema: z.object({
                keyword: z.string().optional(),
                case_type: z.string().optional(),
                status: z.string().optional(),
                jurisdiction: z.string().optional(),
            }),
            execute: async ({ keyword, case_type, status, jurisdiction }) => {
                let query = supabase.from("cases").select("*");
                if (case_type) query = query.eq("case_type", case_type);
                if (status) query = query.eq("status", status);
                if (jurisdiction) query = query.ilike("jurisdiction", `%${jurisdiction}%`);
                if (keyword) {
                    const safe = keyword.replace(/[,()]/g, "");
                    query = query.or(
                        `client_name.ilike.%${safe}%,opposing_counsel.ilike.%${safe}%,adverse_party.ilike.%${safe}%,jurisdiction.ilike.%${safe}%`
                    );
                }

                const { data, error } = await query.limit(20);
                return error ? `Error: ${error.message}` : JSON.stringify(data ?? []);
            },
        }),
        get_stalled_cases: tool({
            description: "Identify active cases with no activity in the last 14 days.",
            inputSchema: z.object({}),
            execute: async () => {
                const fourteenDaysAgo = new Date(
                    Date.now() - 14 * 24 * 60 * 60 * 1000
                ).toISOString();
                const { data, error } = await supabase
                    .from("cases")
                    .select("id, client_name, status, risk_score, last_activity_at")
                    .or(`last_activity_at.lt.${fourteenDaysAgo},last_activity_at.is.null`)
                    .eq("status", "active");
                return error ? `Error: ${error.message}` : JSON.stringify(data ?? []);
            },
        }),
        get_upcoming_deadlines: tool({
            description: "Fetch upcoming deadlines and hearings for the firm.",
            inputSchema: z.object({
                days: z.number().optional().describe("Number of days to look ahead, default 14"),
            }),
            execute: async ({ days = 14 }) => {
                const now = new Date();
                const futureDate = new Date(now);
                futureDate.setDate(futureDate.getDate() + days);

                const [deadlinesRes, hearingsRes] = await Promise.all([
                    supabase
                        .from("deadlines")
                        .select("*, cases(client_name)")
                        .eq("completed", false)
                        .lte("due_date", futureDate.toISOString())
                        .order("due_date", { ascending: true }),
                    supabase
                        .from("cases")
                        .select("id, client_name, next_hearing_date")
                        .gte("next_hearing_date", now.toISOString())
                        .lte("next_hearing_date", futureDate.toISOString())
                        .order("next_hearing_date", { ascending: true }),
                ]);

                if (deadlinesRes.error) return `Error: ${deadlinesRes.error.message}`;
                if (hearingsRes.error) return `Error: ${hearingsRes.error.message}`;
                return JSON.stringify({
                    deadlines: deadlinesRes.data ?? [],
                    upcoming_hearings: hearingsRes.data ?? [],
                });
            },
        }),
        get_team_members: tool({
            description: "Get all team members / staff in the firm along with their roles, emails, and assigned cases.",
            inputSchema: z.object({}),
            execute: async () => {
                const fresh = await buildFirmContextSnapshot(supabase);
                return JSON.stringify(fresh.team_members);
            },
        }),
        get_person_details: tool({
            description:
                "Look up full details for any person (team member, lawyer, client, opposing counsel, or adverse party).",
            inputSchema: z.object({
                name: z.string().describe("Name, email, or role of the person to look up"),
            }),
            execute: async ({ name }) => {
                const fresh = await buildFirmContextSnapshot(supabase);
                const needle = name.trim().toLowerCase();
                return JSON.stringify({
                    team_matches: fresh.team_members.filter(
                        (m) =>
                            m.full_name.toLowerCase().includes(needle) ||
                            m.email.toLowerCase().includes(needle) ||
                            m.role.toLowerCase().includes(needle)
                    ),
                    case_matches: fresh.cases.filter(
                        (c) =>
                            c.client_name.toLowerCase().includes(needle) ||
                            (c.opposing_counsel && c.opposing_counsel.toLowerCase().includes(needle)) ||
                            (c.adverse_party && c.adverse_party.toLowerCase().includes(needle)) ||
                            (c.primary_lawyer_name && c.primary_lawyer_name.toLowerCase().includes(needle)) ||
                            (c.assigned_associate_name && c.assigned_associate_name.toLowerCase().includes(needle)) ||
                            (c.assigned_paralegal_name && c.assigned_paralegal_name.toLowerCase().includes(needle))
                    ),
                });
            },
        }),
        get_escalations: tool({
            description: "Get open or all escalations for the firm.",
            inputSchema: z.object({
                status: z.enum(["open", "acknowledged", "resolved", "all"]).optional(),
            }),
            execute: async ({ status = "open" }) => {
                let query = supabase
                    .from("escalations")
                    .select("*, cases(client_name)")
                    .order("triggered_at", { ascending: false });
                if (status !== "all") query = query.eq("status", status);
                const { data, error } = await query.limit(20);
                return error ? `Error: ${error.message}` : JSON.stringify(data ?? []);
            },
        }),
        get_discovery_items: tool({
            description: "Get pending or all discovery requests.",
            inputSchema: z.object({
                status: z.enum(["pending", "completed", "all"]).optional(),
            }),
            execute: async ({ status = "pending" }) => {
                let query = supabase
                    .from("discovery_tracker")
                    .select("*, cases(client_name)")
                    .order("due_date", { ascending: true });
                if (status !== "all") query = query.eq("status", status);
                const { data, error } = await query.limit(20);
                return error ? `Error: ${error.message}` : JSON.stringify(data ?? []);
            },
        }),
        get_documents: tool({
            description: "List documents uploaded for the firm.",
            inputSchema: z.object({
                status: z.string().optional(),
            }),
            execute: async ({ status }) => {
                let query = supabase
                    .from("documents")
                    .select("id, file_name, doc_type, status, summary, uploaded_at, cases(client_name)")
                    .order("uploaded_at", { ascending: false });
                if (status && status !== "all") query = query.eq("status", status);
                const { data, error } = await query.limit(20);
                return error ? `Error: ${error.message}` : JSON.stringify(data ?? []);
            },
        }),
        get_billing_summary: tool({
            description: "Fetch invoices and billing overview for the firm.",
            inputSchema: z.object({
                status: z.string().optional(),
            }),
            execute: async ({ status }) => {
                let query = supabase
                    .from("invoices")
                    .select("*")
                    .order("due_date", { ascending: true });
                if (status && status !== "all") query = query.eq("status", status);
                const { data, error } = await query.limit(25);
                return error ? `Error: ${error.message}` : JSON.stringify(data ?? []);
            },
        }),
        get_tasks: tool({
            description: "Fetch tasks for the firm.",
            inputSchema: z.object({
                status: z.string().optional(),
            }),
            execute: async ({ status }) => {
                let query = supabase
                    .from("tasks")
                    .select("*, cases(client_name)")
                    .order("created_at", { ascending: false });
                if (status && status !== "all") query = query.eq("status", status);
                const { data, error } = await query.limit(25);
                return error ? `Error: ${error.message}` : JSON.stringify(data ?? []);
            },
        }),
        draft_internal_memo: tool({
            description: "Save a draft memo or note into a case's activity timeline.",
            inputSchema: z.object({
                case_id: z.string(),
                memo_content: z.string(),
                memo_type: z.enum(["summary", "motion_draft", "client_update"]),
            }),
            execute: async ({ case_id, memo_content, memo_type }) => {
                const { error } = await supabase.from("activities").insert({
                    case_id,
                    user_id: user.id,
                    firm_id: profile.firm_id,
                    activity_type: "note",
                    description: `[DRAFT ${memo_type.toUpperCase()}] ${memo_content}`,
                });
                return error
                    ? `Error: ${error.message}`
                    : "Memo draft saved successfully to case activities.";
            },
        }),
        create_case_task: tool({
            description: "Create a new actionable task linked to a case.",
            inputSchema: z.object({
                case_id: z.string(),
                title: z.string(),
                assigned_to_id: z.string().optional(),
            }),
            execute: async ({ case_id, title, assigned_to_id }) => {
                const { data, error } = await supabase
                    .from("tasks")
                    .insert({
                        case_id,
                        firm_id: profile.firm_id,
                        title,
                        status: "todo",
                        assigned_to_id: assigned_to_id || user.id,
                    })
                    .select("id, title, status")
                    .single();
                return error
                    ? `Error: ${error.message}`
                    : `Task created: ${JSON.stringify(data)}`;
            },
        }),
    };

    const google = createGoogleGenerativeAI({ apiKey });
    const models = apiKey ? getOrderedModels(process.env.GEMINI_MODEL, true) : [];

    const stream = createUIMessageStream({
        execute: async ({ writer }) => {
            const textId = `alos-msg-${Date.now()}`;
            let wroteAnyText = false;

            for (const modelName of models) {
                const timeoutMs =
                    modelName === "gemini-4-hydrogen" || modelName === "gemini-3.8-flash"
                        ? 3500
                        : 10000;

                try {
                    const result = streamText({
                        model: google(modelName),
                        maxRetries: 0,
                        abortSignal: AbortSignal.timeout(timeoutMs),
                        stopWhen: stepCountIs(5),
                        system: systemPrompt,
                        messages: modelMessages,
                        tools,
                    });

                    for await (const part of result.textStream) {
                        if (!part) continue;
                        if (!wroteAnyText) {
                            writer.write({ type: "text-start", id: textId });
                            wroteAnyText = true;
                        }
                        writer.write({ type: "text-delta", id: textId, delta: part });
                    }

                    if (wroteAnyText) {
                        writer.write({ type: "text-end", id: textId });
                        return;
                    }

                    throw new Error(`Model "${modelName}" returned empty stream.`);
                } catch (err) {
                    markModelFailure(modelName);
                    console.warn(
                        `[ALOS Chat] Model "${modelName}" failed, falling back:`,
                        err instanceof Error ? err.message : err
                    );
                    if (wroteAnyText) {
                        writer.write({ type: "text-end", id: textId });
                        return;
                    }
                }
            }

            // Guaranteed grounded fallback so Cortex Chat never stalls on "Thinking..."
            const fallbackText = answerOperationalQueryFromSnapshot(lastUserText, snapshot);
            writer.write({ type: "text-start", id: textId });
            writer.write({ type: "text-delta", id: textId, delta: fallbackText });
            writer.write({ type: "text-end", id: textId });
        },
        onError: (err) => {
            console.error("[ALOS Chat] Stream error:", err);
            return "Unable to reach the AI service right now. Please try again.";
        },
    });

    return createUIMessageStreamResponse({ stream });
}
