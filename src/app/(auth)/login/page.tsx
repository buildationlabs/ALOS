"use client";

import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Briefcase, ShieldCheck, User, Loader2, Gavel } from "lucide-react";
import clsx from "clsx";
import Link from "next/link";
import { ALOSLogo } from "@/components/brand/ALOSLogo";

const DEMO_ACCOUNTS = [
    {
        role: "Associate",
        sublabel: "Execution Layer",
        name: "Sarah Okonkwo",
        email: "sarah@lawfirm.com",
        icon: Briefcase,
        color: "bg-blue-500",
    },
    {
        role: "Managing Partner",
        sublabel: "Governance Layer",
        name: "John Adeyemi",
        email: "john@lawfirm.com",
        icon: Gavel,
        color: "bg-purple-600",
    },
    {
        role: "Paralegal",
        sublabel: "Support Layer",
        name: "David Musa",
        email: "david@lawfirm.com",
        icon: User,
        color: "bg-green-500",
    },
    {
        role: "Admin",
        sublabel: "Operations Layer",
        name: "Grace Eze",
        email: "grace@lawfirm.com",
        icon: ShieldCheck,
        color: "bg-orange-500",
    },
];

export default function LoginPage() {
    const router = useRouter();
    const [demoLoading, setDemoLoading] = useState<string | null>(null);
    const [loginLoading, setLoginLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [showDemoAccounts, setShowDemoAccounts] = useState(false);

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoginLoading(true);
        setError(null);
        const supabase = createClient();

        const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) {
            setError(error.message);
            setLoginLoading(false);
        } else {
            router.push("/dashboard");
            router.refresh();
        }
    };

    const handleDemoLogin = async (demoEmail: string) => {
        setDemoLoading(demoEmail);
        setError(null);
        const supabase = createClient();

        const { error } = await supabase.auth.signInWithPassword({
            email: demoEmail,
            password: "demo123",
        });

        if (error) {
            setError(error.message);
            setDemoLoading(null);
        } else {
            router.push("/dashboard");
            router.refresh();
        }
    };

    return (
        <div className="min-h-screen bg-surface-muted flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-md">
                {/* Logo */}
                <div className="flex justify-center">
                    <ALOSLogo size="lg" variant="full" />
                </div>
                <p className="mt-4 text-center text-sm text-gray-600">
                    Autonomous Legal Operations System
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="bg-white py-8 px-4 shadow-lg sm:rounded-xl sm:px-10">
                    {/* Email/Password Form */}
                    <form onSubmit={handleLogin} className="space-y-5">
                        <div>
                            <label htmlFor="login-email" className="block text-sm font-medium text-gray-700">
                                Email address
                            </label>
                            <input
                                id="login-email"
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                                placeholder="you@yourfirm.com"
                            />
                        </div>
                        <div>
                            <label htmlFor="login-password" className="block text-sm font-medium text-gray-700">
                                Password
                            </label>
                            <input
                                id="login-password"
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                                placeholder="Enter your password"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loginLoading}
                            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-semibold text-white bg-primary hover:bg-primary-light focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {loginLoading ? (
                                <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                                "Sign In"
                            )}
                        </button>
                    </form>

                    {/* Create Account Link */}
                    <div className="mt-5 text-center">
                        <Link
                            href="/signup"
                            className="text-sm font-medium text-primary hover:text-primary-light transition-colors"
                        >
                            Don&apos;t have an account? <span className="underline">Start your 7-day free trial</span>
                        </Link>
                    </div>

                    {/* Divider */}
                    <div className="mt-6 relative">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-gray-200" />
                        </div>
                        <div className="relative flex justify-center text-xs">
                            <button
                                type="button"
                                onClick={() => setShowDemoAccounts(!showDemoAccounts)}
                                className="bg-white px-3 text-gray-500 hover:text-primary cursor-pointer transition-colors"
                            >
                                {showDemoAccounts ? "Hide Demo Accounts" : "Quick Demo Access ↓"}
                            </button>
                        </div>
                    </div>

                    {/* Demo Accounts — collapsible */}
                    {showDemoAccounts && (
                        <div className="mt-5 space-y-3">
                            <p className="text-xs text-gray-500 text-center mb-2">
                                Click a profile to log in instantly
                            </p>
                            {DEMO_ACCOUNTS.map((account) => (
                                <button
                                    key={account.email}
                                    onClick={() => handleDemoLogin(account.email)}
                                    disabled={!!demoLoading}
                                    className={clsx(
                                        "w-full flex items-center p-3 border rounded-lg transition-all hover:shadow-md hover:border-primary focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary",
                                        demoLoading === account.email
                                            ? "opacity-75 cursor-wait bg-gray-50"
                                            : "bg-white"
                                    )}
                                >
                                    <div
                                        className={clsx(
                                            "flex-shrink-0 h-9 w-9 rounded-full flex items-center justify-center text-white",
                                            account.color
                                        )}
                                    >
                                        <account.icon className="h-4 w-4" />
                                    </div>
                                    <div className="ml-3 text-left">
                                        <p className="text-sm font-medium text-gray-900">{account.name}</p>
                                        <p className="text-xs text-gray-500">
                                            {account.role}
                                            <span className="text-gray-400 ml-1">· {account.sublabel}</span>
                                        </p>
                                    </div>
                                    {demoLoading === account.email && (
                                        <div className="ml-auto">
                                            <Loader2 className="h-4 w-4 animate-spin text-primary" />
                                        </div>
                                    )}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Error */}
                    {error && (
                        <div className="mt-4 bg-red-50 border-l-4 border-red-400 p-4 rounded">
                            <p className="text-sm text-red-700">{error}</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
