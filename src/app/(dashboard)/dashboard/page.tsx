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
import Link from "next/link";
import { subDays, format } from "date-fns";
import {
    AlertTriangle,
    Briefcase,
    FileText,
    Clock,
    ShieldAlert,
    Users,
    ClipboardList,
    Plus,
    Building2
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
    const firmId = profile.firm_id;

    // Fetch cases - Isolated by firm via RLS
    const { data: cases } = await supabase
        .from("cases")
        .select("*")
        .order("risk_score", { ascending: false });

    const activeCases = cases || [];
    const displayedCases = activeCases.slice(0, 15);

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
    let systemUserCount = 0;
    let pendingInvoices = 0;
    let pendingDiscovery = 0;
    let pendingDocuments = 0;
    let monthlyRevenue = 0;
    let recentActivities: any[] = [];

    // 1. Fetch Shared Metrics
    const { count: recCount } = await supabase
        .from("recommendations")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending");
    pendingRecommendations = recCount || 0;

    const { count: docCount } = await supabase
        .from("documents")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending");
    pendingDocuments = docCount || 0;

    // 2. Fetch Billing (Sum of paid invoices this month)
    const thirtyDaysAgo = subDays(new Date(), 30).toISOString();
    const { data: revenueData } = await supabase
        .from("invoices")
        .select("amount")
        .eq("status", "paid")
        .gt("paid_at", thirtyDaysAgo);

    monthlyRevenue = revenueData?.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0) || 0;

    // 3. Fetch Role-Specific Data
    if (userRole === "managing_partner") {
        const { count: escCount } = await supabase
            .from("escalations")
            .select("*", { count: "exact", head: true })
            .eq("status", "open");
        escalationCount = escCount || 0;
    }

    if (userRole === "admin") {
        const { count: invCount } = await supabase
            .from("invoices")
            .select("*", { count: "exact", head: true })
            .eq("status", "pending");
        pendingInvoices = invCount || 0;
    }

    const { count: discCount } = await supabase
        .from("discovery_tracker")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending");
    pendingDiscovery = discCount || 0;

    const { count: pendingNotifCount } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("confirmed_by_human", false);
    const notificationsToApprove = pendingNotifCount || 0;

    if (userRole === "admin" || userRole === "managing_partner") {
        const { count } = await supabase
            .from("profiles")
            .select("*", { count: "exact", head: true });
        systemUserCount = count || 0;

        const { data: activities } = await supabase
            .from("activities")
            .select(`
                *,
                user:profiles(name),
                case:cases(client_name)
            `)
            .order("created_at", { ascending: false })
            .limit(5);

        recentActivities = activities?.map(a => ({
            ...a,
            user_name: (a.user as any)?.name,
            case_name: (a.case as any)?.client_name
        })) || [];
    }

    // Intelligence Alert Logic
    const alerts: IntelligenceAlert[] = [];
    const internalMemos: any[] = [];

    const fourteenDaysAgo = subDays(new Date(), 14).toISOString();
    const stalledCases = activeCases.filter(c =>
        (c.last_activity_at || c.created_at) < fourteenDaysAgo
    );
    if (stalledCases.length > 0) {
        alerts.push({
            id: 'alert-stalled',
            type: 'stall',
            severity: stalledCases.length > 3 ? 'high' : 'medium',
            title: `${stalledCases.length} Stalled Cases`,
            description: `Movement detected below threshold for ${stalledCases[0].client_name}.`,
            href: `/automation`
        });
    }

    // New: Automation Pending Approval Alert
    if (notificationsToApprove > 0) {
        alerts.push({
            id: 'alert-automation',
            type: 'anomaly',
            severity: 'medium',
            title: 'Automation Pending Approval',
            description: `${notificationsToApprove} communications require partner verification.`,
            href: '/automation'
        });
    }

    const isNewFirm = activeCases.length === 0;

    let briefingText = "";
    if (userRole !== "admin" && !isNewFirm) {
        try {
            briefingText = await generateBriefing(userName, pendingDocuments, highRiskCases, escalationCount);
        } catch (e) {
            console.error("Briefing failed:", e);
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
            <AskAlosBar />

            {/* Top Bar Quick Actions for Premium UX */}
            {!isNewFirm && (userRole === "managing_partner" || userRole === "associate") && (
                <div className="flex justify-end">
                    <Link href="/cases/new" className="inline-flex items-center px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-light shadow-sm hover:shadow-md transition-all">
                        <Plus className="h-5 w-5 mr-2" /> New Case
                    </Link>
                </div>
            )}

            {/* Onboarding / "Fresh" State for New Firms */}
            {isNewFirm && (
                <div className="bg-primary/5 border border-primary/10 rounded-xl p-8 text-center space-y-4">
                    <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Building2 className="h-8 w-8 text-primary" />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-900">Welcome to ALOS, {firmName || "Partner"}</h1>
                    <p className="text-gray-600 max-w-lg mx-auto">
                        Your autonomous legal operating system is ready. Start by opening your first case or adding staff to your firm.
                    </p>
                    <div className="flex justify-center space-x-4">
                        <Link href="/cases/new" className="inline-flex items-center px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-light transition-colors">
                            <Plus className="h-4 w-4 mr-2" /> Open First Case
                        </Link>
                        {(userRole === 'admin' || userRole === 'managing_partner') && (
                            <Link href="/settings/team" className="inline-flex items-center px-6 py-3 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-colors">
                                <Users className="h-4 w-4 mr-2" /> Invite Staff
                            </Link>
                        )}
                    </div>
                </div>
            )}

            {!isNewFirm && userRole !== "admin" && (
                <AIBriefingCard
                    userName={userName}
                    documentPending={pendingDocuments}
                    riskCount={highRiskCases}
                    escalationCount={escalationCount}
                    briefingText={briefingText as string || "Analyzing firm data..."}
                />
            )}

            {/* Metrics Grid */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <MetricCard
                    title={userRole === "admin" ? "System Users" : (userRole === "managing_partner" ? "Total Firm Cases" : "My Active Cases")}
                    value={userRole === "admin" ? systemUserCount : totalCases}
                    icon={userRole === "admin" ? Users : Briefcase}
                    href={userRole === "admin" ? "/settings" : "/cases"}
                />

                <MetricCard
                    title={userRole === "admin" ? "Pending Invoices" : (userRole === "managing_partner" ? "High Risk Cases" : "Pending Actions")}
                    value={userRole === "admin" ? pendingInvoices : (userRole === "managing_partner" ? highRiskCases : pendingRecommendations)}
                    icon={userRole === "admin" ? FileText : AlertTriangle}
                    urgent={(userRole === "admin" ? pendingInvoices : highRiskCases) > 0}
                    href={userRole === "admin" ? "/billing" : (userRole === "managing_partner" ? "/cases/filtered?type=high_risk" : "/cases/filtered?type=pending_tasks")}
                />

                <MetricCard
                    title={userRole === "admin" ? "Monthly Revenue" : "Open Escalations"}
                    value={userRole === "admin" ? `$${(monthlyRevenue / 1000).toFixed(1)}k` : escalationCount}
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
                        {userRole !== 'admin' && alerts.length > 0 && (
                            <CortexIntelligenceCard alerts={alerts} />
                        )}

                        {(userRole === "managing_partner" || userRole === "admin") && recentActivities.length > 0 && (
                            <RecentActivityCard activities={recentActivities} />
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
