import { GoogleGenAI, type Interactions } from "@google/genai";
import * as ops from "./operational_tools";

export const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen";
export const DEFAULT_FAST_MODEL = "gemini-3.5-flash-lite";

const FAST_FALLBACK_ORDER = [
    "gemini-3.5-flash-lite",
    "gemini-4-hydrogen",
    "gemini-3.8-flash",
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

// Short in-memory circuit breaker so degraded models (503 / timeout) are skipped immediately
const COOLDOWN_MS = 60_000;
const modelCooldownUntil = new Map<string, number>();

export function markModelFailure(model: string): void {
    modelCooldownUntil.set(model, Date.now() + COOLDOWN_MS);
}

export function isModelCoolingDown(model: string): boolean {
    const until = modelCooldownUntil.get(model);
    if (!until) return false;
    if (Date.now() >= until) {
        modelCooldownUntil.delete(model);
        return false;
    }
    return true;
}

/**
 * Resolves any deprecated or unset model identifier to the active default Gemini model.
 */
export function resolveGeminiModel(requested?: string | null): string {
    const trimmed = requested?.trim();
    if (!trimmed) return DEFAULT_FAST_MODEL;

    const normalized = trimmed.toLowerCase();
    if (
        DEPRECATED_MODELS.has(normalized) ||
        normalized.startsWith("gemini-1.5-") ||
        normalized.startsWith("gemini-2.0-") ||
        normalized.startsWith("gemini-2.5-")
    ) {
        return DEFAULT_FAST_MODEL;
    }

    return trimmed;
}

/**
 * Returns an ordered list of models with healthy (non-cooling-down) models first.
 * Fast high-availability `gemini-3.5-flash-lite` is prioritized for interactive responses
 * so transient 503 spikes on flagship models never hang the UI.
 */
export function getOrderedModels(preferred?: string | null, prioritizeFast = true): string[] {
    const envModel = (preferred ?? process.env.GEMINI_MODEL)?.trim();
    const resolvedEnv = envModel ? resolveGeminiModel(envModel) : null;

    const baseList = prioritizeFast
        ? resolvedEnv && resolvedEnv !== DEFAULT_GEMINI_MODEL && resolvedEnv !== DEFAULT_FAST_MODEL
            ? [resolvedEnv, ...FAST_FALLBACK_ORDER]
            : [...FAST_FALLBACK_ORDER]
        : [resolvedEnv || DEFAULT_GEMINI_MODEL, ...FAST_FALLBACK_ORDER];

    const unique = Array.from(new Set(baseList));
    const healthy = unique.filter((m) => !isModelCoolingDown(m));
    return healthy.length > 0 ? healthy : unique;
}

function getTimeoutForModel(model: string, defaultMs: number): number {
    // Give slower/heavier models a shorter probe window so fallback triggers quickly
    if (model === "gemini-4-hydrogen" || model === "gemini-3.8-flash") {
        return Math.min(defaultMs, 3500);
    }
    return defaultMs;
}

function createGenAIClient(timeoutMs = 5000): GoogleGenAI | null {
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
    options?: { preferredModel?: string | null; timeoutMs?: number; totalBudgetMs?: number }
): Promise<T> {
    const timeoutMs = options?.timeoutMs ?? 5500;
    const totalBudgetMs = options?.totalBudgetMs ?? 9000;
    const startedAt = Date.now();

    const apiKey = (
        process.env.GEMINI_API_KEY ||
        process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
        ""
    ).trim();
    if (!apiKey) {
        throw new Error("GEMINI_API_KEY is not configured.");
    }

    const models = getOrderedModels(options?.preferredModel, true);
    let lastError: unknown;

    for (const model of models) {
        const remainingMs = totalBudgetMs - (Date.now() - startedAt);
        if (remainingMs < 800) break;

        const attemptTimeout = Math.min(getTimeoutForModel(model, timeoutMs), remainingMs);
        const ai = createGenAIClient(attemptTimeout);
        if (!ai) break;

        try {
            return await task(ai, model);
        } catch (error) {
            lastError = error;
            markModelFailure(model);
            console.warn(
                `[ALOS Gemini] Model "${model}" failed (${attemptTimeout}ms budget), cooling down ${COOLDOWN_MS / 1000}s:`,
                error instanceof Error ? error.message : error
            );
        }
    }

    throw lastError instanceof Error
        ? lastError
        : new Error("All Gemini models failed to respond within the timeout budget.");
}

const OPERATIONAL_TOOLS: Interactions.Tool[] = [
    {
        type: "function",
        name: "query_firm_overview",
        description:
            "Get an overall operational snapshot of the firm including counts, cases, and team members.",
        parameters: { type: "object", properties: {} },
    },
    {
        type: "function",
        name: "query_matters",
        description: "List or filter legal matters/cases for the user's firm.",
        parameters: {
            type: "object",
            properties: {
                status: { type: "string", description: "active, dormant, or closed." },
                risk_level: { type: "string", enum: ["high", "medium", "low"] },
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
                daysAhead: { type: "number", description: "Days ahead to check (default 14)." },
            },
        },
    },
    {
        type: "function",
        name: "query_billing",
        description: "Overview of pending, paid, overdue, or draft invoices.",
        parameters: {
            type: "object",
            properties: {
                status: { type: "string", enum: ["pending", "paid", "overdue", "draft"] },
            },
        },
    },
    {
        type: "function",
        name: "query_escalations",
        description: "Check open, acknowledged, resolved, or all escalations.",
        parameters: {
            type: "object",
            properties: {
                status: { type: "string", enum: ["open", "acknowledged", "resolved", "all"] },
            },
        },
    },
    {
        type: "function",
        name: "query_discovery",
        description: "Check pending, completed, or all discovery requests.",
        parameters: {
            type: "object",
            properties: {
                status: { type: "string", enum: ["pending", "completed", "all"] },
            },
        },
    },
    {
        type: "function",
        name: "query_documents",
        description: "List uploaded documents for the firm.",
        parameters: {
            type: "object",
            properties: {
                status: { type: "string", enum: ["pending", "uploaded", "verified", "processed", "all"] },
            },
        },
    },
    {
        type: "function",
        name: "query_tasks",
        description: "List tasks across the firm.",
        parameters: {
            type: "object",
            properties: {
                status: { type: "string", enum: ["todo", "in_progress", "done", "all"] },
            },
        },
    },
    {
        type: "function",
        name: "query_person_details",
        description:
            "Look up detailed information about a specific person: team member, lawyer, client, opposing counsel, or adverse party.",
        parameters: {
            type: "object",
            properties: {
                nameOrEmail: { type: "string", description: "Person's name, email, or role." },
            },
            required: ["nameOrEmail"],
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
            return ops.query_deadlines(typeof args.daysAhead === "number" ? args.daysAhead : 14);
        case "query_billing":
            return ops.query_billing(typeof args.status === "string" ? args.status : undefined);
        case "query_escalations":
            return ops.query_escalations(typeof args.status === "string" ? args.status : "open");
        case "query_discovery":
            return ops.query_discovery(typeof args.status === "string" ? args.status : "pending");
        case "query_documents":
            return ops.query_documents(typeof args.status === "string" ? args.status : undefined);
        case "query_tasks":
            return ops.query_tasks(typeof args.status === "string" ? args.status : undefined);
        case "query_person_details":
            return ops.query_person_details(
                typeof args.nameOrEmail === "string" ? args.nameOrEmail : ""
            );
        default:
            return { error: `Unknown tool: ${name}` };
    }
}

/**
 * Daily AI Brief
 * Summarizes firm health concisely like a senior associate.
 */
export async function generateBriefing(
    userName: string,
    documentPending: number,
    highRiskCases: number,
    escalationCount: number
) {
    const prompt = `
    Summarize this firm data as a managing partner brief.
    Associate Perspective: Concise, proactive, and professional.

    Data:
    - Documents Pending Review: ${documentPending}
    - High-Risk Cases (Flagged by Engine): ${highRiskCases}
    - Open Escalations: ${escalationCount}

    Instruction: Start with "Good afternoon, ${userName}. Systems are operational."
    Include the exact counts for pending documents, high-risk cases, and open escalations.
    Maximum 2 sentences total.
  `;

    try {
        return await runWithModelFallback(
            async (ai, model) => {
                const interaction = await ai.interactions.create({
                    model,
                    input: prompt,
                    store: false,
                });
                const text = extractInteractionText(interaction);
                if (!text) throw new Error("Empty response from Gemini briefing.");
                return text;
            },
            { timeoutMs: 3500, totalBudgetMs: 4200 }
        );
    } catch (error) {
        console.error("Error generating briefing:", error);
        return `Good afternoon, ${userName}. Systems are operational. You have ${documentPending} pending document(s), ${highRiskCases} high-risk case(s), and ${escalationCount} open escalation(s).`;
    }
}

/**
 * Grounded Natural Language Operational Queries
 * Injects the live firm snapshot directly on turn 1 so answers return in ~1s without
 * unnecessary multi-round latency, while keeping tool calling available for deep lookups
 * and falling back to deterministic DB answers if Gemini is temporarily unavailable.
 */
export async function processOperationalQuery(userInput: string) {
    const snapshot = await ops.buildFirmContextSnapshot();
    const snapshotText = ops.formatFirmSnapshotForPrompt(snapshot);

    const systemInstruction = `You are ALOS (Autonomous Legal Operating System), the firm's Digital Junior Associate.

RULES:
1. Answer naturally, concisely, and accurately using the LIVE FIRM DATABASE SNAPSHOT below as ground truth. You already have every detail about the firm, cases, clients, opposing counsel, adverse parties, team members, lawyers, escalations, deadlines, discovery, documents, invoices, tasks, and recent activities.
2. Never invent or guess records. If a count is 0 or a list is empty, clearly state that there are currently none recorded.
3. For questions about a specific person or case, include relevant details (role, email, assigned lawyer, jurisdiction, risk score, status, opposing counsel, adverse party, billing, next hearing date).
4. Call a tool only if you need a fresh filtered lookup not already covered by the snapshot.

LIVE FIRM DATABASE SNAPSHOT:
${snapshotText}`;

    try {
        return await runWithModelFallback(
            async (ai, model) => {
                let interaction = await ai.interactions.create({
                    model,
                    input: userInput,
                    system_instruction: systemInstruction,
                    tools: OPERATIONAL_TOOLS,
                });

                for (let round = 0; round < 2; round++) {
                    const calls = (interaction.steps ?? []).filter(
                        (step): step is Interactions.FunctionCallStep =>
                            step.type === "function_call"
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
                    });
                }

                const text = extractInteractionText(interaction);
                if (!text) {
                    throw new Error("Gemini returned an empty operational answer.");
                }
                return text;
            },
            { timeoutMs: 5500, totalBudgetMs: 8500 }
        );
    } catch (error) {
        console.warn("[ALOS Operational Query] Using grounded DB fallback:", error);
        return ops.answerOperationalQueryFromSnapshot(userInput, snapshot);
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

    return runWithModelFallback(
        async (ai, model) => {
            const interaction = await ai.interactions.create({
                model,
                input: prompt,
                store: false,
            });
            const output = extractInteractionText(interaction);
            if (!output) throw new Error("Empty summary response from Gemini.");
            return output;
        },
        { timeoutMs: 8000, totalBudgetMs: 12000 }
    );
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
        return await runWithModelFallback(
            async (ai, model) => {
                const interaction = await ai.interactions.create({
                    model,
                    input: prompt,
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
            },
            { timeoutMs: 5000, totalBudgetMs: 8000 }
        );
    } catch {
        return {
            description: "Conduct comprehensive case review",
            reasoning: "Automated risk assessment flagged multiple issues.",
        };
    }
}
