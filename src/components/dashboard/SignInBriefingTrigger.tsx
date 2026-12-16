"use client";

import { useEffect } from "react";
import { createClient } from "@/utils/supabase/client";

export function SignInBriefingTrigger({ firmId }: { firmId: string }) {
    useEffect(() => {
        const hasTriggered = sessionStorage.getItem(`alos_brief_triggered_${firmId}`);

        if (!hasTriggered) {
            const triggerBrief = async () => {
                try {
                    const supabase = createClient();
                    const { data: { session } } = await supabase.auth.getSession();

                    await fetch(
                        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/generate-daily-brief`,
                        {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json",
                                ...(session?.access_token
                                    ? { Authorization: `Bearer ${session.access_token}` }
                                    : {}),
                            },
                            body: JSON.stringify({ firm_id: firmId }),
                        }
                    );
                    sessionStorage.setItem(`alos_brief_triggered_${firmId}`, "true");
                } catch (err) {
                    console.error("Sign-in Briefing Trigger Error:", err);
                }
            };

            triggerBrief();
        }
    }, [firmId]);

    return null;
}
