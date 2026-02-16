"use client";

import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import Link from "next/link";
import clsx from "clsx";

export default function NewCasePage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const formData = new FormData(e.currentTarget);
        const client_name = formData.get("client_name") as string;
        const case_type = formData.get("case_type") as string;
        const jurisdiction = formData.get("jurisdiction") as string;

        const supabase = createClient();

        // Get current user to assign as primary lawyer
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            setError("You must be logged in to create a case.");
            setLoading(false);
            return;
        }

        const { data, error: insertError } = await supabase
            .from("cases")
            .insert({
                client_name,
                case_type: case_type as any, // enum cast
                jurisdiction,
                primary_lawyer_id: user.id,
                status: "active",
                risk_score: 50, // Default starting risk
                next_hearing_date: null
            })
            .select() // Select to return the inserted row
            .single();

        if (insertError) {
            console.error("Error creating case:", insertError);
            setError(insertError.message);
            setLoading(false);
        } else {
            router.push(`/cases/${data.id}`);
            router.refresh(); // Refresh server components
        }
    };

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center space-x-4 mb-6">
                <Link href="/dashboard" className="text-gray-500 hover:text-gray-700">
                    <ArrowLeft className="h-5 w-5" />
                </Link>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Open New Case</h1>
                    <p className="text-sm text-gray-500">Enter the initial case details to begin tracking.</p>
                </div>
            </div>

            {/* Form */}
            <div className="bg-white shadow sm:rounded-lg border border-gray-200">
                <form onSubmit={handleSubmit} className="p-6 space-y-6">

                    {error && (
                        <div className="bg-red-50 border-l-4 border-red-400 p-4">
                            <div className="flex">
                                <div className="ml-3">
                                    <p className="text-sm text-red-700">{error}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
                        {/* Client Name */}
                        <div className="sm:col-span-4">
                            <label htmlFor="client_name" className="block text-sm font-medium text-gray-700">
                                Client Name / Case Title
                            </label>
                            <div className="mt-1">
                                <input
                                    type="text"
                                    name="client_name"
                                    id="client_name"
                                    required
                                    className="shadow-sm focus:ring-primary focus:border-primary block w-full sm:text-sm border-gray-300 rounded-md p-2 border"
                                    placeholder="e.g. State v. Smith or Acme Corp Merger"
                                />
                            </div>
                        </div>

                        {/* Jurisdiction */}
                        <div className="sm:col-span-2">
                            <label htmlFor="jurisdiction" className="block text-sm font-medium text-gray-700">
                                Jurisdiction
                            </label>
                            <div className="mt-1">
                                <input
                                    type="text"
                                    name="jurisdiction"
                                    id="jurisdiction"
                                    required
                                    className="shadow-sm focus:ring-primary focus:border-primary block w-full sm:text-sm border-gray-300 rounded-md p-2 border"
                                    placeholder="e.g. NY State Court"
                                />
                            </div>
                        </div>

                        {/* Case Type */}
                        <div className="sm:col-span-3">
                            <label htmlFor="case_type" className="block text-sm font-medium text-gray-700">
                                Case Type
                            </label>
                            <div className="mt-1">
                                <select
                                    id="case_type"
                                    name="case_type"
                                    className="shadow-sm focus:ring-primary focus:border-primary block w-full sm:text-sm border-gray-300 rounded-md p-2 border"
                                >
                                    <option value="criminal">Criminal Defense</option>
                                    <option value="civil">Civil Litigation</option>
                                    <option value="corporate">Corporate</option>
                                    <option value="immigration">Immigration</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="pt-5 border-t border-gray-200">
                        <div className="flex justify-end">
                            <Link
                                href="/dashboard"
                                className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                            >
                                Cancel
                            </Link>
                            <button
                                type="submit"
                                disabled={loading}
                                className={clsx(
                                    "ml-3 inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-primary hover:bg-primary-light focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary",
                                    loading && "opacity-75 cursor-not-allowed"
                                )}
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="animate-spin -ml-1 mr-2 h-4 w-4" />
                                        Creating...
                                    </>
                                ) : (
                                    <>
                                        <Save className="-ml-1 mr-2 h-4 w-4" />
                                        Create Case
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}
