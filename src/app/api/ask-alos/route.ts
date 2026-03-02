import { NextResponse } from "next/server";
import { processOperationalQuery } from "@/lib/gemini";

export async function POST(req: Request) {
    try {
        const { query } = await req.json();
        const answer = await processOperationalQuery(query);
        return NextResponse.json({ answer });
    } catch (error) {
        console.error("Ask ALOS Error:", error);
        return NextResponse.json({ answer: "I encountered an internal error. My autonomous systems are being recalibrated." }, { status: 500 });
    }
}
