import { createClient } from "@/utils/supabase/server";
import { getUserProfile } from "@/lib/getUserProfile";
import { AutomationStats } from "@/components/automation/AutomationStats";
import { AutomationRulesList } from "@/components/automation/AutomationRulesList";
import { RecentActivityLog } from "@/components/automation/RecentActivityLog";
import { redirect } from "next/navigation";
import { Zap, PlayCircle, Loader2 } from "lucide-react";

export default async function AutomationPage() {
    const supabase = await createClient();
    const profile = await getUserProfile();

    if (!profile) redirect("/login");
    // Only MPs and Admins can access this page
    if (!["managing_partner", "admin"].includes(profile.role)) {
        redirect("/dashboard");
    }

    return (
        <div className="space-y-6">
            <div className="md:flex md:items-center md:justify-between">
                <div className="min-w-0 flex-1">
                    <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:truncate sm:text-3xl sm:tracking-tight flex items-center gap-3">
                        <Zap className="h-8 w-8 text-accent" />
                        Automation Command Center
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Monitor and control the autonomous agents managing your firm.
                    </p>
                </div>
                <div className="mt-4 flex md:ml-4 md:mt-0">
                    <form action={async () => {
                        "use server";
                        try {
                            const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/risk-recalculator`, {
                                method: 'POST',
                                headers: {
                                    'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
                                    'Content-Type': 'application/json'
                                }
                            });
                            // Ideally, we'd handle success/error feedback here (e.g., toast)
                        } catch (e) {
                            console.error("Failed to trigger analysis", e);
                        }
                    }}>
                        <button
                            type="submit"
                            className="inline-flex items-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 mr-3"
                        >
                            <PlayCircle className="-ml-0.5 mr-1.5 h-5 w-5 text-gray-400" aria-hidden="true" />
                            Run Risk Analysis Now
                        </button>
                    </form>

                    <form action={async () => {
                        "use server";
                        try {
                            // Trigger Invoice Generation for All Active Cases
                            await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/invoice-generator`, {
                                method: 'POST',
                                headers: {
                                    'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
                                    'Content-Type': 'application/json'
                                },
                                body: JSON.stringify({ mode: 'batch' })
                            });
                        } catch (e) {
                            console.error("Failed to trigger invoices", e);
                        }
                    }}>
                        <button
                            type="submit"
                            className="inline-flex items-center rounded-md bg-primary px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                            <Zap className="-ml-0.5 mr-1.5 h-5 w-5" aria-hidden="true" />
                            Generate Pending Invoices
                        </button>
                    </form>
                </div>
            </div>

            {/* Quick Stats */}
            <AutomationStats />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Rules & Config */}
                <div className="lg:col-span-2 space-y-8">
                    <AutomationRulesList />
                </div>

                {/* Right Column: Activity Feed */}
                <div className="space-y-8">
                    <RecentActivityLog />
                </div>
            </div>
        </div>
    );
}
