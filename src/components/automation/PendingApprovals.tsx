"use client";

import { ShieldCheck, AlertCircle } from "lucide-react";
import { useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";

interface Notification {
    id: string;
    title: string;
    message: string;
    cases?: { client_name: string };
}

export function PendingApprovals({ initialNotifications }: { initialNotifications: Notification[] }) {
    const [notifications, setNotifications] = useState(initialNotifications);
    const [loadingId, setLoadingId] = useState<string | null>(null);
    const supabase = createClient();
    const router = useRouter();

    const handleConfirm = async (id: string) => {
        setLoadingId(id);

        // 1. Update Notification status
        const { error } = await supabase
            .from("notifications")
            .update({
                confirmed_by_human: true,
                confirmed_at: new Date().toISOString()
            })
            .eq("id", id);

        if (!error) {
            // 2. Remove from local state
            setNotifications(prev => prev.filter(n => n.id !== id));
            // 3. Refresh to update logs on the parent page
            router.refresh();
        }

        setLoadingId(null);
    };

    const handleDismiss = async (id: string) => {
        setLoadingId(id);

        // Mark as read/dismissed
        const { error } = await supabase
            .from("notifications")
            .delete()
            .eq("id", id);

        if (!error) {
            setNotifications(prev => prev.filter(n => n.id !== id));
            router.refresh();
        }

        setLoadingId(null);
    };

    return (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden h-fit">
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                <h2 className="text-sm font-bold text-primary flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Pending Approvals
                </h2>
                <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-bold">
                    {notifications.length} AWAITING
                </span>
            </div>
            <div className="divide-y divide-gray-100 max-h-[500px] overflow-y-auto">
                {notifications.length === 0 ? (
                    <div className="p-8 text-center">
                        <AlertCircle className="h-8 w-8 text-gray-300 mx-auto mb-2" />
                        <p className="text-sm text-gray-400 italic font-medium tracking-tight">
                            "System state optimal. No pending notifications require approval."
                        </p>
                    </div>
                ) : (
                    notifications.map((notif) => (
                        <div key={notif.id} className="p-4 hover:bg-gray-50 transition-colors">
                            <div className="flex justify-between items-start mb-2">
                                <div>
                                    <p className="text-xs font-bold text-primary">{notif.cases?.client_name || "System"}</p>
                                    <p className="text-sm font-semibold text-gray-700">{notif.title}</p>
                                </div>
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 uppercase">
                                    Confirm Action
                                </span>
                            </div>
                            <p className="text-xs text-gray-500 mb-4 line-clamp-2 italic">
                                "{notif.message}"
                            </p>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => handleConfirm(notif.id)}
                                    disabled={loadingId === notif.id}
                                    className="flex-1 px-3 py-1.5 bg-primary text-white text-[10px] font-bold rounded hover:bg-primary-light transition-all uppercase tracking-wider disabled:opacity-50"
                                >
                                    {loadingId === notif.id ? "Processing..." : "Confirm & Send"}
                                </button>
                                <button
                                    onClick={() => handleDismiss(notif.id)}
                                    disabled={loadingId === notif.id}
                                    className="flex-1 px-3 py-1.5 bg-gray-100 text-gray-600 text-[10px] font-bold rounded hover:bg-gray-200 transition-all uppercase tracking-wider disabled:opacity-50"
                                >
                                    Dismiss
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
