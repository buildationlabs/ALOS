"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import { useUser } from "@/components/providers/UserProvider";
import {
    Search,
    Filter,
    Plus,
    Clock,
    CheckCircle2,
    AlertCircle,
    ChevronRight,
    FileSearch,
    Loader2
} from "lucide-react";
import clsx from "clsx";
import { format } from "date-fns";

type DiscoveryItem = {
    id: string;
    title: string;
    party: string;
    status: 'pending' | 'sent' | 'received' | 'reviewed';
    due_date: string | null;
    case_id: string;
    cases: {
        client_name: string;
    };
};

export default function DiscoveryPage() {
    const user = useUser();
    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState<DiscoveryItem[]>([]);
    const [search, setSearch] = useState("");

    useEffect(() => {
        const fetchDiscovery = async () => {
            const supabase = createClient();
            const { data } = await supabase
                .from('discovery_tracker')
                .select('*, cases(client_name)')
                .eq('firm_id', user.firm_id)
                .order('due_date', { ascending: true });

            if (data) setItems(data as any);
            setLoading(false);
        };
        fetchDiscovery();
    }, [user.firm_id]);

    const filteredItems = items.filter(item =>
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.cases.client_name.toLowerCase().includes(search.toLowerCase())
    );

    const statusColors = {
        pending: "bg-gray-100 text-gray-600",
        sent: "bg-blue-100 text-blue-700",
        received: "bg-yellow-100 text-yellow-700",
        reviewed: "bg-green-100 text-green-700"
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Discovery Tracker</h1>
                    <p className="text-sm text-gray-500">Monitor interrogatories, production requests, and admissions.</p>
                </div>
                <button className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-md hover:bg-primary-light shadow-sm transition-all">
                    <Plus className="w-4 h-4" />
                    <span>New Request</span>
                </button>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-4 border-b border-gray-100 flex gap-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search discovery items or cases..."
                            className="pl-9 pr-4 py-2 w-full text-sm border border-gray-200 rounded-md focus:ring-1 focus:ring-primary outline-none"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Filter className="w-4 h-4 text-gray-400" />
                        <select className="text-sm border-none bg-transparent text-gray-500 focus:ring-0 cursor-pointer font-medium">
                            <option>All Statuses</option>
                            <option>Pending</option>
                            <option>Sent</option>
                            <option>Received</option>
                            <option>Reviewed</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-3">Discovery Item</th>
                                <th className="px-6 py-3">Matter / Case</th>
                                <th className="px-6 py-3">Party</th>
                                <th className="px-6 py-3">Deadline</th>
                                <th className="px-6 py-3">Status</th>
                                <th className="px-6 py-3"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center">
                                        <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
                                    </td>
                                </tr>
                            ) : filteredItems.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                                        No discovery items tracked yet.
                                    </td>
                                </tr>
                            ) : (
                                filteredItems.map((item) => (
                                    <tr key={item.id} className="hover:bg-gray-50 transition-colors group">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 bg-primary/5 rounded text-primary">
                                                    <FileSearch className="w-4 h-4" />
                                                </div>
                                                <div className="font-medium text-gray-900">{item.title}</div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-gray-600">
                                            {item.cases.client_name}
                                        </td>
                                        <td className="px-6 py-4 text-gray-500 capitalize">
                                            {item.party}
                                        </td>
                                        <td className="px-6 py-4 text-gray-500 font-mono text-xs">
                                            {item.due_date ? format(new Date(item.due_date), "MMM d, yyyy") : "No deadline"}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={clsx(
                                                "px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider",
                                                statusColors[item.status]
                                            )}>
                                                {item.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button className="p-1 hover:bg-gray-200 rounded text-gray-400 hover:text-gray-600 transition-colors">
                                                <ChevronRight className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* AI Insights Card (Phase 2 Preview) */}
            <div className="bg-primary text-white rounded-xl p-6 shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                    <ShieldCheck className="w-32 h-32" />
                </div>
                <div className="relative z-10">
                    <h3 className="text-lg font-bold mb-2 flex items-center gap-2 text-accent">
                        <AlertCircle className="w-5 h-5 text-accent" />
                        Autonomous Discovery Analysis
                    </h3>
                    <p className="text-sm text-gray-300 max-w-2xl">
                        ALOS is monitoring production deadlines. In Phase 2, the AI will automatically draft interrogatories
                        based on case facts and provide summaries of incoming production files.
                    </p>
                </div>
            </div>
        </div>
    );
}

function ShieldCheck({ className }: { className?: string }) {
    return (
        <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" className={className}>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 21.241a11.955 11.955 0 01-9.618-13.256A11.968 11.968 0 0112 3c2.235 0 4.318.613 6.118 1.688z" />
        </svg>
    )
}
