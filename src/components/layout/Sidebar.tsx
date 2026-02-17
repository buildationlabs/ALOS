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
                <div className="flex flex-col h-full">
                    {/* Logo Area */}
                    <div className="h-20 flex items-center px-5 border-b border-primary-light">
                        <ALOSLogo size="sm" variant="full" darkBg />
                    </div>

                    {/* User Identity */}
                    <div className="px-5 py-4 border-b border-primary-light">
                        <div className="flex items-center space-x-3">
                            <div className="h-9 w-9 rounded-full bg-accent/20 flex items-center justify-center text-accent font-bold text-sm">
                                {user.name.charAt(0)}
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-medium text-white truncate">
                                    {user.name}
                                </p>
                                <p className="text-[10px] text-gray-400 truncate uppercase tracking-wider">
                                    {roleLabels[user.role]}
                                </p>
                                <p className="text-[9px] text-gray-500 truncate uppercase tracking-wider">
                                    {roleSublabels[user.role]}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Navigation Links */}
                    <nav className="flex-1 px-4 py-5 space-y-1 overflow-y-auto">
                        <p className="px-3 mb-2 text-[10px] font-semibold tracking-widest text-gray-500 uppercase">
                            Navigation
                        </p>
                        {filteredNav.map((item) => {
                            const isActive = pathname.startsWith(item.href);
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
                    <div className="border-t border-primary-light p-4">
                        <button
                            onClick={handleSignOut}
                            className="flex items-center w-full px-3 py-2 text-sm font-medium text-gray-300 rounded-md hover:bg-primary-light hover:text-white cursor-pointer transition-colors group"
                        >
                            <LogOut className="mr-3 h-5 w-5 text-gray-400 group-hover:text-white" />
                            Sign Out
                        </button>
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
