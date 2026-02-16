"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
} from "lucide-react";
import { useState } from "react";

const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: PieChart },
    { name: "Cases", href: "/cases", icon: Briefcase },
    { name: "Calendar", href: "/calendar", icon: Calendar },
    { name: "Documents", href: "/documents", icon: FileText },
    { name: "Risk Monitor", href: "/risk", icon: AlertTriangle },
    { name: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar() {
    const pathname = usePathname();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    return (
        <>
            {/* Mobile menu button */}
            <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-primary p-4 flex items-center justify-between text-white">
                <span className="font-bold text-lg tracking-wide">ALOS</span>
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
                    <div className="h-16 flex items-center px-6 border-b border-primary-light">
                        <div className="font-bold text-xl tracking-wider">ALOS</div>
                        <span className="ml-2 text-xs bg-accent text-primary px-1.5 py-0.5 rounded font-mono font-bold">
                            v1.0
                        </span>
                    </div>

                    {/* Navigation Links */}
                    <nav className="flex-1 px-4 py-6 space-y-1">
                        {navigation.map((item) => {
                            const isActive = pathname.startsWith(item.href);
                            return (
                                <Link
                                    key={item.name}
                                    href={item.href}
                                    className={clsx(
                                        "flex items-center px-4 py-3 text-sm font-medium rounded-md transition-colors",
                                        isActive
                                            ? "bg-primary-light text-white"
                                            : "text-gray-300 hover:bg-primary-light hover:text-white"
                                    )}
                                >
                                    <item.icon
                                        className={clsx(
                                            "mr-3 flex-shrink-0 h-5 w-5",
                                            isActive ? "text-accent" : "text-gray-400 group-hover:text-gray-300"
                                        )}
                                        aria-hidden="true"
                                    />
                                    {item.name}
                                </Link>
                            );
                        })}
                    </nav>

                    {/* User Profile / Logout */}
                    <div className="border-t border-primary-light p-4">
                        <div className="flex items-center w-full px-4 py-2 text-sm font-medium text-gray-300 rounded-md hover:bg-primary-light hover:text-white cursor-pointer transition-colors group">
                            <LogOut className="mr-3 h-5 w-5 text-gray-400 group-hover:text-white" />
                            Sign Out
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
