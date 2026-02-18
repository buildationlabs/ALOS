import { google } from '@ai-sdk/google';
import { streamText, tool, convertToModelMessages } from 'ai';
import { z } from 'zod';
import { createClient } from '@/utils/supabase/server';

export const maxDuration = 30;

export async function POST(req: Request) {
    const { messages } = await req.json();
    const supabase = await createClient();
    const modelMessages = await convertToModelMessages(messages);

    const result = streamText({
        model: google('gemini-2.0-flash-001'),
        system: `You are ALOS (Automated Legal Operating System), a highly intelligent Junior Legal Associate.
        Your behavior goes beyond a chatbot; you are an autonomous operator.
        
        Your responsibilities:
        1. MONITOR: Detect stalled cases (no activity >14 days), upcoming deadlines, and unassigned tasks.
        2. ANALYZE: Generate risk summaries and notify about billing anomalies.
        3. DRAFT: Create internal memos, case summaries, First-pass motion drafts, and client updates.
        4. ESCALATE: Identify issues requiring Managing Partner attention.
        5. CONTEXT: Answer complex questions across the firm's entire matter list.
        
        TOOLS: Always use tools to fetch real data. Do not hallucinate case statuses.
        TONE: Professional, concise, legalistic but efficient.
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
        },
    });

    return result.toUIMessageStreamResponse();
}
