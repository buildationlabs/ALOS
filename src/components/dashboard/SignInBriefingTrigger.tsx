"use client";

import { useEffect } from "react";

export function SignInBriefingTrigger({ firmId }: { firmId: string }) {
    useEffect(() => {
        // Use sessionStorage to ensure we only trigger once per browser session
        const hasTriggered = sessionStorage.getItem(`alos_brief_triggered_${firmId}`);

        if (!hasTriggered) {
            console.log("ALOS: Triggering sign-in intelligence brief...");

            fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/generate-daily-brief`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ firm_id: firmId })
            })
                .then(() => {
                    sessionStorage.setItem(`alos_brief_triggered_${firmId}`, "true");
                })
                .catch(err => console.error("Sign-in Briefing Trigger Error:", err));
        }
    }, [firmId]);

    return null; // Invisible bridge component
}
