"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import clsx from "clsx";
import {
    PieChart,
    Briefcase,
    Calendar,
    FileText,
    AlertTriangle,
    Settings,
    LogOut,
    Menu,
    ShieldAlert,
    Receipt,
    ClipboardList,
    Activity,
    ChevronDown,
} from "lucide-react";
import { useState } from "react";
import { useUser } from "@/components/providers/UserProvider";
import { createClient } from "@/utils/supabase/client";
import { ALOSLogo } from "@/components/brand/ALOSLogo";

type NavItem = {
    name: string;
    href: string;
    icon: typeof PieChart;
    roles: string[];
};

/**
 * Navigation structure enforcing vertical authority:
 *
 * Managing Partner (Governance Layer):
 *   - Full system access, risk dashboard, escalations, audit trail, settings
 *
 * Associate (Execution Layer):
 *   - Assigned cases, calendar, documents, AI recommendations
 *   - NO escalation override, NO firm-wide risk analytics
 *
 * Paralegal (Operational Support Layer):
 *   - Documents, task list, case notes
 *   - NO case assignment, NO escalation access, NO decision override
 *
 * Admin (Financial & Operational Control Layer):
 *   - Billing, invoicing, scheduling, reports
 *   - NO legal strategy, NO escalation override, NO case management
 */
const navigation: NavItem[] = [
    {
        name: "Dashboard",
        href: "/dashboard",
        icon: PieChart,
        roles: ["managing_partner", "associate", "paralegal", "admin"],
    },
    {
        name: "Cases",
        href: "/cases",
        icon: Briefcase,
        roles: ["managing_partner", "associate", "paralegal"],
    },
    {
        name: "Calendar",
        href: "/calendar",
        icon: Calendar,
        roles: ["managing_partner", "associate"],
    },
    {
        name: "Documents",
        href: "/documents",
        icon: FileText,
        roles: ["managing_partner", "associate", "paralegal"],
    },
    {
        name: "Discovery",
        href: "/discovery",
        icon: ClipboardList,
        roles: ["managing_partner", "associate", "paralegal"],
    },
    {
        name: "Risk Monitor",
        href: "/risk",
        icon: AlertTriangle,
        roles: ["managing_partner"],
    },
    {
        name: "Escalations",
        href: "/escalations",
        icon: ShieldAlert,
        roles: ["managing_partner"],
    },
    {
        name: "Tasks",
        href: "/tasks",
        icon: ClipboardList,
        roles: ["paralegal"],
    },
    {
        name: "Billing",
        href: "/billing",
        icon: Receipt,
        roles: ["managing_partner", "admin"],
    },
    {
        name: "Automation",
        href: "/automation",
        icon: Activity,
        roles: ["managing_partner", "admin"],
    },
    {
        name: "Staff Management",
        href: "/settings/team",
        icon: ShieldAlert,
        roles: ["managing_partner", "admin"],
    },
    {
        name: "Settings",
        href: "/settings",
        icon: Settings,
        roles: ["managing_partner", "admin"],
    },
];

const roleLabels: Record<string, string> = {
    managing_partner: "Managing Partner",
    associate: "Associate",
    paralegal: "Paralegal",
    admin: "Admin",
};

const roleSublabels: Record<string, string> = {
    managing_partner: "Governance Layer",
    associate: "Execution Layer",
    paralegal: "Support Layer",
    admin: "Operations Layer",
};

