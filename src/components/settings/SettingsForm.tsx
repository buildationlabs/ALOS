"use client";

import { useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { Save, User, Bell, Shield, Loader2 } from "lucide-react";
import clsx from "clsx";

interface SettingsFormProps {
    user: {
        id: string;
        email?: string;
        full_name?: string;
        role?: string;
    };
}

export function SettingsForm({ user }: SettingsFormProps) {
    const [fullName, setFullName] = useState(user.full_name || "");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);

        const supabase = createClient();
        const { error } = await supabase.auth.updateUser({
            data: { full_name: fullName }
        });

        if (error) {
            setMessage({ type: 'error', text: error.message });
        } else {
            setMessage({ type: 'success', text: "Profile updated successfully." });
        }
        setLoading(false);
    };

    return (
        <div className="space-y-6">
            {/* Profile Section */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-primary/10 rounded-full text-primary">
                            <User className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="text-lg font-medium text-gray-900">Profile Settings</h3>
                            <p className="text-sm text-gray-500">Manage your account information.</p>
                        </div>
                    </div>
                </div>

                <form onSubmit={handleUpdateProfile} className="p-6 space-y-4 max-w-2xl">
                    {message && (
                        <div className={clsx("p-3 rounded text-sm", message.type === 'error' ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700")}>
                            {message.text}
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Full Name</label>
                            <input
                                type="text"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Email Address</label>
                            <input
                                type="email"
                                value={user.email}
                                disabled
                                className="mt-1 block w-full rounded-md border-gray-300 bg-gray-50 text-gray-500 shadow-sm sm:text-sm p-2 border cursor-not-allowed"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Role</label>
                            <input
                                type="text"
                                value={user.role || 'Attorney inv.'}
                                disabled
                                className="mt-1 block w-full rounded-md border-gray-300 bg-gray-50 text-gray-500 shadow-sm sm:text-sm p-2 border cursor-not-allowed capitalize"
                            />
                        </div>
                    </div>

                    <div className="pt-4 flex justify-end">
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary-light focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50"
                        >
                            {loading ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                            Save Changes
                        </button>
                    </div>
                </form>
            </div>

            {/* Notifications (Mock) */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 opacity-75">
                <div className="p-6 border-b border-gray-100 flex items-center gap-3">
                    <div className="p-2 bg-yellow-50 rounded-full text-yellow-600">
                        <Bell className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="text-lg font-medium text-gray-900">Notifications</h3>
                        <p className="text-sm text-gray-500">Manage email hearing alerts.</p>
                    </div>
                </div>
                <div className="p-6">
                    <p className="text-sm text-gray-500 italic">Notification preferences are managed by your firm administrator.</p>
                </div>
            </div>

            {/* Security (Mock) */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 opacity-75">
                <div className="p-6 border-b border-gray-100 flex items-center gap-3">
                    <div className="p-2 bg-blue-50 rounded-full text-blue-600">
                        <Shield className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="text-lg font-medium text-gray-900">Security</h3>
                        <p className="text-sm text-gray-500">Password and multi-factor authentication.</p>
                    </div>
                </div>
                <div className="p-6">
                    <button className="text-sm text-primary hover:underline">Change Password (via Email)</button>
                </div>
            </div>
        </div>
    );
}
