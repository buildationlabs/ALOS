"use client";

import { createClient } from "@/utils/supabase/client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Loader2, XCircle } from "lucide-react";
import { ALOSLogo } from "@/components/brand/ALOSLogo";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";

interface InviteInfo {
    id: string;
    firm_id: string;
    email: string;
    role: string;
    firm_name: string;
}

function AcceptInviteContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const token = searchParams.get("token");

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [inviteData, setInviteData] = useState<InviteInfo | null>(null);

    const [formData, setFormData] = useState({
        fullName: "",
        password: "",
        confirmPassword: "",
    });

    useEffect(() => {
        if (!token) {
            setError("No invitation token found.");
            setLoading(false);
            return;
        }

        async function verifyInvite() {
            const supabase = createClient();

            // Prefer SECURITY DEFINER RPC so unauthenticated invitees can validate their token safely
            const { data: rpcData, error: rpcError } = await supabase.rpc(
                "get_invitation_by_token",
                { p_token: token }
            );

            if (!rpcError && Array.isArray(rpcData) && rpcData.length > 0) {
                const row = rpcData[0];
                setInviteData({
                    id: row.id,
                    firm_id: row.firm_id,
                    email: row.email,
                    role: row.role,
                    firm_name: row.firm_name || "Your Firm",
                });
                setLoading(false);
                return;
            }

            // Fallback direct query if user already has a session
            const { data, error: tableError } = await supabase
                .from("invitations")
                .select("id, firm_id, email, role, firms(name)")
                .eq("token", token)
                .eq("is_accepted", false)
                .single();

            if (tableError || !data) {
                setError("Invalid or expired invitation.");
            } else {
                setInviteData({
                    id: data.id,
                    firm_id: data.firm_id,
                    email: data.email,
                    role: data.role,
                    firm_name: (data.firms as unknown as { name?: string })?.name || "Your Firm",
                });
            }
            setLoading(false);
        }

        verifyInvite();
    }, [token]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!inviteData || !token) return;

        if (formData.password !== formData.confirmPassword) {
            setError("Your passwords do not match. Please re-enter them.");
            return;
        }
        if (formData.password.length < 6) {
            setError("Your password must be at least 6 characters long.");
            return;
        }

        setSubmitting(true);
        setError(null);
        const supabase = createClient();

        const { data: authData, error: signUpError } = await supabase.auth.signUp({
            email: inviteData.email,
            password: formData.password,
            options: {
                data: {
                    full_name: formData.fullName,
                    role: inviteData.role,
                    firm_id: inviteData.firm_id,
                },
            },
        });

        if (signUpError || !authData.user) {
            setError(getFriendlyErrorMessage(signUpError || "Failed to create account", "invite"));
            setSubmitting(false);
            return;
        }

        const { error: acceptError } = await supabase.rpc("accept_invitation_profile", {
            p_token: token,
            p_user_id: authData.user.id,
            p_full_name: formData.fullName,
        });

        if (acceptError) {
            setError(getFriendlyErrorMessage(acceptError, "invite"));
            setSubmitting(false);
            return;
        }

        router.push("/dashboard");
        router.refresh();
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-surface-muted">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (error && !inviteData) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-surface-muted p-4">
                <XCircle className="h-12 w-12 text-red-500 mb-4" />
                <h1 className="text-xl font-bold text-gray-900">{error}</h1>
                <button
                    onClick={() => router.push("/login")}
                    className="mt-4 text-primary font-medium hover:underline"
                >
                    Back to Login
                </button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-surface-muted flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-md">
                <div className="flex justify-center">
                    <ALOSLogo size="lg" variant="full" />
                </div>
                <h2 className="mt-6 text-center text-2xl font-extrabold text-gray-900">
                    Join {inviteData?.firm_name}
                </h2>
                <p className="mt-2 text-center text-sm text-gray-600">
                    You&apos;ve been invited as a{" "}
                    <strong className="capitalize">{inviteData?.role.replace("_", " ")}</strong> (
                    {inviteData?.email})
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
                    {error && (
                        <div className="mb-4 rounded-md bg-red-50 border border-red-200 p-3 text-sm text-red-700">
                            {error}
                        </div>
                    )}
                    <form className="space-y-6" onSubmit={handleSubmit}>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Full Name</label>
                            <input
                                type="text"
                                required
                                value={formData.fullName}
                                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                                className="mt-1 appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700">Password</label>
                            <input
                                type="password"
                                required
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                className="mt-1 appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                Confirm Password
                            </label>
                            <input
                                type="password"
                                required
                                value={formData.confirmPassword}
                                onChange={(e) =>
                                    setFormData({ ...formData, confirmPassword: e.target.value })
                                }
                                className="mt-1 appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full flex justify-center items-center gap-2 py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary-light focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50"
                        >
                            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                            <span>Accept Invitation</span>
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default function AcceptInvitePage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen flex items-center justify-center bg-surface-muted">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
            }
        >
            <AcceptInviteContent />
        </Suspense>
    );
}
