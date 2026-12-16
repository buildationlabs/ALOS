"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import { useUser } from "@/components/providers/UserProvider";
import { Plus, Trash2, Mail, User, Shield, Check, X, AlertCircle, Bell, Newspaper } from "lucide-react";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";
import clsx from "clsx";

interface Recipient {
    id: string;
    email: string;
    name: string;
    role: string;
    is_active: boolean;
    receive_daily_brief: boolean;
    receive_escalations: boolean;
}

export function RecipientManagement() {
    const user = useUser();
    const [recipients, setRecipients] = useState<Recipient[]>([]);
    const [loading, setLoading] = useState(true);
    const [adding, setAdding] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [newRecipient, setNewRecipient] = useState({
        email: "",
        name: "",
        role: "managing_partner",
        receive_daily_brief: true,
        receive_escalations: true
    });

    const supabase = createClient();

    useEffect(() => {
        fetchRecipients();
    }, [user.firm_id]);

    async function fetchRecipients() {
        if (!user.firm_id) return;
        setLoading(true);
        const { data, error } = await supabase
            .from("briefing_recipients")
            .select("*")
            .eq("firm_id", user.firm_id)
            .order("created_at", { ascending: false });

        if (error) setError(getFriendlyErrorMessage(error));
        else setRecipients(data || []);
        setLoading(false);
    }

    async function handleAdd() {
        if (!newRecipient.email || !user.firm_id) return;
        setAdding(true);
        const { error } = await supabase
            .from("briefing_recipients")
            .insert([{
                ...newRecipient,
                firm_id: user.firm_id
            }]);

        if (error) {
            setError(getFriendlyErrorMessage(error));
        } else {
            setNewRecipient({
                email: "",
                name: "",
                role: "managing_partner",
                receive_daily_brief: true,
                receive_escalations: true
            });
            fetchRecipients();
        }
        setAdding(false);
    }

    async function handleDelete(id: string) {
        const { error } = await supabase
            .from("briefing_recipients")
            .delete()
            .eq("id", id);

        if (error) setError(getFriendlyErrorMessage(error));
        else fetchRecipients();
    }

    async function updatePreference(recipient: Recipient, field: string, value: boolean) {
        const { error } = await supabase
            .from("briefing_recipients")
            .update({ [field]: value })
            .eq("id", recipient.id);

        if (error) setError(getFriendlyErrorMessage(error));
        else fetchRecipients();
    }

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-8 border-b border-gray-100 bg-gray-50/50">
                    <h3 className="text-xl font-bold text-gray-900">Communication Distribution Controls</h3>
                    <p className="text-sm text-gray-500 mt-1">Configure who receives autonomous intelligence reports and tactical escalations.</p>
                </div>

                <div className="p-8">
                    {error && (
                        <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-xl flex items-center border border-red-100">
                            <AlertCircle className="h-5 w-5 mr-3" />
                            <span className="text-sm font-medium">{error}</span>
                            <button onClick={() => setError(null)} className="ml-auto"><X className="h-4 w-4" /></button>
                        </div>
                    )}

                    <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 mb-8">
                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Add New Recipient</h4>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="md:col-span-1">
                                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-2">Full Name</label>
                                <div className="relative">
                                    <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                                    <input
                                        type="text"
                                        placeholder="Partner Name"
                                        className="pl-10 w-full p-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/10 focus:border-primary outline-none transition-all"
                                        value={newRecipient.name}
                                        onChange={(e) => setNewRecipient({ ...newRecipient, name: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="md:col-span-1">
                                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-2">Email Address</label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                                    <input
                                        type="email"
                                        placeholder="partner@firm.com"
                                        className="pl-10 w-full p-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/10 focus:border-primary outline-none transition-all"
                                        value={newRecipient.email}
                                        onChange={(e) => setNewRecipient({ ...newRecipient, email: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="md:col-span-1">
                                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-2">Role Type</label>
                                <div className="relative">
                                    <Shield className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                                    <select
                                        className="pl-10 w-full p-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/10 focus:border-primary appearance-none outline-none transition-all"
                                        value={newRecipient.role}
                                        onChange={(e) => setNewRecipient({ ...newRecipient, role: e.target.value })}
                                    >
                                        <option value="managing_partner">Managing Partner</option>
                                        <option value="admin">Admin</option>
                                        <option value="associate">Associate</option>
                                    </select>
                                </div>
                            </div>
                            <div className="flex items-end">
                                <button
                                    onClick={handleAdd}
                                    disabled={adding || !newRecipient.email || !newRecipient.name}
                                    className="w-full bg-primary text-white p-2.5 rounded-xl font-bold text-sm hover:bg-primary-light transition-all disabled:opacity-50 flex items-center justify-center shadow-lg shadow-primary/20"
                                >
                                    <Plus className="h-4 w-4 mr-2" /> Add Recipient
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                    <th className="px-6 py-4 pb-4 border-b border-gray-100">Recipient Details</th>
                                    <th className="px-6 py-4 pb-4 border-b border-gray-100">Role</th>
                                    <th className="px-6 py-4 pb-4 border-b border-gray-100">Daily Brief</th>
                                    <th className="px-6 py-4 pb-4 border-b border-gray-100">Escalations</th>
                                    <th className="px-6 py-4 pb-4 border-b border-gray-100">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {loading ? (
                                    <tr><td colSpan={5} className="px-6 py-12 text-center text-gray-400 text-sm">Loading distribution list...</td></tr>
                                ) : recipients.length === 0 ? (
                                    <tr><td colSpan={5} className="px-6 py-12 text-center text-gray-400 text-sm">No recipients configured for autonomous briefings.</td></tr>
                                ) : recipients.map((r) => (
                                    <tr key={r.id} className="hover:bg-gray-50/50 transition-colors group">
                                        <td className="px-6 py-5">
                                            <div className="flex items-center gap-3">
                                                <div className="h-9 w-9 bg-primary/5 rounded-full flex items-center justify-center text-primary font-bold text-xs">
                                                    {r.name.charAt(0)}
                                                </div>
                                                <div>
                                                    <div className="font-bold text-gray-900 text-sm">{r.name}</div>
                                                    <div className="text-xs text-gray-500">{r.email}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <span className="px-2 py-1 bg-gray-100 rounded-lg text-[10px] font-bold text-gray-600 uppercase tracking-tighter">
                                                {r.role.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td className="px-6 py-5">
                                            <button
                                                onClick={() => updatePreference(r, 'receive_daily_brief', !r.receive_daily_brief)}
                                                className={clsx(
                                                    "h-8 w-14 rounded-full relative transition-all duration-200",
                                                    r.receive_daily_brief ? "bg-primary" : "bg-gray-200"
                                                )}
                                            >
                                                <div className={clsx(
                                                    "absolute top-1 h-6 w-6 rounded-full bg-white transition-all shadow-sm flex items-center justify-center",
                                                    r.receive_daily_brief ? "left-7" : "left-1"
                                                )}>
                                                    <Newspaper className={clsx("h-3 w-3", r.receive_daily_brief ? "text-primary" : "text-gray-400")} />
                                                </div>
                                            </button>
                                        </td>
                                        <td className="px-6 py-5">
                                            <button
                                                onClick={() => updatePreference(r, 'receive_escalations', !r.receive_escalations)}
                                                className={clsx(
                                                    "h-8 w-14 rounded-full relative transition-all duration-200",
                                                    r.receive_escalations ? "bg-amber-500" : "bg-gray-200"
                                                )}
                                            >
                                                <div className={clsx(
                                                    "absolute top-1 h-6 w-6 rounded-full bg-white transition-all shadow-sm flex items-center justify-center",
                                                    r.receive_escalations ? "left-7" : "left-1"
                                                )}>
                                                    <Bell className={clsx("h-3 w-3", r.receive_escalations ? "text-amber-500" : "text-gray-400")} />
                                                </div>
                                            </button>
                                        </td>
                                        <td className="px-6 py-5">
                                            <button
                                                onClick={() => handleDelete(r.id)}
                                                className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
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

            <div className="bg-amber-50 border border-amber-100 rounded-2xl p-6 flex items-start gap-4">
                <AlertCircle className="h-6 w-6 text-amber-500 mt-1" />
                <div>
                    <h4 className="text-sm font-bold text-amber-900">Mandatory Compliance Check</h4>
                    <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                        Recipients added here will receive sensitive firm intelligence. Ensure that all email addresses are verified firm domains.
                        Escalations (T+Ladder) will be sent to emergency contacts if case inactivity exceeds 24 hours.
                    </p>
                </div>
            </div>
        </div>
    );
}
