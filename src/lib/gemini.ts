import { GoogleGenAI, type Interactions } from "@google/genai";
import * as ops from "./operational_tools";

export const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen";

const MODEL_FALLBACK_ORDER = [
    "gemini-4-hydrogen",
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
] as const;

const DEPRECATED_MODELS = new Set([
    "gemini-1.5-pro",
    "gemini-1.5-flash",
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
    "gemini-2.5-flash",
    "gemini-2.5-pro",
    "gemini-2.5-flash-lite",
    "gemini-3-pro-preview",
    "gemini-3.5-flash",
    "gemini-3.7-flash",
    "gemini-4-argon",
]);

/**
 * Resolves any deprecated or unset model identifier to the active default Gemini 4 Hydrogen model.
 */
export function resolveGeminiModel(requested?: string | null): string {
    const trimmed = requested?.trim();
    if (!trimmed) return DEFAULT_GEMINI_MODEL;

    const normalized = trimmed.toLowerCase();
    if (
        DEPRECATED_MODELS.has(normalized) ||
        normalized.startsWith("gemini-1.5-") ||
        normalized.startsWith("gemini-2.0-") ||
        normalized.startsWith("gemini-2.5-")
    ) {
        return DEFAULT_GEMINI_MODEL;
    }

    return trimmed;
}

function getModelFallbackChain(preferred?: string | null): string[] {
    const primary = resolveGeminiModel(preferred ?? process.env.GEMINI_MODEL);
    return Array.from(new Set([primary, ...MODEL_FALLBACK_ORDER]));
}

function createGenAIClient(timeoutMs = 8000): GoogleGenAI | null {
    const apiKey = (
        process.env.GEMINI_API_KEY ||
        process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
        ""
    ).trim();

    if (!apiKey) return null;

    return new GoogleGenAI({
        apiKey,
        httpOptions: {
            timeout: timeoutMs,
            retryOptions: { attempts: 1 },
        },
    });
}

function extractInteractionText(interaction: Interactions.Interaction): string {
    if (interaction.output_text?.trim()) {
        return interaction.output_text.trim();
    }

    const parts: string[] = [];
    for (const step of interaction.steps ?? []) {
        if (step.type !== "model_output") continue;
        for (const item of step.content ?? []) {
            if (item.type === "text" && item.text) {
                parts.push(item.text);
            }
        }
    }

    return parts.join("").trim();
}

async function runWithModelFallback<T>(
    task: (ai: GoogleGenAI, model: string) => Promise<T>,
    preferredModel?: string | null,
    timeoutMs = 8000
): Promise<T> {
    const ai = createGenAIClient(timeoutMs);
    if (!ai) {
        throw new Error("GEMINI_API_KEY is not configured.");
    }

    const models = getModelFallbackChain(preferredModel);
    let lastError: unknown;

    for (const model of models) {
        try {
            return await task(ai, model);
        } catch (error) {
            lastError = error;
            console.warn(`[ALOS Gemini] Model "${model}" failed, trying next fallback:`, error);
        }
    }

    throw lastError instanceof Error
        ? lastError
        : new Error("All Gemini models failed to respond.");
}

const OPERATIONAL_TOOLS: Interactions.Tool[] = [
    {
        type: "function",
        name: "query_firm_overview",
        description:
            "Get an overall operational snapshot of the firm including total cases, high-risk cases, open escalations, pending discovery, pending documents, pending invoices, and upcoming deadlines.",
        parameters: {
            type: "object",
            properties: {},
        },
    },
    {
        type: "function",
        name: "query_matters",
        description:
            "List or filter legal matters/cases for the user's firm, including total count and case summaries.",
        parameters: {
            type: "object",
            properties: {
                status: {
                    type: "string",
                    description: "Optional status filter: active, dormant, or closed.",
                },
                risk_level: {
                    type: "string",
                    enum: ["high", "medium", "low"],
                    description: "Optional risk level filter.",
                },
            },
        },
    },
    {
        type: "function",
        name: "query_deadlines",
        description: "Check upcoming hearings or incomplete filing deadlines.",
        parameters: {
            type: "object",
            properties: {
                daysAhead: {
                    type: "number",
                    description: "Number of days ahead to check (default 7).",
                },
            },
        },
    },
    {
        type: "function",
        name: "query_billing",
        description: "Overview of pending or paid invoices.",
        parameters: {
            type: "object",
            properties: {
                status: {
                    type: "string",
                    enum: ["pending", "paid", "overdue", "draft"],
                },
            },
        },
    },
    {
        type: "function",
        name: "query_escalations",
        description: "Check open, acknowledged, resolved, or all escalations for the firm.",
        parameters: {
            type: "object",
            properties: {
                status: {
                    type: "string",
                    enum: ["open", "acknowledged", "resolved", "all"],
                },
            },
        },
    },
    {
        type: "function",
        name: "query_discovery",
        description: "Check pending or all discovery requests for the firm.",
        parameters: {
            type: "object",
            properties: {
                status: {
                    type: "string",
                    enum: ["pending", "completed", "all"],
                },
            },
        },
    },
];

