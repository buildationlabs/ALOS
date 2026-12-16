import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { processOperationalQuery } from "@/lib/gemini";
import { SERVER_SUPPORT_MESSAGE } from "@/lib/errorMessages";

export async function POST(req: Request) {
    try {
        const supabase = await createClient();
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
            return NextResponse.json({ answer: "Please sign in to continue." }, { status: 401 });
        }

        const { query } = await req.json();
        if (!query || typeof query !== "string" || !query.trim()) {
            return NextResponse.json({ answer: "Please enter a question to search." }, { status: 400 });
        }

        const answer = await processOperationalQuery(query.trim());
        return NextResponse.json({ answer });
    } catch (error) {
        console.error("Ask ALOS Error:", error);
        return NextResponse.json({ answer: SERVER_SUPPORT_MESSAGE }, { status: 500 });
    }
}
