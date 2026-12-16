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
    ChevronRight,
    PanelLeftClose,
    PanelLeftOpen,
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
    section: "primary" | "more";
};

const navigation: NavItem[] = [
    {
        name: "Dashboard",
        href: "/dashboard",
        icon: PieChart,
        roles: ["managing_partner", "associate", "paralegal", "admin"],
        section: "primary",
    },
    {
        name: "Cases",
        href: "/cases",
        icon: Briefcase,
        roles: ["managing_partner", "associate", "paralegal"],
        section: "primary",
    },
    {
        name: "Calendar",
        href: "/calendar",
        icon: Calendar,
        roles: ["managing_partner", "associate"],
        section: "primary",
    },
    {
        name: "Documents",
        href: "/documents",
        icon: FileText,
        roles: ["managing_partner", "associate", "paralegal"],
        section: "primary",
    },
    {
        name: "Discovery",
        href: "/discovery",
        icon: ClipboardList,
        roles: ["managing_partner", "associate", "paralegal"],
        section: "primary",
    },
    {
        name: "Risk Monitor",
        href: "/risk",
        icon: AlertTriangle,
        roles: ["managing_partner"],
        section: "primary",
    },
    {
        name: "Escalations",
        href: "/escalations",
        icon: ShieldAlert,
        roles: ["managing_partner"],
        section: "primary",
    },
    {
        name: "Tasks",
        href: "/tasks",
        icon: ClipboardList,
        roles: ["paralegal"],
        section: "primary",
    },
    {
        name: "Billing",
        href: "/billing",
        icon: Receipt,
        roles: ["managing_partner", "admin"],
        section: "primary",
    },
    {
        name: "Automation",
        href: "/automation",
        icon: Activity,
        roles: ["managing_partner", "admin"],
        section: "more",
    },
    {
        name: "Staff Management",
        href: "/settings/team",
        icon: ShieldAlert,
        roles: ["managing_partner", "admin"],
        section: "more",
    },
    {
        name: "Settings",
        href: "/settings",
        icon: Settings,
        roles: ["managing_partner", "admin"],
        section: "more",
    },
];

const roleLabels: Record<string, string> = {
    managing_partner: "Managing Partner",
    associate: "Associate",
    paralegal: "Paralegal",
    admin: "Admin",
};

