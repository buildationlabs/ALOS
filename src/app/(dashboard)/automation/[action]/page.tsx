"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Activity, Bell, AlertTriangle, CreditCard, ChevronRight, Loader2, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";

const workflowMetadata: Record<
    string,
    { title: string; icon: typeof Activity; description: string; steps: string[]; edgeFunction: string }
> = {
    "inaction-escalation": {
        title: "Inaction Escalation Engine",
        icon: AlertTriangle,
        description:
            "Automated monitoring for cases with no activity for >14 days. These matters are prioritized for associate check-ins or partner escalation.",
        steps: [
            "Scan cases for last_activity_at",
            "Flag matters with zero activity",
            "Notify assigned associate",
            "Escalate to Managing Partner if unresolved",
        ],
        edgeFunction: "inaction-escalation",
    },
    "deadline-alerts": {
        title: "Deadline Alert System",
        icon: Bell,
        description:
            "Intelligent tracking of court dates, filing deadlines, and statute of limitations. Alerts are triggered at 30, 7, and 1-day intervals.",
        steps: [
            "Sync with court calendars",
            "Calculate warning thresholds",
            "Trigger Email & Dashboard notifications",
            "Confirm document readiness",
        ],
        edgeFunction: "deadline-alert",
    },
    "risk-monitoring": {
        title: "Dynamic Risk Detection",
        icon: Activity,
        description:
            "Real-time analysis of case facts and filings to detect high-risk scenarios, compliance issues, or adverse rulings.",
        steps: [
            "Evaluate litigation & compliance signals",
            "Detect stalled momentum or missing docs",
            "Real-time risk score adjustment",
            "Automated brief generation for risk",
        ],
        edgeFunction: "risk-monitor",
    },
    "billing-suite": {
        title: "Automated Billing & Recovery",
        icon: CreditCard,
        description:
            "Streamlined generation of invoices based on activity logs. Automatic follow-ups for outstanding retainers and trust account balances.",
        steps: [
            "Collate activity logs",
            "Verify hour allocations",
            "Generate draft invoices",
            "Trust account replenishment alerts",
        ],
        edgeFunction: "billing-automation",
    },
    "briefing-analytics": {
        title: "Briefing Analytics",
        icon: Activity,
        description:
            "Comprehensive analytics on partner briefing opens, read times, and action items derived from automated communications.",
        steps: [
            "Track email delivery rates",
            "Analyze recipient engagement",
            "Aggregate key risks highlighted",
            "Generate partner-level summary reports",
        ],
        edgeFunction: "generate-daily-brief",
    },
};

export default function AutomationActionPage() {
    const params = useParams();
    const action = params.action as string;
    const workflow = workflowMetadata[action];

    const [scanning, setScanning] = useState(false);
    const [scanStatus, setScanStatus] = useState<string | null>(null);

    const handleManualScan = async () => {
        if (!workflow) return;
        setScanning(true);
        setScanStatus(null);

        try {
            const supabase = createClient();
            const { data: { session } } = await supabase.auth.getSession();
            const res = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/${workflow.edgeFunction}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        ...(session?.access_token
                            ? { Authorization: `Bearer ${session.access_token}` }
                            : {}),
                    },
                    body: JSON.stringify({ trigger: "manual_ui" }),
                }
            );

            if (res.ok) {
                setScanStatus("Manual scan completed successfully.");
            } else {
                setScanStatus(`Scan triggered (status ${res.status}). Check Edge Function logs.`);
            }
        } catch {
            setScanStatus("Unable to reach Edge Function endpoint. Verify Supabase URL and function deployment.");
        } finally {
            setScanning(false);
        }
    };

    if (!workflow) {
        return (
            <div className="p-8 text-center bg-primary rounded-2xl max-w-xl mx-auto">
                <h1 className="text-2xl font-bold text-white mb-4">Workflow Not Found</h1>
                <p className="text-gray-300">The requested automation workflow does not exist.</p>
                <Link href="/automation" className="mt-4 inline-block text-accent hover:underline">
                    Back to Command Center
                </Link>
            </div>
        );
    }

    const Icon = workflow.icon;

    return (
        <div className="p-8 max-w-4xl mx-auto bg-primary rounded-3xl shadow-xl">
            <div className="mb-8 flex items-center space-x-4">
                <div className="p-3 bg-accent/15 rounded-xl">
                    <Icon className="w-8 h-8 text-accent" />
                </div>
                <div>
                    <h1 className="text-3xl font-bold text-white">{workflow.title}</h1>
                    <p className="text-gray-300 mt-1 text-xs tracking-wider">
                        {action.replace(/-/g, " ").toUpperCase()}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 space-y-6">
                    <section className="bg-primary-light/40 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                        <h2 className="text-lg font-semibold text-white mb-4">Description</h2>
                        <p className="text-gray-200 leading-relaxed">{workflow.description}</p>
                    </section>

                    <section className="bg-primary-light/40 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                        <h2 className="text-lg font-semibold text-white mb-4">Autonomous Execution Pipeline</h2>
                        <div className="space-y-4">
                            {workflow.steps.map((step, idx) => (
                                <div key={idx} className="flex items-center space-x-3 text-gray-200">
                                    <div className="w-6 h-6 rounded-full bg-accent/20 flex items-center justify-center text-[10px] font-bold text-accent shrink-0">
                                        {idx + 1}
                                    </div>
                                    <span className="text-sm">{step}</span>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>

                <div className="space-y-6">
                    <div className="bg-accent/10 border border-accent/25 rounded-2xl p-6">
                        <h3 className="text-accent font-bold mb-4">Workflow Status</h3>
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-xs text-gray-300">ACTIVE ENGINE</span>
                            <span className="px-2 py-1 bg-green-500/20 text-green-300 text-[10px] font-bold rounded">
                                OPERATIONAL
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={handleManualScan}
                            disabled={scanning}
                            className="w-full py-3 bg-accent text-primary font-bold rounded-xl hover:opacity-90 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
                        >
                            {scanning ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <>
                                    <span>Execute Manual Scan</span>
                                    <ChevronRight className="w-4 h-4" />
                                </>
                            )}
                        </button>
                        {scanStatus && (
                            <p className="mt-3 text-xs text-gray-200 flex items-start gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
                                <span>{scanStatus}</span>
                            </p>
                        )}
                    </div>

                    <div className="bg-primary-light/40 border border-white/10 rounded-2xl p-6">
                        <h3 className="text-white font-medium mb-4">Insights</h3>
                        <div className="space-y-4">
                            <div className="flex justify-between items-end">
                                <span className="text-[10px] text-gray-300 uppercase">Edge Worker</span>
                                <span className="text-xs font-mono text-white">{workflow.edgeFunction}</span>
                            </div>
                            <div className="flex justify-between items-end">
                                <span className="text-[10px] text-gray-300 uppercase">Status</span>
                                <span className="text-xs text-green-300 font-semibold">Ready</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
