"use client";

import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Briefcase, ShieldCheck, User, Loader2, Gavel, ArrowLeft, ArrowRight } from "lucide-react";
import clsx from "clsx";
import Link from "next/link";
import { ALOSLogo } from "@/components/brand/ALOSLogo";

const DEMO_ACCOUNTS = [
    {
        role: "Managing Partner",
        sublabel: "Governance Layer",
        description: "Full oversight, risk control, escalations.",
        name: "John Adeyemi",
        email: "john@lawfirm.com",
        icon: Gavel,
        color: "bg-purple-600 text-white",
        bgHover: "hover:bg-purple-50 hover:border-purple-200",
    },
    {
        role: "Associate",
        sublabel: "Execution Layer",
        description: "Assigned cases, court work, AI drafting.",
        name: "Sarah Okonkwo",
        email: "sarah@lawfirm.com",
        icon: Briefcase,
        color: "bg-blue-500 text-white",
        bgHover: "hover:bg-blue-50 hover:border-blue-200",
    },
    {
        role: "Paralegal",
        sublabel: "Support Layer",
        description: "Documents, tasks, filing support.",
        name: "David Musa",
        email: "david@lawfirm.com",
        icon: User,
        color: "bg-green-500 text-white",
        bgHover: "hover:bg-green-50 hover:border-green-200",
    },
    {
        role: "Admin",
        sublabel: "Operations Layer",
        description: "Billing, scheduling, reporting.",
        name: "Grace Eze",
        email: "grace@lawfirm.com",
        icon: ShieldCheck,
        color: "bg-orange-500 text-white",
        bgHover: "hover:bg-orange-50 hover:border-orange-200",
    },
];

export default function DemoPage() {
    const router = useRouter();
    const [loading, setLoading] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleDemoLogin = async (email: string) => {
        setLoading(email);
        setError(null);
        const supabase = createClient();

        const { error } = await supabase.auth.signInWithPassword({
            email,
            password: "demo123",
        });

        if (error) {
            console.error("Demo Login Error:", error);
            setError(`${error.message} (Please ensure demo accounts are created in Supabase Auth with password 'demo123')`);
            setLoading(null);
        } else {
            router.push("/dashboard");
            router.refresh();
        }
    };

    return (
        <div className="min-h-screen bg-surface-muted flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-2xl">
                {/* Logo & Intro */}
                <div className="text-center mb-10">
                    <div className="flex justify-center mb-6">
                        <ALOSLogo size="lg" variant="full" />
                    </div>
                    <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">
                        Experience Autonomous Legal Ops
                    </h2>
                    <p className="mt-2 text-lg text-gray-600">
                        Select a persona below to explore the platform relative to their role.
                    </p>
                </div>

                {/* Demo Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 px-4 sm:px-0">
                    {DEMO_ACCOUNTS.map((account) => (
                        <button
                            key={account.email}
                            onClick={() => handleDemoLogin(account.email)}
                            disabled={!!loading}
                            className={clsx(
                                "relative flex flex-col p-6 rounded-xl border-2 text-left transition-all duration-200 group focus:outline-none focus:ring-4 focus:ring-primary/20",
                                loading === account.email
                                    ? "bg-gray-50 border-gray-200 opacity-70 cursor-wait"
                                    : `bg-white border-gray-100 shadow-sm ${account.bgHover} hover:shadow-md`
                            )}
                        >
                            <div className="flex items-center justify-between mb-4">
                                <div
                                    className={clsx(
                                        "h-12 w-12 rounded-lg flex items-center justify-center shadow-sm",
                                        account.color
                                    )}
                                >
                                    <account.icon className="h-6 w-6" />
                                </div>
                                {loading === account.email && (
                                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                                )}
                            </div>

                            <h3 className="text-lg font-bold text-gray-900 group-hover:text-primary transition-colors">
                                {account.role}
                            </h3>
                            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                                {account.sublabel}
                            </p>
                            <p className="text-sm text-gray-600 leading-relaxed">
                                {account.description}
                            </p>

                            <div className="mt-auto pt-4 flex items-center text-sm font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                                Enter Demo <ArrowRight className="ml-1 h-4 w-4" />
                            </div>
                        </button>
                    ))}
                </div>

                {/* Error Message */}
                {error && (
                    <div className="mt-6 mx-4 sm:mx-0 bg-red-50 border-l-4 border-red-400 p-4 rounded-md">
                        <div className="flex">
                            <div className="flex-shrink-0">
                                <Loader2 className="h-5 w-5 text-red-400" />
                            </div>
                            <div className="ml-3">
                                <p className="text-sm text-red-700">{error}</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Footer Actions */}
                <div className="mt-12 text-center space-y-4">
                    <div className="flex items-center justify-center space-x-6 text-sm">
                        <Link
                            href="/login"
                            className="font-medium text-gray-600 hover:text-gray-900 transition-colors flex items-center"
                        >
                            <ArrowLeft className="mr-1 h-4 w-4" />
                            Back to Sign In
                        </Link>
                        <span className="text-gray-300">|</span>
                        <Link
                            href="/signup"
                            className="font-bold text-primary hover:text-primary-dark transition-colors"
                        >
                            Create Free Account
                        </Link>
                    </div>
                    <p className="text-xs text-gray-400 max-w-md mx-auto">
                        Demo environment resets daily. Data entered here is effectively public.
                        Do not enter real case data.
                    </p>
                </div>
            </div>
        </div>
    );
}
