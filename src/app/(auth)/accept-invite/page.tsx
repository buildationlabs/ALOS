"use client";

import { createClient } from "@/utils/supabase/client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2, CheckCircle, XCircle } from "lucide-react";
import { ALOSLogo } from "@/components/brand/ALOSLogo";

export default function AcceptInvitePage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const token = searchParams.get('token');

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [inviteData, setInviteData] = useState<any>(null);

    const [formData, setFormData] = useState({
        fullName: "",
        password: "",
        confirmPassword: ""
    });

    useEffect(() => {
        if (!token) {
            setError("No invitation token found.");
            setLoading(false);
            return;
        }

        async function verifyInvite() {
            const supabase = createClient();
            const { data, error } = await supabase
                .from('invitations')
                .select('*, firms(name)')
                .eq('token', token)
                .eq('is_accepted', false)
                .single();

            if (error || !data) {
                setError("Invalid or expired invitation.");
            } else {
                setInviteData(data);
            }
            setLoading(false);
        }

        verifyInvite();
    }, [token]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (formData.password !== formData.confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setLoading(true);
        const supabase = createClient();

        // 1. Sign up the user
        const { data: authData, error: signUpError } = await supabase.auth.signUp({
            email: inviteData.email,
            password: formData.password,
            options: {
                data: {
                    full_name: formData.fullName,
                    role: inviteData.role,
                    firm_id: inviteData.firm_id
                }
            }
        });

        if (signUpError) {
            setError(signUpError.message);
            setLoading(false);
            return;
        }

        // 2. Create Profile
        const { error: profileError } = await supabase
            .from('profiles')
            .insert({
                id: authData.user?.id,
                firm_id: inviteData.firm_id,
                full_name: formData.fullName,
                role: inviteData.role
            });

        if (profileError) {
            setError(`Profile error: ${profileError.message}`);
            setLoading(false);
            return;
        }

        // 3. Mark Invite as Accepted
        await supabase
            .from('invitations')
            .update({ is_accepted: true })
            .eq('id', inviteData.id);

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

    if (error) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-surface-muted p-4">
                <XCircle className="h-12 w-12 text-red-500 mb-4" />
                <h1 className="text-xl font-bold">{error}</h1>
                <button onClick={() => router.push('/login')} className="mt-4 text-primary hover:underline">Back to Login</button>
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
                    Join {inviteData.firms.name}
                </h2>
                <p className="mt-2 text-center text-sm text-gray-600">
                    You've been invited as a <strong>{inviteData.role}</strong>
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
                    <form className="space-y-6" onSubmit={handleSubmit}>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Full Name</label>
                            <input
                                type="text"
                                required
                                value={formData.fullName}
                                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                                className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700">Password</label>
                            <input
                                type="password"
                                required
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700">Confirm Password</label>
                            <input
                                type="password"
                                required
                                value={formData.confirmPassword}
                                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                            />
                        </div>

                        <button
                            type="submit"
                            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary-light focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                        >
                            Accept Invitation
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