export function Sidebar() {
    const pathname = usePathname();
    const router = useRouter();
    const user = useUser();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isCasesOpen, setIsCasesOpen] = useState(false);
    const [isAutomationOpen, setIsAutomationOpen] = useState(false);
    const [showMore, setShowMore] = useState(
        pathname.startsWith("/automation") || pathname.startsWith("/settings")
    );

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

    const primaryNav = navigation.filter(
        (item) => item.section === "primary" && item.roles.includes(user.role)
    );
    const moreNav = navigation.filter(
        (item) => item.section === "more" && item.roles.includes(user.role)
    );

    const handleSignOut = async () => {
        const supabase = createClient();
        await supabase.auth.signOut();
        router.push("/login");
        router.refresh();
    };

    const renderNavItem = (item: NavItem) => {
        const isActive = pathname.startsWith(item.href);

        if (item.name === "Cases") {
            return (
                <div key={item.name} className="space-y-0.5">
                    <button
                        onClick={() => {
                            if (isCollapsed) {
                                setIsCollapsed(false);
                                setIsCasesOpen(true);
                            } else {
                                setIsCasesOpen(!isCasesOpen);
                            }
                        }}
                        title={isCollapsed ? item.name : undefined}
                        className={clsx(
                            "flex items-center w-full px-3 py-2 text-[13px] font-medium rounded-md transition-colors",
                            isCollapsed ? "lg:justify-center" : "justify-between",
                            isActive
                                ? "bg-primary-light text-white"
                                : "text-gray-300 hover:bg-primary-light hover:text-white"
                        )}
                    >
                        <div className="flex items-center">
                            <item.icon
                                className={clsx(
                                    "flex-shrink-0 h-4 w-4",
                                    !isCollapsed && "mr-2.5",
                                    isActive ? "text-accent" : "text-gray-400"
                                )}
                            />
                            {!isCollapsed && <span>{item.name}</span>}
                        </div>
                        {!isCollapsed && (
                            <ChevronDown className={clsx("h-3.5 w-3.5 transition-transform", isCasesOpen && "rotate-180")} />
                        )}
                    </button>

                    {!isCollapsed && isCasesOpen && (
                        <div className="pl-9 space-y-0.5">
                            {subFilters.map((sub) => (
                                <Link
                                    key={sub.name}
                                    href={sub.href}
                                    className="block py-1.5 text-xs text-gray-400 hover:text-accent transition-colors"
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

        if (item.name === "Automation") {
            return (
                <div key={item.name} className="space-y-0.5">
                    <button
                        onClick={() => {
                            if (isCollapsed) {
                                setIsCollapsed(false);
                                setIsAutomationOpen(true);
                            } else {
                                setIsAutomationOpen(!isAutomationOpen);
                            }
                        }}
                        title={isCollapsed ? item.name : undefined}
                        className={clsx(
                            "flex items-center w-full px-3 py-2 text-[13px] font-medium rounded-md transition-colors",
                            isCollapsed ? "lg:justify-center" : "justify-between",
                            isActive
                                ? "bg-primary-light text-white"
                                : "text-gray-300 hover:bg-primary-light hover:text-white"
                        )}
                    >
                        <div className="flex items-center">
                            <item.icon
                                className={clsx(
                                    "flex-shrink-0 h-4 w-4",
                                    !isCollapsed && "mr-2.5",
                                    isActive ? "text-accent" : "text-gray-400"
                                )}
                            />
                            {!isCollapsed && <span>{item.name}</span>}
                        </div>
                        {!isCollapsed && (
                            <ChevronDown className={clsx("h-3.5 w-3.5 transition-transform", isAutomationOpen && "rotate-180")} />
                        )}
                    </button>

                    {!isCollapsed && isAutomationOpen && (
                        <div className="pl-9 space-y-0.5">
                            {automationWorkflows.map((workflow) => (
                                <Link
                                    key={workflow.name}
                                    href={workflow.href}
                                    className="block py-1.5 text-xs text-gray-400 hover:text-accent transition-colors font-medium"
                                    onClick={() => setIsMobileMenuOpen(false)}
                                >
                                    {workflow.name}
                                </Link>
                            ))}
                            <Link
                                href="/automation"
                                className="block py-1.5 text-xs text-accent font-semibold hover:underline"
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
                <div key={item.name} className="space-y-0.5">
                    <button
                        onClick={() => {
                            if (isCollapsed) setIsCollapsed(false);
                            router.push(item.href);
                        }}
                        title={isCollapsed ? item.name : undefined}
                        className={clsx(
                            "flex items-center w-full px-3 py-2 text-[13px] font-medium rounded-md transition-colors",
                            isCollapsed ? "lg:justify-center" : "justify-between",
                            isActive
                                ? "bg-primary-light text-white"
                                : "text-gray-300 hover:bg-primary-light hover:text-white"
                        )}
                    >
                        <div className="flex items-center">
                            <item.icon
                                className={clsx(
                                    "flex-shrink-0 h-4 w-4",
                                    !isCollapsed && "mr-2.5",
                                    isActive ? "text-accent" : "text-gray-400"
                                )}
                            />
                            {!isCollapsed && <span>{item.name}</span>}
                        </div>
                        {!isCollapsed && (
                            <ChevronDown className={clsx("h-3.5 w-3.5 transition-transform", isSettingsOpen && "rotate-180")} />
                        )}
                    </button>

                    {!isCollapsed && isSettingsOpen && (
                        <div className="pl-9 space-y-0.5">
                            {settingItems.map((s) => (
                                <Link
                                    key={s.name}
                                    href={s.href}
                                    className="block py-1.5 text-xs text-gray-400 hover:text-accent transition-colors font-medium"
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
                title={isCollapsed ? item.name : undefined}
                onClick={() => setIsMobileMenuOpen(false)}
                className={clsx(
                    "flex items-center px-3 py-2 text-[13px] font-medium rounded-md transition-colors",
                    isCollapsed && "lg:justify-center",
                    isActive
                        ? "bg-primary-light text-white"
                        : "text-gray-300 hover:bg-primary-light hover:text-white"
                )}
            >
                <item.icon
                    className={clsx(
                        "flex-shrink-0 h-4 w-4",
                        !isCollapsed && "mr-2.5",
                        isActive ? "text-accent" : "text-gray-400"
                    )}
                    aria-hidden="true"
                />
                {!isCollapsed && <span>{item.name}</span>}
            </Link>
        );
    };

    return (
        <>
            {/* Mobile top bar */}
            <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-primary p-4 flex items-center justify-between text-white">
                <ALOSLogo size="sm" variant="full" darkBg />
                <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
                    <Menu className="w-6 h-6" />
                </button>
            </div>

            {/* Sidebar Container */}
            <aside
                className={clsx(
                    "fixed inset-y-0 left-0 z-40 w-64 h-screen bg-primary text-white transform transition-all duration-200 ease-in-out lg:translate-x-0 lg:sticky lg:top-0 flex flex-col flex-shrink-0",
                    isCollapsed ? "lg:w-20" : "lg:w-64",
                    isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
                )}
            >
                {/* Logo Area */}
                <div
                    className={clsx(
                        "h-16 flex items-center border-b border-primary-light flex-shrink-0",
                        isCollapsed ? "justify-center px-2" : "px-5"
                    )}
                >
                    <ALOSLogo size="sm" variant={isCollapsed ? "icon" : "full"} darkBg />
                </div>

                {/* User Identity */}
                <Link
                    href="/settings"
                    title={isCollapsed ? `${user.name} (${roleLabels[user.role]})` : undefined}
                    className={clsx(
                        "py-3 border-b border-primary-light flex items-center hover:bg-primary-light transition-colors group flex-shrink-0",
                        isCollapsed ? "justify-center px-2" : "px-4 space-x-3"
                    )}
                >
                    {user.avatar_url ? (
                        <img
                            src={user.avatar_url}
                            alt={user.name}
                            className="h-9 w-9 rounded-full object-cover border border-white/25 flex-shrink-0"
                        />
                    ) : (
                        <div className="h-9 w-9 rounded-full bg-white/10 flex items-center justify-center text-white font-bold text-sm group-hover:bg-white group-hover:text-primary transition-all flex-shrink-0">
                            {user.name.charAt(0)}
                        </div>
                    )}
                    {!isCollapsed && (
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate transition-colors">
                                {user.name}
                            </p>
                            <p className="text-[10px] text-slate-300 truncate inline-block">
                                {roleLabels[user.role]}
                            </p>
                        </div>
                    )}
                </Link>

                {/* Scrollable Navigation Links */}
                <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto scrollbar-thin">
                    {!isCollapsed && (
                        <p className="px-3 mb-1.5 text-[10px] font-semibold tracking-widest text-gray-400 uppercase">
                            Navigation
                        </p>
                    )}
                    {primaryNav.map(renderNavItem)}

                    {moreNav.length > 0 && (
                        <div className="pt-1">
                            <button
                                type="button"
                                title={isCollapsed ? (showMore ? "Show less" : "See more") : undefined}
                                onClick={() => {
                                    if (isCollapsed) {
                                        setIsCollapsed(false);
                                        setShowMore(true);
                                    } else {
                                        setShowMore(!showMore);
                                    }
                                }}
                                className={clsx(
                                    "flex items-center w-full px-3 py-2 text-[13px] font-medium text-slate-200 hover:text-white hover:bg-primary-light rounded-md transition-colors",
                                    isCollapsed ? "lg:justify-center" : "justify-between"
                                )}
                            >
                                {!isCollapsed && <span>{showMore ? "Show less" : "See more"}</span>}
                                {showMore && !isCollapsed ? (
                                    <ChevronDown className="h-3.5 w-3.5" />
                                ) : (
                                    <ChevronRight className="h-3.5 w-3.5" />
                                )}
                            </button>

                            {!isCollapsed && showMore && (
                                <div className="mt-0.5 space-y-0.5">
                                    {moreNav.map(renderNavItem)}
                                </div>
                            )}
                        </div>
                    )}
                </nav>

                {/* Footer: Sign Out + Tiny Collapse/Expand Toggle */}
                <div
                    className={clsx(
                        "border-t border-primary-light p-3 flex-shrink-0 flex items-center gap-1",
                        isCollapsed ? "flex-col" : "justify-between"
                    )}
                >
                    <button
                        onClick={handleSignOut}
                        title={isCollapsed ? "Sign Out" : undefined}
                        className={clsx(
                            "flex items-center px-3 py-2 text-[13px] font-medium text-gray-300 rounded-md hover:bg-primary-light hover:text-white cursor-pointer transition-colors group",
                            isCollapsed ? "w-full justify-center" : "flex-1"
                        )}
                    >
                        <LogOut className={clsx("h-4 w-4 text-gray-400 group-hover:text-white", !isCollapsed && "mr-2.5")} />
                        {!isCollapsed && <span>Sign Out</span>}
                    </button>

                    <button
                        type="button"
                        onClick={() => setIsCollapsed(!isCollapsed)}
                        title={isCollapsed ? "Open sidebar" : "Close sidebar"}
                        aria-label={isCollapsed ? "Open sidebar" : "Close sidebar"}
                        className="hidden lg:inline-flex items-center justify-center p-2 rounded-md text-slate-300 hover:text-white hover:bg-primary-light transition-colors cursor-pointer"
                    >
                        {isCollapsed ? (
                            <PanelLeftOpen className="h-4 w-4" />
                        ) : (
                            <PanelLeftClose className="h-4 w-4" />
                        )}
                    </button>
                </div>
            </aside>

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
