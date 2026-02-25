import { Zap, ShieldCheck, AlertCircle, History, Terminal } from "lucide-react";
import clsx from "clsx";
import { PendingApprovals } from "@/components/automation/PendingApprovals";
import { createClient } from "@/utils/supabase/server";

export default async function AutomationPage() {
    const supabase = await createClient();

    // 1. Fetch Workflow Logs
    const { data: logs } = await supabase
        .from("workflow_logs")
        .select(`
            *,
            cases (client_name)
        `)
        .order("executed_at", { ascending: false })
        .limit(20);

    // 2. Fetch Pending Human Approvals
    const { data: rawPending } = await supabase
        .from("notifications")
        .select(`
            id,
            title,
            message,
            cases (client_name)
        `)
        .eq("confirmed_by_human", false)
        .order("created_at", { ascending: false });

    const pendingNotifications = rawPending?.map((n: any) => ({
        ...n,
        cases: n.cases as { client_name: string }
    })) || [];

    return (
        <div className="space-y-8">
            {/* ... */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Pending Actions (Approval Flow) */}
                <PendingApprovals initialNotifications={pendingNotifications} />

                {/* Automation Log */}
                <div className="bg-white rounded-xl border border-border overflow-hidden shadow-sm">
                    <div className="px-6 py-4 border-b border-border bg-gray-50/50">
                        <h2 className="text-sm font-bold text-primary flex items-center gap-2">
                            <Terminal className="h-4 w-4 text-primary" />
                            Autonomous Audit Trail
                        </h2>
                    </div>
                    <div className="p-0 overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest border-b border-border">Workflow</th>
                                    <th className="px-6 py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest border-b border-border">Action</th>
                                    <th className="px-6 py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest border-b border-border">Reason</th>
                                    <th className="px-6 py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest border-b border-border">Time</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {logs?.map((log: any) => (
                                    <tr key={log.id} className="hover:bg-primary-light/2 group transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col">
                                                <span className="text-xs font-bold text-primary lowercase tracking-tight">#{log.workflow_name}</span>
                                                <span className="text-[9px] text-gray-400 uppercase tracking-tighter">{(log.cases as any)?.client_name || "General"}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-xs font-semibold text-gray-700">{log.action_taken}</span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <p className="text-xs text-gray-500 line-clamp-1 italic max-w-xs " title={log.decision_reason}>
                                                {log.decision_reason}
                                            </p>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-[10px] text-gray-400 font-mono">
                                                {new Date(log.executed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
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
