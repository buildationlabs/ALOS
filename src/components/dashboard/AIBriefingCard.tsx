import { AlertCircle, CheckCircle, Clock } from "lucide-react";
import Link from "next/link";
import { ALOSLogo } from "@/components/brand/ALOSLogo";

interface AIBriefingCardProps {
    userName: string;
    documentPending: number;
    riskCount: number;
    escalationCount: number;
    briefingText?: string;
}

export function AIBriefingCard({
    userName,
    documentPending,
    riskCount,
    escalationCount,
    briefingText,
}: AIBriefingCardProps) {
    const defaultBriefing = `Good afternoon, ${userName}. Systems are operational. You have <span class="font-bold text-accent">${documentPending} Document Pending</span>, <span class="font-bold text-accent">${riskCount} High risk cases</span>, and <span class="font-bold text-accent">${escalationCount} Escalations</span>.`;

    return (
        <div className="bg-gradient-to-r from-primary to-primary-light rounded-xl shadow-md p-6 text-white relative overflow-hidden">
            <div className="relative z-10">
                <div className="flex items-center space-x-2.5 mb-3">
                    <ALOSLogo variant="icon" size="sm" darkBg />
                    <h2 className="text-lg font-semibold tracking-wide">Your Daily Brief</h2>
                </div>

                <div
                    className="text-xl font-light mb-6"
                    dangerouslySetInnerHTML={{ __html: briefingText || defaultBriefing }}
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Link
                        href="/cases/filtered?type=urgent"
                        className="bg-white/10 rounded-lg p-4 hover:bg-white/20 transition-colors cursor-pointer border border-white/10 block group"
                    >
                        <div className="flex items-start justify-between">
                            <div className="flex items-center space-x-2">
                                <AlertCircle className="h-5 w-5 text-red-300" />
                                <span className="font-medium">Urgent Matters</span>
                            </div>
                            <span className="text-xs bg-red-500/80 px-2 py-0.5 rounded text-white font-mono">
                                HIGH
                            </span>
                        </div>
                        <p className="text-sm text-gray-200 mt-2 group-hover:text-white transition-colors">
                            Click to view all urgent legal matters requiring immediate attention.
                        </p>
                    </Link>

                    <Link
                        href="/cases/filtered?type=pending_tasks"
                        className="bg-white/10 rounded-lg p-4 hover:bg-white/20 transition-colors cursor-pointer border border-white/10 block group"
                    >
                        <div className="flex items-start justify-between">
                            <div className="flex items-center space-x-2">
                                <Clock className="h-5 w-5 text-yellow-300" />
                                <span className="font-medium">Pending Tasks</span>
                            </div>
                            <span className="text-xs bg-yellow-500/80 px-2 py-0.5 rounded text-white font-mono">
                                MED
                            </span>
                        </div>
                        <p className="text-sm text-gray-200 mt-2 group-hover:text-white transition-colors">
                            Review case tasks and deadlines for upcoming filings.
                        </p>
                    </Link>

                    <Link
                        href="/cases/filtered?type=compliance"
                        className="bg-white/10 rounded-lg p-4 hover:bg-white/20 transition-colors cursor-pointer border border-white/10 block group"
                    >
                        <div className="flex items-start justify-between">
                            <div className="flex items-center space-x-2">
                                <CheckCircle className="h-5 w-5 text-green-300" />
                                <span className="font-medium">Compliance Check</span>
                            </div>
                            <span className="text-xs bg-green-500/80 px-2 py-0.5 rounded text-white font-mono">
                                HEALTHY
                            </span>
                        </div>
                        <p className="text-sm text-gray-200 mt-2 group-hover:text-white transition-colors">
                            View fully compliant and healthy cases monitoring.
                        </p>
                    </Link>
                </div>
            </div>
        </div>
    );
}
