import { createClient } from "@/utils/supabase/server";
import { generateBriefing } from "@/lib/gemini";
import { getUserProfile } from "@/lib/getUserProfile";
import { ActiveCasesTable } from "@/components/dashboard/ActiveCasesTable";
import { AIBriefingCard } from "@/components/dashboard/AIBriefingCard";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { BillingOverview } from "@/components/dashboard/BillingOverview";
import Link from "next/link";
import {
    AlertTriangle,
    Briefcase,
    FileText,
    Clock,
    ShieldAlert,
    Users,
    ClipboardList,
} from "lucide-react";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
    const supabase = await createClient();
    const profile = await getUserProfile();

    if (!profile) {
        redirect("/login");
    }

    const userName = profile.name;
    const userRole = profile.role;

    // Fetch cases - RLS will handle filtering per role
    const { data: cases } = await supabase
        .from("cases")
        .select("*")
        .order("risk_score", { ascending: false });

    const activeCases = cases || [];

    // Metrics
    const totalCases = activeCases.length;
    const highRiskCases = activeCases.filter((c) => (c.risk_score || 0) > 60).length;
    const mediumRiskCases = activeCases.filter(
        (c) => (c.risk_score || 0) > 30 && (c.risk_score || 0) <= 60
    ).length;
    const lowRiskCases = activeCases.filter((c) => (c.risk_score || 0) <= 30).length;

    // Fetch role-specific data
    let escalationCount = 0;
    let pendingRecommendations = 0;

    // Only fetch escalations if role allows access
    if (userRole === "managing_partner") {
        const { count: escCount } = await supabase
            .from("escalations")
            .select("*", { count: "exact", head: true })
            .eq("status", "open");
        escalationCount = escCount || 0;
    }

    // Only fetch recommendations for legal staff
    if (["managing_partner", "associate", "paralegal"].includes(userRole)) {
        const { count: recCount } = await supabase
            .from("recommendations")
            .select("*", { count: "exact", head: true })
            .eq("status", "pending");
        pendingRecommendations = recCount || 0;
    }

    // Generate AI Briefing (only for legal staff)
    let briefingText = "";
    if (["managing_partner", "associate", "paralegal"].includes(userRole)) {
        try {
            briefingText = await generateBriefing(
                userName,
                pendingRecommendations,
                highRiskCases
            );
        } catch (e) {
            console.error("AI Generation failed:", e);
        }
    }

    // Role-specific dashboard title
    const dashboardTitles: Record<string, string> = {
        managing_partner: "Firm Governance Overview",
        associate: "My Case Execution",
        paralegal: "Operational Support Tasks",
        admin: "Financial & Systems Control",
    };

    return (
        <div className="space-y-6">
            {/* AI Briefing Section - Legal Roles Only */}
            {userRole !== "admin" && (
                <AIBriefingCard
                    userName={userName}
                    urgentCount={pendingRecommendations}
                    riskCount={highRiskCases}
                    briefingText={briefingText}
                />
            )}

            {/* Metrics Grid — STRICT USER ROLE ENFORCEMENT */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {/* 1. Case Load / System Users */}
                {userRole !== "admin" ? (
                    <MetricCard
                        title={
                            userRole === "managing_partner"
                                ? "Total Firm Cases"
                                : "My Active Cases"
                        }
                        value={totalCases}
                        trend={totalCases > 0 ? "Active" : "None"}
                        trendDirection="up"
                        icon={Briefcase}
                    />
                ) : (
                    <MetricCard
                        title="System Users"
                        value="4" // Placeholder for real user count if needed
                        icon={Users}
                    />
                )}

                {/* 2. Risk / Tasks / Doc Status */}
                {userRole === "managing_partner" && (
                    <MetricCard
                        title="High Risk Cases"
                        value={highRiskCases}
                        trend={highRiskCases > 0 ? "Needs attention" : "Stable"}
                        trendDirection="up"
                        icon={AlertTriangle}
                        urgent={highRiskCases > 0}
                    />
                )}
                {userRole === "associate" && (
                    <MetricCard
                        title="My High Risk Cases"
                        value={highRiskCases}
                        trend="Priority Focus"
                        icon={AlertTriangle}
                        urgent={highRiskCases > 0}
                    />
                )}
                {userRole === "paralegal" && (
                    <MetricCard
                        title="Pending Tasks"
                        value={5} // Placeholder for task count
                        trend="Due this week"
                        icon={ClipboardList}
                    />
                )}
                {userRole === "admin" && (
                    <MetricCard
                        title="Pending Invoices"
                        value={3} // Placeholder or fetched real data
                        trend="Needs follow-up"
                        icon={FileText}
                        urgent={true}
                    />
                )}

                {/* 3. Governance / Ops Stats */}
                {userRole === "managing_partner" && (
                    <MetricCard
                        title="Open Escalations"
                        value={escalationCount}
                        icon={ShieldAlert}
                        urgent={escalationCount > 0}
                        className={
                            escalationCount > 0 ? "bg-red-50 border-danger" : ""
                        }
                    />
                )}
                {userRole !== "managing_partner" && userRole !== "admin" && (
                    <MetricCard
                        title="Pending Actions"
                        value={pendingRecommendations}
                        icon={Clock}
                        urgent={pendingRecommendations > 0}
                    />
                )}
                {userRole === "admin" && (
                    <MetricCard
                        title="Monthly Revenue"
                        value="$45k"
                        trend="+12% from last month"
                        trendDirection="up"
                        icon={Clock} // Reusing clock, ideally replace with Chart icon
                    />
                )}

                {/* 4. Common / Doc Stats */}
                <MetricCard
                    title={userRole === "admin" ? "Total Invoices" : "Documents Pending"}
                    value={userRole === "admin" ? "128" : "5"}
                    trend="This Week"
                    trendDirection="up"
                    icon={FileText}
                />
            </div>

            {/* Main Content Area */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Role-Specific Content */}
                <div className="lg:col-span-2">
                    <div className="mb-4">
                        <h2 className="text-lg font-semibold text-gray-900">
                            {dashboardTitles[userRole] || "Dashboard"}
                        </h2>
                    </div>

                    {/* MANAGING PARTNER & ASSOCIATE: See Cases */}
                    {(userRole === "managing_partner" || userRole === "associate") && (
                        <ActiveCasesTable cases={activeCases} />
                    )}

                    {/* PARALEGAL: See Tasks (Placeholder for now) */}
                    {userRole === "paralegal" && (
                        <ActiveCasesTable cases={activeCases} /> // Can swap for TaskTable later
                    )}

                    {/* ADMIN: See Billing Overview */}
                    {userRole === "admin" && <BillingOverview />}
                </div>

                {/* Right Column: Widgets */}
                <div className="space-y-8">
                    {/* Risk Distribution - ONLY valid for Managing Partner (Firm-wide) or Associate (My Risk) */}
                    {/* Admin & Paralegal do NOT see risk analytics */}
                    {(userRole === "managing_partner" || userRole === "associate") && (
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                            <h3 className="text-lg font-medium text-gray-900 mb-4">
                                {userRole === "managing_partner"
                                    ? "Firm Risk Distribution"
                                    : "My Case Risk Profile"}
                            </h3>
                            <div className="space-y-4">
                                {/* Risk Bars */}
                                {["High", "Medium", "Low"].map((level) => {
                                    const count =
                                        level === "High"
                                            ? highRiskCases
                                            : level === "Medium"
                                                ? mediumRiskCases
                                                : lowRiskCases;
                                    const color =
                                        level === "High"
                                            ? "red"
                                            : level === "Medium"
                                                ? "yellow"
                                                : "green";
                                    const percentage =
                                        totalCases > 0
                                            ? Math.round((count / totalCases) * 100)
                                            : 0;

                                    // Map color names to Tailwind classes classes carefully
                                    const bgClass =
                                        level === "High"
                                            ? "bg-red-200 text-red-600"
                                            : level === "Medium"
                                                ? "bg-yellow-200 text-yellow-600"
                                                : "bg-green-200 text-green-600";

                                    const barBgClass =
                                        level === "High" ? "bg-red-100" : level === "Medium" ? "bg-yellow-100" : "bg-green-100";

                                    const fillClass =
                                        level === "High" ? "bg-red-500" : level === "Medium" ? "bg-yellow-500" : "bg-green-500";

                                    return (
                                        <div key={level} className="relative pt-1">
                                            <div className="flex mb-2 items-center justify-between">
                                                <div>
                                                    <span
                                                        className={`text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full ${bgClass}`}
                                                    >
                                                        {level} Risk ({count})
                                                    </span>
                                                </div>
                                                <div className="text-right">
                                                    <span className={`text-xs font-semibold inline-block ${bgClass.split(" ")[1]}`}>
                                                        {percentage}%
                                                    </span>
                                                </div>
                                            </div>
                                            <div className={`overflow-hidden h-2 mb-4 text-xs flex rounded ${barBgClass}`}>
                                                <div
                                                    style={{ width: `${percentage}%` }}
                                                    className={`shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center ${fillClass}`}
                                                ></div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Quick Actions */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <h3 className="text-lg font-medium text-gray-900 mb-4">
                            Quick Actions
                        </h3>
                        <div className="space-y-3">
                            {/* MP & Associate: New Case */}
                            {(userRole === "managing_partner" ||
                                userRole === "associate") && (
                                    <Link
                                        href="/cases/new"
                                        className="w-full flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary-light focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                                    >
                                        + New Case
                                    </Link>
                                )}

                            {/* Paralegal: Upload Doc */}
                            {userRole === "paralegal" && (
                                <button className="w-full flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary-light focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                                    Upload Document
                                </button>
                            )}

                            {/* Admin: Manage Invoice */}
                            {userRole === "admin" && (
                                <Link
                                    href="/billing/new"
                                    className="w-full flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary-light focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                                >
                                    + New Invoice
                                </Link>
                            )}

                            {/* Admin: Go to Settings */}
                            {userRole === "admin" && (
                                <Link
                                    href="/settings"
                                    className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                                >
                                    System Settings
                                </Link>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
