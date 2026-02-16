import { Star, AlertCircle, CheckCircle, Clock } from "lucide-react";

interface AIBriefingCardProps {
    userName: string;
    urgentCount: number;
    riskCount: number;
    briefingText?: string;
}

export function AIBriefingCard({ userName, urgentCount, riskCount, briefingText }: AIBriefingCardProps) {
    const defaultBriefing = `Good afternoon, ${userName}. You have <span class="font-bold text-accent">${urgentCount} urgent matters</span>, <span class="font-bold">1 unpaid invoice</span>, and <span class="font-bold text-red-200">${riskCount} cases at high risk</span>.`;

    return (
        <div className="bg-gradient-to-r from-primary to-primary-light rounded-xl shadow-lg p-6 text-white mb-8 relative overflow-hidden">
            {/* Background Decorative Elements */}
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-white/10 blur-3xl" />

            <div className="relative z-10">
                <div className="flex items-center space-x-2 mb-4">
                    <Star className="h-5 w-5 text-accent animate-pulse" />
                    <h2 className="text-lg font-semibold tracking-wide">AI Daily Briefing</h2>
                </div>

                <div className="text-2xl font-light mb-6" dangerouslySetInnerHTML={{ __html: briefingText || defaultBriefing }} />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 hover:bg-white/20 transition-colors cursor-pointer border border-white/10">
                        <div className="flex items-start justify-between">
                            <div className="flex items-center space-x-2">
                                <AlertCircle className="h-5 w-5 text-red-300" />
                                <span className="font-medium">Urgent Matters</span>
                            </div>
                            <span className="text-xs bg-red-500/80 px-2 py-0.5 rounded text-white font-mono">
                                {urgentCount > 0 ? "HIGH" : "LOW"}
                            </span>
                        </div>
                        <p className="text-sm text-gray-200 mt-2">
                            {urgentCount} cases require immediate attention within 48 hours.
                        </p>
                    </div>

                    <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 hover:bg-white/20 transition-colors cursor-pointer border border-white/10">
                        <div className="flex items-start justify-between">
                            <div className="flex items-center space-x-2">
                                <Clock className="h-5 w-5 text-yellow-300" />
                                <span className="font-medium">Pending Tasks</span>
                            </div>
                            <span className="text-xs bg-yellow-500/80 px-2 py-0.5 rounded text-white font-mono">
                                MED
                            </span>
                        </div>
                        <p className="text-sm text-gray-200 mt-2">
                            Review deadlines for upcoming filings.
                        </p>
                    </div>

                    <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 hover:bg-white/20 transition-colors cursor-pointer border border-white/10">
                        <div className="flex items-start justify-between">
                            <div className="flex items-center space-x-2">
                                <CheckCircle className="h-5 w-5 text-green-300" />
                                <span className="font-medium">Compliance Check</span>
                            </div>
                            <span className="text-xs bg-green-500/80 px-2 py-0.5 rounded text-white font-mono">
                                LOW
                            </span>
                        </div>
                        <p className="text-sm text-gray-200 mt-2">
                            System monitoring active across all cases.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