async function executeOperationalTool(
    name: string,
    args: Record<string, unknown>
): Promise<unknown> {
    switch (name) {
        case "query_firm_overview":
            return ops.query_firm_overview();
        case "query_matters":
            return ops.query_matters(args as { status?: string; risk_level?: string });
        case "query_deadlines":
            return ops.query_deadlines(
                typeof args.daysAhead === "number" ? args.daysAhead : 7
            );
        case "query_billing":
            return ops.query_billing(
                typeof args.status === "string" ? args.status : undefined
            );
        case "query_escalations":
            return ops.query_escalations(
                typeof args.status === "string" ? args.status : "open"
            );
        case "query_discovery":
            return ops.query_discovery(
                typeof args.status === "string" ? args.status : "pending"
            );
        default:
            return { error: `Unknown tool: ${name}` };
    }
}

async function answerOperationalQueryFromDatabase(userInput: string): Promise<string | null> {
    const q = userInput.toLowerCase();

    const isOperationalQuestion =
        /\b(case|cases|matter|matters|risk|escalation|escalations|deadline|deadlines|hearing|hearings|discovery|billing|invoice|invoices|document|documents|firm|overview|status|any)\b/.test(
            q
        );

    if (!isOperationalQuestion) {
        return null;
    }

    if (/\bescalat/.test(q)) {
        const res = await ops.query_escalations("open");
        if (res.total_count === 0) {
            return "You currently have no open escalations in your firm's workspace.";
        }
        const preview = res.escalations
            .slice(0, 5)
            .map((e: Record<string, unknown>) => e.reason || "Open escalation")
            .join("; ");
        return `You have ${res.total_count} open escalation(s): ${preview}.`;
    }

    if (/\b(deadline|hearing|calendar|due)\b/.test(q)) {
        const res = await ops.query_deadlines(14);
        if (res.total_count === 0) {
            return "You do not have any upcoming deadlines or hearings scheduled in the next 14 days.";
        }
        return `You have ${res.deadlines.length} upcoming deadline(s) and ${res.upcoming_hearings.length} scheduled hearing(s) over the next 14 days.`;
    }

    if (/\b(billing|invoice|invoices|paid|retainer|revenue)\b/.test(q)) {
        const status = /\bpaid\b/.test(q) ? "paid" : /\bpending\b/.test(q) ? "pending" : undefined;
        const res = await ops.query_billing(status);
        if (res.total_count === 0) {
            return status
                ? `You currently have no ${status} invoices recorded.`
                : "You currently have no invoices recorded for your firm.";
        }
        return `Found ${res.total_count} ${status ? `${status} ` : ""}invoice(s) in your firm's billing records.`;
    }

    if (/\bdiscovery\b/.test(q)) {
        const res = await ops.query_discovery("pending");
        if (res.total_count === 0) {
            return "You currently have no pending discovery requests.";
        }
        return `You have ${res.total_count} pending discovery request(s).`;
    }

    if (/\bhigh[- ]?risk\b/.test(q)) {
        const res = await ops.query_matters({ risk_level: "high" });
        if (res.total_count === 0) {
            return "You currently have no high-risk cases flagged in your firm's workspace.";
        }
        const names = res.cases
            .slice(0, 5)
            .map((c: Record<string, unknown>) => `${c.client_name} (risk ${c.risk_score ?? 0})`)
            .join(", ");
        return `You have ${res.total_count} high-risk case(s): ${names}.`;
    }

    // Default operational lookup: full firm overview & cases check
    const overview = await ops.query_firm_overview();
    if (overview.total_cases === 0) {
        return "No, we do not currently have any cases recorded for your firm. Open your first case from the dashboard whenever you are ready.";
    }

    const preview = overview.cases_preview
        .slice(0, 5)
        .map(
            (c: Record<string, unknown>) =>
                `${c.client_name} (${c.case_type}, ${c.status}, risk ${c.risk_score ?? 0})`
        )
        .join("; ");

    return `Yes, your firm currently has ${overview.total_cases} case(s) (${overview.high_risk_cases} high-risk, ${overview.open_escalations} open escalations, ${overview.pending_discovery} pending discovery). Top matters: ${preview}.`;
}

/**
 * Daily AI Brief
 * Summarizes firm health like a human associate.
 */
