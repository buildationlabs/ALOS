"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import { Plus, Trash2, Mail, User, Shield, Check, X, AlertCircle } from "lucide-react";

interface Recipient {
    id: string;
    email: string;
    name: string;
    role: string;
    is_active: boolean;
}

export function RecipientManagement() {
    const [recipients, setRecipients] = useState<Recipient[]>([]);
    const [loading, setLoading] = useState(true);
    const [adding, setAdding] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [newRecipient, setNewRecipient] = useState({ email: "", name: "", role: "associate" });

    const supabase = createClient();

    useEffect(() => {
        fetchRecipients();
    }, []);

    async function fetchRecipients() {
        setLoading(true);
        const { data, error } = await supabase
            .from("briefing_recipients")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) setError("Failed to load recipients");
        else setRecipients(data || []);
        setLoading(false);
    }

    async function handleAdd() {
        if (!newRecipient.email) return;
        setAdding(true);
        const { error } = await supabase
            .from("briefing_recipients")
            .insert([newRecipient]);

        if (error) {
            setError(error.message);
        } else {
            setNewRecipient({ email: "", name: "", role: "associate" });
            fetchRecipients();
        }
        setAdding(false);
    }

    async function handleDelete(id: string) {
        const { error } = await supabase
            .from("briefing_recipients")
            .delete()
            .eq("id", id);

        if (error) setError("Failed to delete recipient");
        else fetchRecipients();
    }

    async function toggleActive(recipient: Recipient) {
        const { error } = await supabase
            .from("briefing_recipients")
            .update({ is_active: !recipient.is_active })
            .eq("id", recipient.id);

        if (error) setError("Failed to update recipient");
        else fetchRecipients();
    }

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">Briefing Distribution List</h3>
                        <p className="text-sm text-gray-500">Manage who receives the daily ALOS firm health brief.</p>
                    </div>
                </div>

                <div className="p-6">
                    {error && (
                        <div className="mb-4 p-4 bg-red-50 text-red-700 rounded-lg flex items-center">
                            <AlertCircle className="h-5 w-5 mr-2" />
                            {error}
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                        <div className="md:col-span-1">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                            <div className="relative">
                                <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Associate Name"
                                    className="pl-10 w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                                    value={newRecipient.name}
                                    onChange={(e) => setNewRecipient({ ...newRecipient, name: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="md:col-span-1">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                                <input
                                    type="email"
                                    placeholder="email@firm.com"
                                    className="pl-10 w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                                    value={newRecipient.email}
                                    onChange={(e) => setNewRecipient({ ...newRecipient, email: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="md:col-span-1">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                            <div className="relative">
                                <Shield className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                                <select
                                    className="pl-10 w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary appearance-none"
                                    value={newRecipient.role}
                                    onChange={(e) => setNewRecipient({ ...newRecipient, role: e.target.value })}
                                >
                                    <option value="managing_partner">Managing Partner</option>
                                    <option value="admin">Admin</option>
                                    <option value="associate">Associate</option>
                                    <option value="paralegal">Paralegal</option>
                                </select>
                            </div>
                        </div>
                        <div className="flex items-end">
                            <button
                                onClick={handleAdd}
                                disabled={adding || !newRecipient.email}
                                className="w-full bg-primary text-white p-2.5 rounded-lg font-medium hover:bg-primary-light transition-colors disabled:opacity-50 flex items-center justify-center"
                            >
                                <Plus className="h-4 w-4 mr-2" /> Add Recipient
                            </button>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                    <th className="px-4 py-3 pb-2 border-b border-gray-100">Recipient</th>
                                    <th className="px-4 py-3 pb-2 border-b border-gray-100">Role</th>
                                    <th className="px-4 py-3 pb-2 border-b border-gray-100">Status</th>
                                    <th className="px-4 py-3 pb-2 border-b border-gray-100">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {loading ? (
                                    <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">Loading recipients...</td></tr>
                                ) : recipients.length === 0 ? (
                                    <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">No recipients added yet.</td></tr>
                                ) : recipients.map((r) => (
                                    <tr key={r.id} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="px-4 py-4">
                                            <div className="font-medium text-gray-900">{r.name || "Unnamed"}</div>
                                            <div className="text-sm text-gray-500">{r.email}</div>
                                        </td>
                                        <td className="px-4 py-4">
                                            <span className="px-2 py-1 bg-gray-100 rounded text-xs font-medium text-gray-600 capitalize">
                                                {r.role.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4">
                                            <button
                                                onClick={() => toggleActive(r)}
                                                className={`flex items-center space-x-1 px-2 py-1 rounded text-xs font-medium transition-colors ${r.is_active
                                                        ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                                        : 'bg-red-100 text-red-700 hover:bg-red-200'
                                                    }`}
                                            >
                                                {r.is_active ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                                                <span>{r.is_active ? 'Active' : 'Paused'}</span>
                                            </button>
                                        </td>
                                        <td className="px-4 py-4">
                                            <button
                                                onClick={() => handleDelete(r.id)}
                                                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}
