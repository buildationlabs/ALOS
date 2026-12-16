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

        const { data: profile } = await supabase
            .from("profiles")
            .select("firm_id")
            .eq("id", user.id)
            .single();

        if (!profile?.firm_id) {
            return NextResponse.json(
                { answer: "Your account is not linked to a firm workspace yet. Please complete onboarding or contact support." },
                { status: 403 }
            );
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
