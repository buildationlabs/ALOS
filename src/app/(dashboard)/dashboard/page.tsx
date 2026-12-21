import { createClient } from "@/utils/supabase/server";
import { generateBriefing } from "@/lib/gemini";
import { getUserProfile } from "@/lib/getUserProfile";
import { ActiveCasesTable } from "@/components/dashboard/ActiveCasesTable";
import { AIBriefingCard } from "@/components/dashboard/AIBriefingCard";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { BillingOverview } from "@/components/dashboard/BillingOverview";
import { RecentActivityCard } from "@/components/dashboard/RecentActivityCard";
import { CortexIntelligenceCard, type IntelligenceAlert } from "@/components/dashboard/CortexIntelligenceCard";
import { AskAlosBar } from "@/components/dashboard/AskAlosBar";
import { ALOSLogo } from "@/components/brand/ALOSLogo";
import Link from "next/link";
import { subDays } from "date-fns";
import {
    AlertTriangle,
    Briefcase,
    FileText,
    Clock,
    ShieldAlert,
    Users,
    ClipboardList,
    Plus,
} from "lucide-react";
import { redirect } from "next/navigation";
import { SignInBriefingTrigger } from "@/components/dashboard/SignInBriefingTrigger";

export default async function DashboardPage() {
    const supabase = await createClient();
    const profile = await getUserProfile();

    if (!profile) {
        redirect("/login");
    }

    const userName = profile.name;
    const userRole = profile.role;
    const firmName = profile.firm_name;

    const thirtyDaysAgo = subDays(new Date(), 30).toISOString();

    // Run core dashboard queries in parallel to minimize latency
    const [
        casesResult,
        recCountResult,
        docCountResult,
        revenueResult,
        escCountResult,
        invCountResult,
        discCountResult,
        notifCountResult,
        profilesCountResult,
        activitiesResult,
    ] = await Promise.all([
        supabase.from("cases").select("*").order("risk_score", { ascending: false }),
        supabase.from("recommendations").select("*", { count: "exact", head: true }).eq("status", "pending"),
        supabase.from("documents").select("*", { count: "exact", head: true }).eq("status", "pending"),
        supabase.from("invoices").select("amount").eq("status", "paid").gt("paid_at", thirtyDaysAgo),
        userRole === "managing_partner"
            ? supabase.from("escalations").select("*", { count: "exact", head: true }).eq("status", "open")
            : Promise.resolve({ count: 0 }),
        userRole === "admin"
            ? supabase.from("invoices").select("*", { count: "exact", head: true }).eq("status", "pending")
            : Promise.resolve({ count: 0 }),
        supabase.from("discovery_tracker").select("*", { count: "exact", head: true }).eq("status", "pending"),
        supabase.from("notifications").select("*", { count: "exact", head: true }).eq("confirmed_by_human", false),
        userRole === "admin" || userRole === "managing_partner"
            ? supabase.from("profiles").select("*", { count: "exact", head: true })
            : Promise.resolve({ count: 0 }),
        userRole === "admin" || userRole === "managing_partner"
            ? supabase
                  .from("activities")
                  .select("*, user:profiles(name), case:cases(client_name)")
                  .order("created_at", { ascending: false })
                  .limit(5)
            : Promise.resolve({ data: [] }),
    ]);

    const activeCases = casesResult.data || [];
    const displayedCases = activeCases.slice(0, 15);
    const totalCases = activeCases.length;
    const highRiskCases = activeCases.filter((c) => (c.risk_score || 0) > 60).length;

    const pendingRecommendations = recCountResult.count || 0;
    const pendingDocuments = docCountResult.count || 0;
    const monthlyRevenue =
        revenueResult.data?.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0) || 0;
    const escalationCount = escCountResult.count || 0;
    const pendingInvoices = invCountResult.count || 0;
    const pendingDiscovery = discCountResult.count || 0;
    const notificationsToApprove = notifCountResult.count || 0;
    const systemUserCount = profilesCountResult.count || 0;

    const recentActivities =
        (activitiesResult.data as any[])?.map((a) => ({
            ...a,
            user_name: a.user?.name,
            case_name: a.case?.client_name,
        })) || [];

    // Intelligence Alert Logic
    const alerts: IntelligenceAlert[] = [];
    const fourteenDaysAgo = subDays(new Date(), 14).toISOString();
    const stalledCases = activeCases.filter(
        (c) => (c.last_activity_at || c.created_at) < fourteenDaysAgo
    );

    if (stalledCases.length > 0) {
        alerts.push({
            id: "alert-stalled",
            type: "stall",
            severity: stalledCases.length > 3 ? "high" : "medium",
            title: `${stalledCases.length} Stalled Cases`,
            description: `Movement detected below threshold for ${stalledCases[0].client_name}.`,
            href: "/automation",
        });
    }

    if (notificationsToApprove > 0) {
        alerts.push({
            id: "alert-automation",
            type: "anomaly",
            severity: "medium",
            title: "Automation Pending Approval",
            description: `${notificationsToApprove} communications require partner verification.`,
            href: "/automation",
        });
    }

    const isNewFirm = activeCases.length === 0;

    // Non-blocking / fast-timeout briefing so dashboard never stalls on external LLM latency
    let briefingText = "";
    if (userRole !== "admin" && !isNewFirm) {
        const fallback = `Good afternoon, ${userName}. Systems are operational. You have ${pendingDocuments} pending document(s), ${highRiskCases} high-risk case(s), and ${escalationCount} open escalation(s).`;
        try {
            briefingText = await Promise.race([
                generateBriefing(userName, pendingDocuments, highRiskCases, escalationCount),
                new Promise<string>((resolve) => setTimeout(() => resolve(fallback), 4500)),
            ]);
        } catch {
            briefingText = fallback;
        }
    }

    const dashboardTitles: Record<string, string> = {
        managing_partner: "Firm Governance Overview",
        associate: "My Case Execution",
        paralegal: "Operational Support Tasks",
        admin: "Financial & Systems Control",
    };

    return (
        <div className="space-y-6">
            <SignInBriefingTrigger firmId={profile.firm_id || ""} />

            {/* Search / Ask ALOS Bar */}
            <AskAlosBar />

            {/* Top Metrics Grid */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <MetricCard
                    title={
                        userRole === "admin"
                            ? "System Users"
                            : userRole === "managing_partner"
                              ? "Total Firm Cases"
                              : "My Active Cases"
                    }
                    value={userRole === "admin" ? systemUserCount : totalCases}
                    icon={userRole === "admin" ? Users : Briefcase}
                    href={userRole === "admin" ? "/settings" : "/cases"}
                />

                <MetricCard
                    title={
                        userRole === "admin"
                            ? "Pending Invoices"
                            : userRole === "managing_partner"
                              ? "High Risk Cases"
                              : "Pending Actions"
                    }
                    value={
                        userRole === "admin"
                            ? pendingInvoices
                            : userRole === "managing_partner"
                              ? highRiskCases
                              : pendingRecommendations
                    }
                    icon={userRole === "admin" ? FileText : AlertTriangle}
                    urgent={(userRole === "admin" ? pendingInvoices : highRiskCases) > 0}
                    href={
                        userRole === "admin"
                            ? "/billing"
                            : userRole === "managing_partner"
                              ? "/cases/filtered?type=high_risk"
                              : "/cases/filtered?type=pending_tasks"
                    }
                />

                <MetricCard
                    title={userRole === "admin" ? "Monthly Revenue" : "Open Escalations"}
                    value={
                        userRole === "admin"
                            ? `$${(monthlyRevenue / 1000).toFixed(1)}k`
                            : escalationCount
                    }
                    icon={userRole === "admin" ? Clock : ShieldAlert}
                    urgent={escalationCount > 0}
                    href={userRole === "admin" ? "/billing" : "/escalations"}
                />

                <MetricCard
                    title={userRole === "admin" ? "Invoices Pending" : "Pending Discovery"}
                    value={userRole === "admin" ? pendingInvoices : pendingDiscovery}
                    icon={userRole === "admin" ? FileText : ClipboardList}
                    urgent={(userRole === "admin" ? pendingInvoices : pendingDiscovery) > 0}
                    href={userRole === "admin" ? "/billing" : "/discovery"}
                />
            </div>

            {/* Clean Rectangular ALOS Branded Banner with Firm Name in Top-Right */}
            <div className="relative bg-white border border-gray-200 rounded-xl shadow-sm p-8 overflow-hidden">
                {/* Firm Name Badge in Top-Right Corner */}
                <div className="absolute top-5 right-6">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/15">
                        {firmName || "Your Firm"}
                    </span>
                </div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pt-4 md:pt-0">
                    <div className="space-y-3">
                        <ALOSLogo size="lg" variant="full" />
                        {isNewFirm && (
                            <p className="text-sm text-gray-600 max-w-lg">
                                Your autonomous legal operating system is ready. Open your first case or invite staff to begin.
                            </p>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 md:pt-6">
                        {(userRole === "managing_partner" || userRole === "associate") && (
                            <Link
                                href="/cases/new"
                                className="inline-flex items-center px-5 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-light shadow-sm transition-colors"
                            >
                                <Plus className="h-4 w-4 mr-2" />
                                {isNewFirm ? "Open First Case" : "New Case"}
                            </Link>
                        )}
                        {isNewFirm && (userRole === "admin" || userRole === "managing_partner") && (
                            <Link
                                href="/settings/team"
                                className="inline-flex items-center px-5 py-2.5 border border-gray-300 bg-white text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                            >
                                <Users className="h-4 w-4 mr-2" /> Invite Staff
                            </Link>
                        )}
                    </div>
                </div>
            </div>

            {!isNewFirm && userRole !== "admin" && (
                <AIBriefingCard
                    userName={userName}
                    documentPending={pendingDocuments}
                    riskCount={highRiskCases}
                    escalationCount={escalationCount}
                    briefingText={briefingText || "Analyzing firm data..."}
                />
            )}

            {/* Main Content Area */}
            {!isNewFirm && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2">
                        <div className="mb-4">
                            <h2 className="text-lg font-semibold text-gray-900">
                                {dashboardTitles[userRole] || "Dashboard"}
                            </h2>
                        </div>

                        {userRole !== "admin" ? (
                            <ActiveCasesTable cases={displayedCases} />
                        ) : (
                            <BillingOverview />
                        )}
                    </div>

                    <div className="space-y-8">
                        {userRole !== "admin" && alerts.length > 0 && (
                            <CortexIntelligenceCard alerts={alerts} />
                        )}

                        {(userRole === "managing_partner" || userRole === "admin") &&
                            recentActivities.length > 0 && (
                                <RecentActivityCard activities={recentActivities} />
                            )}
                    </div>
                </div>
            )}
        </div>
    );
}
