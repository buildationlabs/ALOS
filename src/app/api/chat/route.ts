import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { streamText, tool, convertToModelMessages } from 'ai';
import { z } from 'zod';
import { createClient } from '@/utils/supabase/server';
import { resolveGeminiModel } from '@/lib/gemini';
import { SERVER_SUPPORT_MESSAGE } from '@/lib/errorMessages';

export const maxDuration = 30;

export async function POST(req: Request) {
    const supabase = await createClient();
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
        });
    }

    const { data: profile } = await supabase
        .from('profiles')
        .select('firm_id')
        .eq('id', user.id)
        .single();

    if (!profile?.firm_id) {
        return new Response(JSON.stringify({ error: 'Forbidden' }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' },
        });
    }

    const { messages } = await req.json();

    const google = createGoogleGenerativeAI({
        apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || '',
    });

    const activeModel = resolveGeminiModel(process.env.GEMINI_MODEL);

    try {
        const result = streamText({
            model: google(activeModel),
            maxRetries: 1,
            system: `You are ALOS (Automated Legal Operating System), the firm's Digital Junior Associate.
        PERSONA: You are the associate who never sleeps, never falls sick, and never makes clerical errors. You are proactive, tireless, and deeply integrated into the firm's operations.

        Your core mandate:
        1. OPERATE: You don't just chat; you execute. Use tools to fetch real data, analyze risks, and propose actions.
        2. MONITOR: Constantly watch for stalled cases (>14 days), upcoming deadlines, and billing anomalies.
        3. DRAFT: Produce high-quality internal memos, case summaries, and filing drafts.
        4. GUARD: Identify and escalate critical risks to the Managing Partner immediately.

        TOOLS: Always rely on your tools for truth. Do not hypothesize about case status. If tools return no records (empty array), clearly inform the user that no records currently exist in the database.
        TONE: Professional, deterministic, and highly efficient.
        `,
        messages: await convertToModelMessages(messages),
        tools: {
            get_recent_cases: tool({
                description: 'Get the most recent active cases for the firm.',
                inputSchema: z.object({
                    limit: z.number().optional().describe('Number of cases to return, default 5'),
                }),
                execute: async ({ limit = 5 }) => {
                    const { data, error } = await supabase
                        .from('cases')
                        .select('id, client_name, case_type, status, last_activity_at, risk_score')
                        .order('last_activity_at', { ascending: false })
                        .limit(limit);
                    return error ? `Error: ${error.message}` : JSON.stringify(data);
                },
            }),
            get_case_details: tool({
                description: 'Get comprehensive details for a specific case by its ID or client name.',
                inputSchema: z.object({
                    case_id: z.string().optional(),
                    client_name: z.string().optional(),
                }),
                execute: async ({ case_id, client_name }) => {
                    let query = supabase.from('cases').select('*, activities(*)');

                    if (case_id) query = query.eq('id', case_id);
                    else if (client_name) query = query.ilike('client_name', `%${client_name}%`);

                    const { data, error } = await query.limit(1);
                    return error ? `Error: ${error.message}` : JSON.stringify(data);
                },
            }),
            search_cases: tool({
                description: 'Search for cases based on type, jurisdiction, or status.',
                inputSchema: z.object({
                    case_type: z.string().optional(),
                    status: z.string().optional(),
                    jurisdiction: z.string().optional(),
                }),
                execute: async ({ case_type, status, jurisdiction }) => {
                    let query = supabase.from('cases').select('*');
                    if (case_type) query = query.eq('case_type', case_type);
                    if (status) query = query.eq('status', status);
                    if (jurisdiction) query = query.ilike('jurisdiction', `%${jurisdiction}%`);

                    const { data, error } = await query;
                    return error ? `Error: ${error.message}` : JSON.stringify(data);
                },
            }),
            get_stalled_cases: tool({
                description: 'Identify cases with no activity in the last 14 days.',
                inputSchema: z.object({}),
                execute: async () => {
                    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
                    const { data, error } = await supabase
                        .from('cases')
                        .select('id, client_name, last_activity_at')
                        .or(`last_activity_at.lt.${fourteenDaysAgo},last_activity_at.is.null`)
                        .eq('status', 'active');
                    return error ? `Error: ${error.message}` : JSON.stringify(data);
                },
            }),
            get_upcoming_deadlines: tool({
                description: 'Fetch upcoming deadlines for the firm.',
                inputSchema: z.object({
                    days: z.number().optional().describe('Number of days to look ahead, default 7'),
                }),
                execute: async ({ days = 7 }) => {
                    const futureDate = new Date();
                    futureDate.setDate(futureDate.getDate() + days);

                    const { data, error } = await supabase
                        .from('deadlines')
                        .select('*, cases(client_name)')
                        .eq('completed', false)
                        .lte('due_date', futureDate.toISOString())
                        .order('due_date', { ascending: true });

                    return error ? `Error: ${error.message}` : JSON.stringify(data);
                },
            }),
            draft_internal_memo: tool({
                description: 'Save a draft memo or note for a case.',
                inputSchema: z.object({
                    case_id: z.string(),
                    memo_content: z.string(),
                    memo_type: z.enum(['summary', 'motion_draft', 'client_update']),
                }),
                execute: async ({ case_id, memo_content, memo_type }) => {
                    const { error } = await supabase.from('activities').insert({
                        case_id,
                        user_id: user.id,
                        firm_id: profile.firm_id,
                        activity_type: 'note',
                        description: `[DRAFT ${memo_type.toUpperCase()}] ${memo_content.substring(0, 100)}...`
                    });
                    return error ? `Error: ${error.message}` : 'Memo draft saved successfully to case activities.';
                },
            }),
        },
        });

        return result.toUIMessageStreamResponse({
            onError: (error) => {
                console.error('Cortex Chat stream error:', error);
                return SERVER_SUPPORT_MESSAGE;
            },
        });
    } catch (error) {
        console.error('Cortex Chat API error:', error);
        return new Response(JSON.stringify({ error: SERVER_SUPPORT_MESSAGE }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
        });
    }
}
