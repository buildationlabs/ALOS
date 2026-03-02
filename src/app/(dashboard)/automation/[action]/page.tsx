"use client";

import { useParams } from "next/navigation";
import { Activity, Bell, AlertTriangle, CreditCard, ChevronRight } from "lucide-react";
import Link from "next/link";

const workflowMetadata: Record<string, { title: string; icon: any; description: string; steps: string[] }> = {
    "inaction-escalation": {
        title: "Inaction Escalation Engine",
        icon: AlertTriangle,
        description: "Automated monitoring for cases with no activity for >14 days. These matters are prioritized for associate check-ins or partner escalation.",
        steps: ["Scan cases for last_activity_at", "Flag matters with zero activity", "Notify assigned associate", "Escalate to Managing Partner if unresolved"],
    },
    "deadline-alerts": {
        title: "Deadline Alert System",
        icon: Bell,
        description: "Intelligent tracking of court dates, filing deadlines, and statute of limitations. Alerts are triggered at 30, 7, and 1-day intervals.",
        steps: ["Sync with court calendars", "Calculate warning thresholds", "Trigger Slack/Email notifications", "Confirm document readiness"],
    },
    "risk-monitoring": {
        title: "Dynamic Risk Detection",
        icon: Activity,
        description: "Real-time analysis of case facts and filings to detect high-risk scenarios, compliance issues, or adverse rulings.",
        steps: ["Sentiment analysis on filings", "Detection of key legal risk keywords", "Real-time risk score adjustment", "Automated brief generation for risk"],
    },
    "billing-suite": {
        title: "Automated Billing & Recovery",
        icon: CreditCard,
        description: "Streamlined generation of invoices based on activity logs. Automatic follow-ups for outstanding retainers and trust account balances.",
        steps: ["Collate activity logs", "Verify hour allocations", "Generate draft invoices", "Trust account replenishment alerts"],
    },
    "briefing-analytics": {
        title: "Briefing Analytics",
        icon: Activity,
        description: "Comprehensive analytics on partner briefing opens, read times, and action items derived from automated communications.",
        steps: ["Track email delivery rates", "Analyze recipient engagement", "Aggregate key risks highlighted", "Generate partner-level summary reports"],
    },
};

export default function AutomationActionPage() {
    const params = useParams();
    const action = params.action as string;
    const workflow = workflowMetadata[action];

    if (!workflow) {
        return (
            <div className="p-8 text-center">
                <h1 className="text-2xl font-bold text-white mb-4">Workflow Not Found</h1>
                <p className="text-gray-400">The requested automation workflow does not exist.</p>
                <Link href="/automation" className="mt-4 inline-block text-accent hover:underline">
                    Back to Command Center
                </Link>
            </div>
        );
    }

    const Icon = workflow.icon;

    return (
        <div className="p-8 max-w-4xl mx-auto">
            <div className="mb-8 flex items-center space-x-4">
                <div className="p-3 bg-accent/10 rounded-xl">
                    <Icon className="w-8 h-8 text-accent" />
                </div>
                <div>
                    <h1 className="text-3xl font-bold text-white">{workflow.title}</h1>
                    <p className="text-gray-400 mt-1">{action.replace(/-/g, ' ').toUpperCase()}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 space-y-6">
                    <section className="bg-primary-light/30 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                        <h2 className="text-lg font-semibold text-white mb-4">Description</h2>
                        <p className="text-gray-300 leading-relaxed">
                            {workflow.description}
                        </p>
                    </section>

                    <section className="bg-primary-light/30 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                        <h2 className="text-lg font-semibold text-white mb-4">Autonomous Execution Pipeline</h2>
                        <div className="space-y-4">
                            {workflow.steps.map((step, idx) => (
                                <div key={idx} className="flex items-center space-x-3 text-gray-300">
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
                    <div className="bg-accent/10 border border-accent/20 rounded-2xl p-6">
                        <h3 className="text-accent font-bold mb-4">Workflow Status</h3>
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-xs text-gray-400">ACTIVE ENGINE</span>
                            <span className="px-2 py-1 bg-green-500/20 text-green-400 text-[10px] font-bold rounded">OPERATIONAL</span>
                        </div>
                        <button className="w-full py-3 bg-accent text-primary font-bold rounded-xl hover:opacity-90 transition-all flex items-center justify-center space-x-2">
                            <span>Execute Manual Scan</span>
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="bg-primary-light/30 border border-white/10 rounded-2xl p-6">
                        <h3 className="text-white font-medium mb-4">Insights</h3>
                        <div className="space-y-4">
                            <div className="flex justify-between items-end">
                                <span className="text-[10px] text-gray-400 uppercase">Avg Response Time</span>
                                <span className="text-sm text-white">42ms</span>
                            </div>
                            <div className="flex justify-between items-end">
                                <span className="text-[10px] text-gray-400 uppercase">Daily Executions</span>
                                <span className="text-sm text-white">1,240</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
