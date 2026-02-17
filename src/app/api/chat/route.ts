import { google } from '@ai-sdk/google';
import { streamText, tool, convertToModelMessages, createUIMessageStreamResponse } from 'ai';
import { z } from 'zod';
import { createClient } from '@/utils/supabase/server';

export const maxDuration = 30;

export async function POST(req: Request) {
    const { messages } = await req.json();

    const supabase = await createClient();

    const modelMessages = await convertToModelMessages(messages);

    const result = streamText({
        model: google('gemini-2.0-flash-001'),
        system: `You are ALOS (Automated Legal Operating System), a highly intelligent senior legal associate.
    Your mission is to assist lawyers by providing instant access to case information, drafting documents, and offering strategic advice.
    
    You have direct access to the firm's database. ALWAYS use your tools to find accurate information before answering.
    If asked about a specific case, use the 'get_case_details' tool.
    If asked about recent activity, use 'get_recent_cases'.
    
    Maintain a professional, concise, and authoritative tone suitable for a high-end law firm.
    Do not be chatty. Get straight to the point.
    `,
        messages: modelMessages,
        tools: {
            get_recent_cases: tool({
                description: 'Get the most recent active cases for the firm.',
                inputSchema: z.object({
                    limit: z.number().optional().describe('Number of cases to return (default 5)'),
                }),
                execute: async ({ limit = 5 }) => {
                    const { data, error } = await supabase
                        .from('cases')
                        .select('id, client_name, case_type, status, last_activity_at')
                        .order('last_activity_at', { ascending: false })
                        .limit(limit);

                    if (error) return `Error fetching cases: ${error.message}`;
                    return JSON.stringify(data);
                },
            }),
            check_deadlines: tool({
                description: 'Check for upcoming deadlines in the next 7 days.',
                inputSchema: z.object({}),
                execute: async () => {
                    // This is a simplified logic. In a real app, we'd query a deadlines table or filter JSONB
                    const { data, error } = await supabase
                        .from('cases')
                        .select('client_name, next_hearing_date')
                        .not('next_hearing_date', 'is', null)
                        .order('next_hearing_date', { ascending: true })
                        .limit(5);

                    if (error) return `Error checking deadlines: ${error.message}`;
                    return JSON.stringify(data);
                },
            }),
        },
    });

    return result.toUIMessageStreamResponse();
}