export function Sidebar() {
    const pathname = usePathname();
    const router = useRouter();
    const user = useUser();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isCasesOpen, setIsCasesOpen] = useState(false);
    const [isAutomationOpen, setIsAutomationOpen] = useState(false);

    const subFilters = [
        { name: "Urgent Matters", href: "/cases/filtered?type=urgent" },
        { name: "High Risk", href: "/cases/filtered?type=high_risk" },
        { name: "Low Risk", href: "/cases/filtered?type=compliance" },
        { name: "Fully Compiled", href: "/cases/filtered?type=fully_compiled" },
        { name: "Document Missing", href: "/cases/filtered?type=documents_pending" },
        { name: "Pending/Upcoming", href: "/cases/filtered?type=pending_tasks" },
    ];

    const automationWorkflows = [
        { name: "Inaction Escalation", href: "/automation/inaction-escalation" },
        { name: "Deadline Alerts", href: "/automation/deadline-alerts" },
        { name: "Risk Monitoring", href: "/automation/risk-monitoring" },
        { name: "Briefing Analytics", href: "/automation/briefing-analytics" },
        { name: "Billing Suite", href: "/automation/billing-suite" },
    ];

    const settingItems = [
        { name: "Firm Profile", href: "/settings" },
        { name: "Briefing Distribution", href: "/settings/recipients" },
    ];

    const filteredNav = navigation.filter((item) =>
        item.roles.includes(user.role)
    );

    const handleSignOut = async () => {
        const supabase = createClient();
        await supabase.auth.signOut();
        router.push("/login");
        router.refresh();
    };

    return (
        <>
            {/* Mobile menu button */}
            <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-primary p-4 flex items-center justify-between text-white">
                <ALOSLogo size="sm" variant="full" darkBg />
                <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
                    <Menu className="w-6 h-6" />
                </button>
            </div>

            {/* Sidebar Container */}
            <div
                className={clsx(
                    "fixed inset-y-0 left-0 z-40 w-64 bg-primary text-white transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:inset-0",
                    isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
                )}
            >
                <div className="flex flex-col h-full relative">
                    {/* Logo Area */}
                    <div className="h-20 flex items-center px-5 border-b border-primary-light">
                        <ALOSLogo size="sm" variant="full" darkBg />
                    </div>

                    {/* User Identity */}
                    <Link
                        href="/settings"
                        className="px-5 py-4 border-b border-primary-light flex items-center space-x-3 hover:bg-primary-light transition-colors group"
                    >
                        <div className="h-9 w-9 rounded-full bg-accent/20 flex items-center justify-center text-accent font-bold text-sm group-hover:bg-accent group-hover:text-primary transition-all">
                            {user.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate group-hover:text-accent transition-colors">
                                {user.name}
                            </p>
                            <p className="text-[10px] text-accent truncate border-b border-accent/20 pb-0.5 mb-1 inline-block">
                                {roleLabels[user.role]}
                            </p>
                            <p className="text-[9px] text-gray-400 truncate uppercase tracking-tighter block">
                                Junior Associate: ALOS Active
                            </p>
                        </div>
                    </Link>

                    {/* Navigation Links */}
                    <nav className="flex-1 px-4 py-5 space-y-1 overflow-y-auto scrollbar-thin scrollbar-thumb-primary-light scrollbar-track-transparent">
                        <p className="px-3 mb-2 text-[10px] font-semibold tracking-widest text-gray-500 uppercase">
                            Navigation
                        </p>
                        {filteredNav.map((item) => {
                            const isActive = pathname.startsWith(item.href);
                            const isCasesMenu = item.name === "Cases";
                            const isAutomationMenu = item.name === "Automation";

                            if (isCasesMenu) {
                                return (
                                    <div key={item.name} className="space-y-1">
                                        <button
                                            onClick={() => setIsCasesOpen(!isCasesOpen)}
                                            className={clsx(
                                                "flex items-center justify-between w-full px-3 py-2.5 text-sm font-medium rounded-md transition-colors",
                                                isActive
                                                    ? "bg-primary-light text-white"
                                                    : "text-gray-300 hover:bg-primary-light hover:text-white"
                                            )}
                                        >
                                            <div className="flex items-center">
                                                <item.icon
                                                    className={clsx(
                                                        "mr-3 flex-shrink-0 h-5 w-5",
                                                        isActive ? "text-accent" : "text-gray-400"
                                                    )}
                                                />
                                                {item.name}
                                            </div>
                                            <ChevronDown className={clsx("h-4 w-4 transition-transform", isCasesOpen && "rotate-180")} />
                                        </button>

                                        {isCasesOpen && (
                                            <div className="pl-10 space-y-1">
                                                {subFilters.map((sub) => (
                                                    <Link
                                                        key={sub.name}
                                                        href={sub.href}
                                                        className="block py-2 text-xs text-gray-400 hover:text-accent transition-colors"
                                                        onClick={() => setIsMobileMenuOpen(false)}
                                                    >
                                                        {sub.name}
                                                    </Link>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            }

                            if (isAutomationMenu) {
                                return (
                                    <div key={item.name} className="space-y-1">
                                        <button
                                            onClick={() => setIsAutomationOpen(!isAutomationOpen)}
                                            className={clsx(
                                                "flex items-center justify-between w-full px-3 py-2.5 text-sm font-medium rounded-md transition-colors",
                                                isActive
                                                    ? "bg-primary-light text-white"
                                                    : "text-gray-300 hover:bg-primary-light hover:text-white"
                                            )}
                                        >
                                            <div className="flex items-center">
                                                <item.icon
                                                    className={clsx(
                                                        "mr-3 flex-shrink-0 h-5 w-5",
                                                        isActive ? "text-accent" : "text-gray-400"
                                                    )}
                                                />
                                                {item.name}
                                            </div>
                                            <ChevronDown className={clsx("h-4 w-4 transition-transform", isAutomationOpen && "rotate-180")} />
                                        </button>

                                        {isAutomationOpen && (
                                            <div className="pl-10 space-y-1">
                                                {automationWorkflows.map((workflow) => (
                                                    <Link
                                                        key={workflow.name}
                                                        href={workflow.href}
                                                        className="block py-2 text-xs text-gray-400 hover:text-accent transition-colors font-medium"
                                                        onClick={() => setIsMobileMenuOpen(false)}
                                                    >
                                                        {workflow.name}
                                                    </Link>
                                                ))}
                                                <Link
                                                    href="/automation"
                                                    className="block py-2 text-xs text-accent font-semibold hover:underline"
                                                    onClick={() => setIsMobileMenuOpen(false)}
                                                >
                                                    Command Center
                                                </Link>
                                            </div>
                                        )}
                                    </div>
                                );
                            }

                            if (item.name === "Settings") {
                                const isSettingsOpen = pathname.startsWith("/settings");
                                return (
                                    <div key={item.name} className="space-y-1">
                                        <button
                                            onClick={() => router.push(item.href)}
                                            className={clsx(
                                                "flex items-center justify-between w-full px-3 py-2.5 text-sm font-medium rounded-md transition-colors",
                                                isActive
                                                    ? "bg-primary-light text-white"
                                                    : "text-gray-300 hover:bg-primary-light hover:text-white"
                                            )}
                                        >
                                            <div className="flex items-center">
                                                <item.icon
                                                    className={clsx(
                                                        "mr-3 flex-shrink-0 h-5 w-5",
                                                        isActive ? "text-accent" : "text-gray-400"
                                                    )}
                                                />
                                                {item.name}
                                            </div>
                                            <ChevronDown className={clsx("h-4 w-4 transition-transform", isSettingsOpen && "rotate-180")} />
                                        </button>

                                        {isSettingsOpen && (
                                            <div className="pl-10 space-y-1">
                                                {settingItems.map((s) => (
                                                    <Link
                                                        key={s.name}
                                                        href={s.href}
                                                        className="block py-2 text-xs text-gray-400 hover:text-accent transition-colors font-medium"
                                                        onClick={() => setIsMobileMenuOpen(false)}
                                                    >
                                                        {s.name}
                                                    </Link>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            }

                            return (
                                <Link
                                    key={item.name}
                                    href={item.href}
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    className={clsx(
                                        "flex items-center px-3 py-2.5 text-sm font-medium rounded-md transition-colors",
                                        isActive
                                            ? "bg-primary-light text-white"
                                            : "text-gray-300 hover:bg-primary-light hover:text-white"
                                    )}
                                >
                                    <item.icon
                                        className={clsx(
                                            "mr-3 flex-shrink-0 h-5 w-5",
                                            isActive
                                                ? "text-accent"
                                                : "text-gray-400"
                                        )}
                                        aria-hidden="true"
                                    />
                                    {item.name}
                                </Link>
                            );
                        })}
                    </nav>

                    {/* Sign Out */}
                    <div className="border-t border-primary-light p-4 pr-10">
                        <button
                            onClick={handleSignOut}
                            className="flex items-center w-full px-3 py-2 text-sm font-medium text-gray-300 rounded-md hover:bg-primary-light hover:text-white cursor-pointer transition-colors group"
                        >
                            <LogOut className="mr-3 h-5 w-5 text-gray-400 group-hover:text-white" />
                            Sign Out
                        </button>
                    </div>

                    {/* Scrollable Function Ruler (Desktop Only) */}
                    <div className="hidden lg:flex absolute right-0 inset-y-0 w-8 flex-col items-center justify-center py-20 border-l border-primary-light/50 bg-primary/80 backdrop-blur-sm z-10">
                        <div className="flex flex-col items-center space-y-2 overflow-y-auto w-full h-full scrollbar-none py-4">
                            {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'].map((letter) => (
                                <button
                                    key={letter}
                                    className="text-[9px] font-medium text-gray-500 hover:text-accent hover:scale-125 transition-all w-full text-center py-1 cursor-ns-resize"
                                    onClick={() => {
                                        const target = document.getElementById(letter) || document.querySelector(`[data-section="${letter}"]`);
                                        if (target) {
                                            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                        }
                                    }}
                                >
                                    {letter}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Mobile Overlay */}
            {isMobileMenuOpen && (
                <div
                    className="fixed inset-0 z-30 bg-black/50 lg:hidden"
                    onClick={() => setIsMobileMenuOpen(false)}
                />
            )}
        </>
    );
}