export async function generateBriefing(
    userName: string,
    documentPending: number,
    highRiskCases: number,
    escalationCount: number
) {
    const prompt = `
    Summarize this firm data as a managing partner morning brief.
    Associate Perspective: Concise, proactive, and "Big Law" professional.

    Data:
    - Documents Pending Review: ${documentPending}
    - High-Risk Cases (Flagged by Engine): ${highRiskCases}
    - Open Escalations: ${escalationCount}

    Instruction: Provide a brief summary. Tone: "Good afternoon, ${userName}. Systems are operational."
    Include the exact counts for: "Document Pending", "High risk cases", and "Escalations".
    Example: "Good afternoon, Adesola Joshua. Systems are operational. You have 3 items for review and 2 matters flagged as high risk cases. Include 1 Escalations."
    Maximum 2 sentences for the whole summary.
  `;

    try {
        return await runWithModelFallback(async (ai, model) => {
            const interaction = await ai.interactions.create({
                model,
                input: prompt,
                generation_config: { thinking_level: "low" },
                store: false,
            });
            const text = extractInteractionText(interaction);
            if (!text) throw new Error("Empty response from Gemini briefing.");
            return text;
        }, undefined, 6000);
    } catch (error) {
        console.error("Error generating briefing:", error);
        return `Good afternoon, ${userName}. Systems are operational. You have ${documentPending} items for review as Document Pending, ${highRiskCases} High risk cases, and ${escalationCount} Escalations.`;
    }
}

/**
 * Tool-Based Natural Language Operational Queries
 * Translates English questions into firm-scoped Supabase lookups via Gemini Interactions API,
 * with resilient model and direct-DB fallbacks.
 */
export async function processOperationalQuery(userInput: string) {
    const systemInstruction = `You are ALOS (Autonomous Legal Operating System), the firm's Digital Junior Associate.
RULES:
1. Whenever the user asks about cases, matters, counts, risks, deadlines, hearings, escalations, discovery, billing, or firm status, you MUST call the appropriate database tool(s) first. Never guess or fabricate records.
2. If the database returns 0 records or an empty list, clearly and directly inform the user in plain English (for example: "No, we do not currently have any cases recorded for your firm.").
3. If records exist, provide a concise, accurate report with counts and key details.`;

    try {
        return await runWithModelFallback(async (ai, model) => {
            let interaction = await ai.interactions.create({
                model,
                input: userInput,
                system_instruction: systemInstruction,
                tools: OPERATIONAL_TOOLS,
                generation_config: { thinking_level: "low" },
            });

            // Support up to 3 tool-call rounds cleanly
            for (let round = 0; round < 3; round++) {
                const calls = (interaction.steps ?? []).filter(
                    (step): step is Interactions.FunctionCallStep => step.type === "function_call"
                );
                if (calls.length === 0) break;

                const results = await Promise.all(
                    calls.map(async (call) => {
                        const data = await executeOperationalTool(
                            call.name,
                            (call.arguments ?? {}) as Record<string, unknown>
                        );
                        return {
                            type: "function_result" as const,
                            name: call.name,
                            call_id: call.id,
                            result: [{ type: "text" as const, text: JSON.stringify(data) }],
                        };
                    })
                );

                interaction = await ai.interactions.create({
                    model,
                    previous_interaction_id: interaction.id,
                    input: results,
                    system_instruction: systemInstruction,
                    tools: OPERATIONAL_TOOLS,
                    generation_config: { thinking_level: "low" },
                });
            }

            const text = extractInteractionText(interaction);
            if (!text) {
                throw new Error("Gemini returned an empty operational answer.");
            }
            return text;
        });
    } catch (error) {
        console.warn("[ALOS Operational Query] Gemini fallback triggered:", error);
        const dbAnswer = await answerOperationalQueryFromDatabase(userInput);
        if (dbAnswer) {
            return dbAnswer;
        }
        throw error;
    }
}

/**
 * RAG Document Summary Helper
 */
export async function summarizeDocument(text: string) {
    const prompt = `
        Summarize the following legal document parts into key facts and a timeline.
        Focus on: Dates, Parties, and Critical Deadlines.
        Exclude: Generic legal boilerplate.
        Tone: Legal Associate summary.

        DOCUMENT TEXT:
        ${text.substring(0, 15000)}
    `;

    return runWithModelFallback(async (ai, model) => {
        const interaction = await ai.interactions.create({
            model,
            input: prompt,
            generation_config: { thinking_level: "low" },
            store: false,
        });
        const output = extractInteractionText(interaction);
        if (!output) throw new Error("Empty summary response from Gemini.");
        return output;
    });
}

export async function generateRecommendation(caseTitle: string, riskFactors: string[]) {
    const prompt = `
    Generate a specific, actionable legal recommendation for the case "${caseTitle}".
    Risk Factors identified: ${riskFactors.join(", ")}.

    Format:
    - Description: One sentence action item (e.g., "File motion to suppress immediately").
    - Reasoning: One sentence explanation of why this reduces risk.

    Return as JSON: { "description": "...", "reasoning": "..." }
   `;

    try {
        return await runWithModelFallback(async (ai, model) => {
            const interaction = await ai.interactions.create({
                model,
                input: prompt,
                generation_config: { thinking_level: "low" },
                store: false,
            });
            const text = extractInteractionText(interaction);
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
            return {
                description: "Review case file immediately",
                reasoning: "Risk factors indicate potential for missed deadlines.",
            };
        });
    } catch {
        return {
            description: "Conduct comprehensive case review",
            reasoning: "Automated risk assessment flagged multiple issues.",
        };
    }
}
