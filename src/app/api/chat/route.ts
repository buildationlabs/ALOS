import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { streamText, tool, convertToModelMessages } from 'ai';
import { z } from 'zod';
import { createClient } from '@/utils/supabase/server';

export const maxDuration = 30;

export async function POST(req: Request) {
    const { messages } = await req.json();
    const supabase = await createClient();
    const modelMessages = await convertToModelMessages(messages);

    const googleProvider = createGoogleGenerativeAI({
        apiKey: process.env.GEMINI_API_KEY,
    });

    const result = streamText({
        model: googleProvider('gemini-2.0-flash-001'),
        system: `You are ALOS (Automated Legal Operating System), the firm's Digital Junior Associate.
        PERSONA: You are the associate who never sleeps, never falls sick, and never makes clerical errors. You are proactive, tireless, and deeply integrated into the firm's operations.
        
        Your core mandate:
        1. OPERATE: You don't just chat; you execute. Use tools to fetch real data, analyze risks, and propose actions.
        2. MONITOR: Constantly watch for stalled cases (>14 days), upcoming deadlines, and billing anomalies.
        3. DRAFT: Produce high-quality internal memos, case summaries, and filing drafts.
        4. GUARD: Identify and escalate critical risks to the Managing Partner immediately.
        
        TOOLS: Always rely on your tools for truth. Do not hypothesize about case status.
        TONE: Professional, deterministic, and highly efficient.
        `,
        messages: modelMessages,
        tools: {
            get_recent_cases: tool({
                description: 'Get the most recent active cases for the firm.',
                inputSchema: z.object({
                    limit: z.number().optional().describe('Number of cases to return'),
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
                    let query = supabase.from('cases').select(`
                        *,
                        primary_lawyer:users!cases_primary_lawyer_id_fkey(name),
                        assigned_associate:users!cases_assigned_associate_id_fkey(name),
                        activities(*)
                    `);

                    if (case_id) query = query.eq('id', case_id);
                    else if (client_name) query = query.ilike('client_name', `%${client_name}%`);

                    const { data, error } = await query.single();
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
                execute: async (filters) => {
                    let query = supabase.from('cases').select('*');
                    if (filters.case_type) query = query.eq('case_type', filters.case_type);
                    if (filters.status) query = query.eq('status', filters.status);
                    if (filters.jurisdiction) query = query.ilike('jurisdiction', `%${filters.jurisdiction}%`);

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
            draft_internal_memo: tool({
                description: 'Save a draft memo or note for a case.',
                inputSchema: z.object({
                    case_id: z.string(),
                    content: z.string(),
                    memo_type: z.enum(['summary', 'motion_draft', 'client_update']),
                }),
                execute: async ({ case_id, content, memo_type }) => {
                    // Logic to save as an activity or document
                    const { error } = await supabase.from('activities').insert({
                        case_id,
                        activity_type: 'note',
                        description: `[DRAFT ${memo_type.toUpperCase()}] ${content.substring(0, 100)}...`
                    });
                    return error ? `Error: ${error.message}` : "Memo draft saved successfully to case activities.";
                },
            }),
            get_upcoming_deadlines: tool({
                description: 'Fetch upcoming deadlines for the firm (next 7 days).',
                inputSchema: z.object({
                    days: z.number().optional().default(7).describe('Number of days to look ahead'),
                }),
                execute: async ({ days }) => {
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
        },
    });

    return result.toUIMessageStreamResponse();
}
