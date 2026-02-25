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

                    <div className="flex items-center space-x-6 mb-6">
                        <div className="relative">
                            <div className="h-20 w-20 rounded-full bg-primary flex items-center justify-center text-white text-2xl font-bold border-4 border-white shadow-md">
                                {fullName.charAt(0) || "U"}
                            </div>
                            <button type="button" className="absolute bottom-0 right-0 p-1.5 bg-white rounded-full shadow-sm border border-gray-200 text-gray-500 hover:text-primary transition-colors">
                                <Save className="w-3.5 h-3.5" />
                            </button>
                        </div>
                        <div>
                            <h4 className="text-sm font-medium text-gray-900">Avatar</h4>
                            <p className="text-xs text-gray-500">Click the icon to upload a new profile picture.</p>
                        </div>
                    </div>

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
                            <label className="block text-sm font-medium text-gray-700">System Role</label>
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

            {/* Firm Branding */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                <div className="p-6 border-b border-gray-100 flex items-center gap-3">
                    <div className="p-2 bg-purple-50 rounded-full text-purple-600">
                        <Shield className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="text-lg font-medium text-gray-900">Firm Customization</h3>
                        <p className="text-sm text-gray-500">Control how ALOS represents your firm.</p>
                    </div>
                </div>
                <div className="p-6 space-y-4 max-w-2xl">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Firm Theme</label>
                            <select className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border">
                                <option>Professional Slate (Default)</option>
                                <option>Modern Midnight</option>
                                <option>Legal Ivory</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">AI Tone</label>
                            <select className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border">
                                <option>Concise & Direct</option>
                                <option>Proactive & Detailed</option>
                                <option>Formal Big Law</option>
                            </select>
                        </div>
                    </div>
                    <div className="pt-2">
                        <p className="text-xs text-amber-600 bg-amber-50 p-2 rounded border border-amber-100 italic">
                            Firm-wide settings require Managing Partner approval.
                        </p>
                    </div>
                </div>
            </div>

            {/* Notifications */}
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
        </div>
    );
}
