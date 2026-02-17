"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import {
    Clock,
    Zap,
    ArrowRight
} from "lucide-react";
import clsx from "clsx";

type LogEntry = {
    id: string;
    subject: string;
    email_type: string;
    sent_at: string;
    recipient_email: string;
    status: string;
};

export function RecentActivityLog() {
    const [logs, setLogs] = useState<LogEntry[]>([]);

    useEffect(() => {
        const fetchLogs = async () => {
            const supabase = createClient();

            // Fetch recent sent emails as a proxy for automated activity
            const { data } = await supabase
                .from("email_logs")
                .select("*")
                .order("sent_at", { ascending: false })
                .limit(10);

            if (data) setLogs(data as LogEntry[]);
        };

        fetchLogs();

        // Realtime subscription could be added here later
    }, []);

    return (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
                        <Zap className="h-4 w-4 text-accent" />
                        Automation Activity Feed
                    </h3>
                    <button className="text-sm text-primary hover:text-primary-dark font-medium flex items-center gap-1">
                        View Full Logs <ArrowRight className="h-3 w-3" />
                    </button>
                </div>
            </div>

            {logs.length === 0 ? (
                <div className="p-8 text-center text-gray-500 text-sm">
                    No recent automated actions recorded.
                </div>
            ) : (
                <ul className="divide-y divide-gray-200">
                    {logs.map((log) => (
                        <li key={log.id} className="px-6 py-4 hover:bg-gray-50 transition-colors">
                            <div className="flex items-center justify-between">
                                <div className="flex-1 min-w-0 pr-4">
                                    <p className="text-sm font-medium text-gray-900 truncate">
                                        {log.subject}
                                    </p>
                                    <div className="flex items-center gap-3 mt-1">
                                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800 uppercase tracking-wide">
                                            {log.email_type}
                                        </span>
                                        <p className="text-xs text-gray-500 truncate">
                                            To: {log.recipient_email}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center text-xs text-gray-500 flex-shrink-0">
                                    <Clock className="h-3 w-3 mr-1" />
                                    {new Date(log.sent_at).toLocaleString()}
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
