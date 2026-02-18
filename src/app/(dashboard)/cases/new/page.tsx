"use client";

import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { ArrowLeft, Save, Loader2, Users } from "lucide-react";
import Link from "next/link";
import clsx from "clsx";
import { useUser } from "@/components/providers/UserProvider";

export default function NewCasePage() {
    const router = useRouter();
    const user = useUser();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [associates, setAssociates] = useState<{ id: string, name: string }[]>([]);
    const [paralegals, setParalegals] = useState<{ id: string, name: string }[]>([]);

    const canAssign = user.role === 'managing_partner' || user.role === 'admin';

    useEffect(() => {
        if (canAssign) {
            const fetchStaff = async () => {
                const supabase = createClient();
                const { data } = await supabase
                    .from('users')
                    .select('id, name, role')
                    .in('role', ['associate', 'paralegal', 'managing_partner']);

                if (data) {
                    setAssociates(data.filter(u => u.role === 'associate' || u.role === 'managing_partner'));
                    setParalegals(data.filter(u => u.role === 'paralegal'));
                }
            };
            fetchStaff();
        }
    }, [canAssign]);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const formData = new FormData(e.currentTarget);
        const client_name = formData.get("client_name") as string;
        const case_type = formData.get("case_type") as string;
        const jurisdiction = formData.get("jurisdiction") as string;
        const assigned_associate_id = formData.get("assigned_associate_id") as string || user.id;
        const assigned_paralegal_id = formData.get("assigned_paralegal_id") as string || null;

        const supabase = createClient();

        // Insert case
        const { data: caseData, error: insertError } = await supabase
            .from("cases")
            .insert({
                client_name,
                case_type: case_type as any,
                jurisdiction,
                primary_lawyer_id: assigned_associate_id,
                assigned_associate_id: assigned_associate_id,
                assigned_paralegal_id: assigned_paralegal_id,
                firm_name: user?.firm_name, // Tag with firm for multi-tenancy
                status: "active",
                risk_score: 50,
                next_hearing_date: null
            })
            .select()
            .single();

        if (insertError) {
            console.error("Error creating case:", insertError);
            setError(insertError.message);
            setLoading(false);
            return;
        }

        // Log initial activity
        await supabase.from("activities").insert({
            case_id: caseData.id,
            user_id: user.id,
            activity_type: "other",
            description: `Case opened by ${user.name}. Assigned to ${associates.find(a => a.id === assigned_associate_id)?.name || 'self'}.`
        });

        router.push(`/cases/${caseData.id}`);
        router.refresh();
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
                    <p className="text-sm text-gray-500">Enter the initial case details and assign staff.</p>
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

                    {/* Assignment Section (Visible to MPs and Admins) */}
                    {canAssign && (
                        <div className="pt-6 border-t border-gray-200">
                            <div className="flex items-center space-x-2 mb-4">
                                <Users className="h-4 w-4 text-gray-400" />
                                <h3 className="text-sm font-medium text-gray-900 uppercase tracking-wider">Staff Assignment</h3>
                            </div>
                            <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="assigned_associate_id" className="block text-sm font-medium text-gray-700">
                                        Lead Associate
                                    </label>
                                    <select
                                        id="assigned_associate_id"
                                        name="assigned_associate_id"
                                        defaultValue={user.id}
                                        className="mt-1 shadow-sm focus:ring-primary focus:border-primary block w-full sm:text-sm border-gray-300 rounded-md p-2 border"
                                    >
                                        {associates.map(a => (
                                            <option key={a.id} value={a.id}>{a.name} ({a.id === user.id ? 'You' : 'Associate'})</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="assigned_paralegal_id" className="block text-sm font-medium text-gray-700">
                                        Assigned Paralegal
                                    </label>
                                    <select
                                        id="assigned_paralegal_id"
                                        name="assigned_paralegal_id"
                                        className="mt-1 shadow-sm focus:ring-primary focus:border-primary block w-full sm:text-sm border-gray-300 rounded-md p-2 border"
                                    >
                                        <option value="">No paralegal assigned</option>
                                        {paralegals.map(p => (
                                            <option key={p.id} value={p.id}>{p.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}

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
