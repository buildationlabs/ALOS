"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import {
    Activity,
    CheckCircle2,
    Clock,
    Mail,
    User,
    ArrowRight,
    BarChart3,
    Calendar,
    ChevronRight,
    Search
} from "lucide-react";
import { format } from "date-fns";

interface EmailLog {
    id: string;
    recipient_email: string;
    recipient_name: string;
    subject: string;
    status: string;
    created_at: string;
    briefing_id: string;
}

interface Briefing {
    id: string;
    content: string;
    generated_at: string;
}

export default function BriefingAnalyticsPage() {
    const [logs, setLogs] = useState<EmailLog[]>([]);
    const [briefings, setBriefings] = useState<Briefing[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

    const supabase = createClient();

    useEffect(() => {
        fetchData();
    }, []);

    async function fetchData() {
        setLoading(true);

        const { data: logData } = await supabase
            .from("email_logs")
            .select("*")
            .eq("email_type", "weekly_report")
            .order("created_at", { ascending: false });

        const { data: briefData } = await supabase
            .from("briefings")
            .select("*")
            .order("generated_at", { ascending: false });

        setLogs(logData || []);
        setBriefings(briefData || []);
        setLoading(false);
    }

    const filteredLogs = logs.filter(log =>
        log.recipient_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.recipient_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const stats = {
        totalSent: logs.length,
        delivered: logs.filter(l => l.status === 'delivered').length,
        briefingCount: briefings.length
    };

    return (
        <div className="p-8 max-w-6xl mx-auto space-y-8">
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Briefing Analytics</h1>
                    <p className="text-gray-600 mt-2">Track the delivery and performance of your firm's automated daily briefs.</p>
                </div>
                <button
                    onClick={fetchData}
                    className="flex items-center space-x-2 px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                    <Activity className="h-4 w-4 text-gray-500" />
                    <span>Refresh Data</span>
                </button>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-500">Total Briefs Generated</span>
                        <Calendar className="h-5 w-5 text-primary/60" />
                    </div>
                    <div className="text-2xl font-bold text-gray-900">{stats.briefingCount}</div>
                    <div className="text-xs text-gray-500 mt-1">Starting from initial launch</div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-500">Emails Dispatched</span>
                        <Mail className="h-5 w-5 text-primary/60" />
                    </div>
                    <div className="text-2xl font-bold text-gray-900">{stats.totalSent}</div>
                    <div className="text-xs text-gray-500 mt-1">Total distribution attempts</div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-500">Delivery Success Rate</span>
                        <CheckCircle2 className="h-5 w-5 text-green-500/60" />
                    </div>
                    <div className="text-2xl font-bold text-gray-900">
                        {stats.totalSent > 0 ? Math.round((stats.delivered / stats.totalSent) * 100) : 0}%
                    </div>
                    <div className="text-xs text-gray-500 mt-1">{stats.delivered} successful deliveries</div>
                </div>
            </div>

            {/* Logs Table */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-gray-900">Delivery Registry</h3>
                    <div className="relative">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search recipients..."
                            className="pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none w-64"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">
                                <th className="px-6 py-4">Recipient</th>
                                <th className="px-6 py-4">Briefing ID</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4 text-right">Sent Time</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-400">Fetching logs...</td></tr>
                            ) : filteredLogs.length === 0 ? (
                                <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-400">No logs found matching your criteria.</td></tr>
                            ) : filteredLogs.map((log) => (
                                <tr key={log.id} className="hover:bg-gray-50/50 transition-colors group">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center">
                                            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center mr-3">
                                                <User className="h-4 w-4 text-primary" />
                                            </div>
                                            <div>
                                                <div className="font-medium text-gray-900">{log.recipient_name}</div>
                                                <div className="text-xs text-gray-500">{log.recipient_email}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center text-xs font-mono text-gray-500 bg-gray-100 px-2 py-1 rounded w-fit">
                                            {log.briefing_id.split('-')[0]}...
                                            <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${log.status === 'delivered' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                                            }`}>
                                            {log.status === 'delivered' ? 'Delivered' : 'Pending'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right text-sm text-gray-500">
                                        {format(new Date(log.created_at), "HH:mm, MMM d")}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
