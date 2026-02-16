"use client";

import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Briefcase, Gavel, ShieldCheck, User } from "lucide-react";
import clsx from "clsx";

const DEMO_ACCOUNTS = [
    {
        role: "Associate",
        name: "Sarah Okonkwo",
        email: "sarah@lawfirm.com",
        icon: Briefcase,
        color: "bg-blue-500",
    },
    {
        role: "Managing Partner",
        name: "John Adeyemi",
        email: "john@lawfirm.com",
        icon: Gavel,
        color: "bg-purple-600",
    },
    {
        role: "Paralegal",
        name: "David Musa",
        email: "david@lawfirm.com",
        icon: User,
        color: "bg-green-500",
    },
    {
        role: "Admin",
        name: "Grace Eze",
        email: "grace@lawfirm.com",
        icon: ShieldCheck,
        color: "bg-orange-500",
    },
];

export default function LoginPage() {
    const router = useRouter();
    const [loading, setLoading] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleLogin = async (email: string) => {
        setLoading(email);
        setError(null);
        const supabase = createClient();

        const { error } = await supabase.auth.signInWithPassword({
            email,
            password: "demo123",
        });

        if (error) {
            setError(error.message);
            setLoading(null);
        } else {
            router.push("/dashboard");
            router.refresh();
        }
    };

    return (
        <div className="min-h-screen bg-surface-muted flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-md">
                <div className="flex justify-center">
                    <div className="h-12 w-12 bg-primary rounded-lg flex items-center justify-center">
                        <Gavel className="text-white h-7 w-7" />
                    </div>
                </div>
                <h2 className="mt-6 text-center text-3xl font-extrabold text-primary">
                    ALOS
                </h2>
                <p className="mt-2 text-center text-sm text-gray-600">
                    Autonomous Legal Operations System
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
                    <div className="mb-6 text-center">
                        <h3 className="text-lg font-medium text-gray-900">Select a Demo Persona</h3>
                        <p className="text-sm text-gray-500 mt-1">
                            Click a profile to simulate access
                        </p>
                    </div>

                    <div className="space-y-4">
                        {DEMO_ACCOUNTS.map((account) => (
                            <button
                                key={account.email}
                                onClick={() => handleLogin(account.email)}
                                disabled={!!loading}
                                className={clsx(
                                    "w-full flex items-center p-4 border rounded-lg transition-all hover:shadow-md hover:border-primary focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary",
                                    loading === account.email ? "opacity-75 cursor-wait bg-gray-50" : "bg-white"
                                )}
                            >
                                <div
                                    className={clsx(
                                        "flex-shrink-0 h-10 w-10 rounded-full flex items-center justify-center text-white",
                                        account.color
                                    )}
                                >
                                    <account.icon className="h-5 w-5" />
                                </div>
                                <div className="ml-4 text-left">
                                    <p className="text-sm font-medium text-gray-900">{account.name}</p>
                                    <p className="text-xs text-gray-500">{account.role}</p>
                                </div>
                                {loading === account.email && (
                                    <div className="ml-auto">
                                        <svg
                                            className="animate-spin h-5 w-5 text-primary"
                                            xmlns="http://www.w3.org/2000/svg"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                        >
                                            <circle
                                                className="opacity-25"
                                                cx="12"
                                                cy="12"
                                                r="10"
                                                stroke="currentColor"
                                                strokeWidth="4"
                                            ></circle>
                                            <path
                                                className="opacity-75"
                                                fill="currentColor"
                                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                            ></path>
                                        </svg>
                                    </div>
                                )}
                            </button>
                        ))}
                    </div>

                    {error && (
                        <div className="mt-4 bg-red-50 border-l-4 border-red-400 p-4">
                            <div className="flex">
                                <div className="ml-3">
                                    <p className="text-sm text-red-700">{error}</p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
