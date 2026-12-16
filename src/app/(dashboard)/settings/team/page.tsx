"use client";

import { useState } from "react";
import { useUser } from "@/components/providers/UserProvider";
import { Loader2, UserPlus, Mail, Shield, Check, X } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";

const ROLES = [
    { value: "associate", label: "Associate", description: "Execution layer — case management, court & client work" },
    { value: "paralegal", label: "Paralegal", description: "Support layer — documentation, filing & coordination" },
    { value: "admin", label: "Admin", description: "Operations layer — billing, scheduling & reports" },
    { value: "managing_partner", label: "Managing Partner", description: "Governance layer — full firm oversight" },
];

export default function TeamSettings() {
    const user = useUser();
    const [loading, setLoading] = useState(false);
    const [email, setEmail] = useState("");
    const [role, setRole] = useState("associate");
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    const handleInvite = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);

        // Generate cryptographically random invite token
        const token =
            typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
                ? `${crypto.randomUUID()}-${crypto.randomUUID()}`
                : Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

        const supabase = createClient();

        const { error } = await supabase
            .from('invitations')
            .insert({
                firm_id: user.firm_id,
                email: email,
                role: role,
                token: token,
                invited_by: user.id
            });

        if (error) {
            setMessage({ type: 'error', text: getFriendlyErrorMessage(error) });
        } else {
            setMessage({
                type: 'success',
                text: `Invite sent to ${email}. In development mode, magic link is: /accept-invite?token=${token}`
            });
            setEmail("");
        }
        setLoading(false);
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Staff Management</h1>
                <p className="text-gray-500">Invite and manage your firm's team members.</p>
            </div>

            <div className="bg-white shadow sm:rounded-lg overflow-hidden">
                <div className="px-4 py-5 sm:p-6">
                    <h3 className="text-lg font-medium leading-6 text-gray-900 flex items-center">
                        <UserPlus className="mr-2 h-5 w-5 text-primary" />
                        Invite New Staff Member
                    </h3>
                    <div className="mt-2 max-w-xl text-sm text-gray-500">
                        <p>They will receive an email with a link to join your firm.</p>
                    </div>
                    <form onSubmit={handleInvite} className="mt-5 space-y-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email address</label>
                                <div className="mt-1 relative rounded-md shadow-sm">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <Mail className="h-4 w-4 text-gray-400" />
                                    </div>
                                    <input
                                        type="email"
                                        name="email"
                                        id="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="focus:ring-primary focus:border-primary block w-full pl-10 sm:text-sm border-gray-300 rounded-md"
                                        placeholder="associate@yourfirm.com"
                                    />
                                </div>
                            </div>
                            <div>
                                <label htmlFor="role" className="block text-sm font-medium text-gray-700">Role</label>
                                <div className="mt-1 relative rounded-md shadow-sm">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <Shield className="h-4 w-4 text-gray-400" />
                                    </div>
                                    <select
                                        id="role"
                                        name="role"
                                        value={role}
                                        onChange={(e) => setRole(e.target.value)}
                                        className="focus:ring-primary focus:border-primary block w-full pl-10 sm:text-sm border-gray-300 rounded-md"
                                    >
                                        {ROLES.map((r) => (
                                            <option key={r.value} value={r.value}>{r.label}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="text-xs text-gray-500 italic">
                            {ROLES.find(r => r.value === role)?.description}
                        </div>

                        {message && (
                            <div className={`p-4 rounded-md ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                                <div className="flex">
                                    {message.type === 'success' ? <Check className="h-5 w-5 mr-3" /> : <X className="h-5 w-5 mr-3" />}
                                    <p className="text-sm">{message.text}</p>
                                </div>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-primary hover:bg-primary-light focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50"
                        >
                            {loading ? <Loader2 className="animate-spin -ml-1 mr-2 h-4 w-4" /> : <UserPlus className="-ml-1 mr-2 h-4 w-4" />}
                            Send Invitation
                        </button>
                    </form>
                </div>
            </div>

            {/* TODO: Add Invitations List & Existing Staff List tables here */}
        </div>
    );
}
