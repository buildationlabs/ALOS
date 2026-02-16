import { createClient } from "@/utils/supabase/server";
import { generateBriefing } from "@/lib/gemini";
import { ActiveCasesTable } from "@/components/dashboard/ActiveCasesTable";
import { AIBriefingCard } from "@/components/dashboard/AIBriefingCard";
import { MetricCard } from "@/components/dashboard/MetricCard";
import Link from "next/link";
import { AlertTriangle, Briefcase, FileText, Clock } from "lucide-react";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect("/login");
    }

    // Fetch user profile for name
    const { data: profile } = await supabase
        .from("users")
        .select("name, role")
        .eq("id", user.id)
        .single();

    const userName = profile?.name || "User";

    // Fetch cases
    const { data: cases } = await supabase
        .from("cases")
        .select("*")
        .order("risk_score", { ascending: false });

    const activeCases = cases || [];

    // Metrics
    const totalCases = activeCases.length;
    const highRiskCases = activeCases.filter(c => (c.risk_score || 0) > 60).length;
    const mediumRiskCases = activeCases.filter(c => (c.risk_score || 0) > 30 && (c.risk_score || 0) <= 60).length;
    const lowRiskCases = activeCases.filter(c => (c.risk_score || 0) <= 30).length;

    // Urgent items (mock for demo)
    const urgentCount = 2;

    // Generate AI Briefing
    let briefingText = "";
    try {
        briefingText = await generateBriefing(userName, urgentCount, highRiskCases);
    } catch (e) {
        console.error("AI Generation failed:", e);
    }

    return (
        <div className="space-y-6">
            {/* AI Briefing Section */}
            <AIBriefingCard
                userName={userName}
                urgentCount={urgentCount}
                riskCount={highRiskCases}
                briefingText={briefingText}
            />

            {/* Metrics Grid */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <MetricCard
                    title="Active Cases"
                    value={totalCases}
                    trend="2 new"
                    trendDirection="up"
                    icon={Briefcase}
                />
                <MetricCard
                    title="Urgent Deadlines"
                    value={urgentCount}
                    icon={Clock}
                    urgent={true}
                    className="bg-red-50 border-danger"
                />
                <MetricCard
                    title="High Risk Cases"
                    value={highRiskCases}
                    trend={highRiskCases > 0 ? "Increased" : "Stable"}
                    trendDirection="up"
                    icon={AlertTriangle}
                    urgent={highRiskCases > 0}
                />
                <MetricCard
                    title="Documents Pending"
                    value="5"
                    trend="3 uploaded"
                    trendDirection="down"
                    icon={FileText}
                />
            </div>

            {/* Main Content Area */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Active Cases Table */}
                <div className="lg:col-span-2">
                    <ActiveCasesTable cases={activeCases} />
                </div>

                {/* Right Column: Risk Distribution / Quick Actions */}
                <div className="space-y-8">
                    {/* Risk Distribution Card */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <h3 className="text-lg font-medium text-gray-900 mb-4">Risk Overview</h3>
                        <div className="space-y-4">
                            <div className="relative pt-1">
                                <div className="flex mb-2 items-center justify-between">
                                    <div>
                                        <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-red-600 bg-red-200">
                                            High Risk ({highRiskCases})
                                        </span>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-xs font-semibold inline-block text-red-600">
                                            {totalCases > 0 ? Math.round((highRiskCases / totalCases) * 100) : 0}%
                                        </span>
                                    </div>
                                </div>
                                <div className="overflow-hidden h-2 mb-4 text-xs flex rounded bg-red-100">
                                    <div style={{ width: `${totalCases > 0 ? (highRiskCases / totalCases) * 100 : 0}%` }} className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-danger"></div>
                                </div>
                            </div>

                            <div className="relative pt-1">
                                <div className="flex mb-2 items-center justify-between">
                                    <div>
                                        <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-yellow-600 bg-yellow-200">
                                            Medium Risk ({mediumRiskCases})
                                        </span>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-xs font-semibold inline-block text-yellow-600">
                                            {totalCases > 0 ? Math.round((mediumRiskCases / totalCases) * 100) : 0}%
                                        </span>
                                    </div>
                                </div>
                                <div className="overflow-hidden h-2 mb-4 text-xs flex rounded bg-yellow-100">
                                    <div style={{ width: `${totalCases > 0 ? (mediumRiskCases / totalCases) * 100 : 0}%` }} className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-warning"></div>
                                </div>
                            </div>

                            <div className="relative pt-1">
                                <div className="flex mb-2 items-center justify-between">
                                    <div>
                                        <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-green-600 bg-green-200">
                                            Low Risk ({lowRiskCases})
                                        </span>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-xs font-semibold inline-block text-green-600">
                                            {totalCases > 0 ? Math.round((lowRiskCases / totalCases) * 100) : 0}%
                                        </span>
                                    </div>
                                </div>
                                <div className="overflow-hidden h-2 mb-4 text-xs flex rounded bg-green-100">
                                    <div style={{ width: `${totalCases > 0 ? (lowRiskCases / totalCases) * 100 : 0}%` }} className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-success"></div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
                        <div className="space-y-3">
                            <Link
                                href="/cases/new"
                                className="w-full flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary-light focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                            >
                                + New Case
                            </Link>
                            <button className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                                Upload Document
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
