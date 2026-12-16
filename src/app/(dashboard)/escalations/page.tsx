import { createClient } from "@/utils/supabase/server";
import { requireRole } from "@/lib/requireRole";
import { formatDistanceToNow } from "date-fns";
import Link from "next/link";
import {
    ShieldAlert,
    ChevronLeft,
    ChevronRight,
    ArrowLeft,
    CheckCircle2,
    Briefcase,
    User
} from "lucide-react";
import { redirect } from "next/navigation";

const PAGE_SIZE = 15;

interface EscalationsPageProps {
    searchParams: Promise<{
        page?: string;
    }>;
}

export default async function EscalationsPage({ searchParams }: EscalationsPageProps) {
    await requireRole(["managing_partner"]);
    const supabase = await createClient();
    const resolvedParams = await searchParams;
    const currentPage = parseInt(resolvedParams.page || "1");

    // Fetch escalations with related case and user data
    const from = (currentPage - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    const { data: escalations, count } = await supabase
        .from("escalations")
        .select(`
            *,
            case:cases(client_name),
            escalated_to_user:users!escalations_escalated_to_fkey(name),
            escalated_from_user:users!escalations_escalated_from_fkey(name)
        `, { count: "exact" })
        .order("triggered_at", { ascending: false })
        .range(from, to);

    const totalPages = Math.ceil((count || 0) / PAGE_SIZE);

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'open': return 'bg-red-100 text-red-700 border-red-200';
            case 'acknowledged': return 'bg-amber-100 text-amber-700 border-amber-200';
            case 'resolved': return 'bg-green-100 text-green-700 border-green-200';
            default: return 'bg-gray-100 text-gray-700 border-gray-200';
        }
    };

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                    <Link href="/dashboard" className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                        <ArrowLeft className="h-5 w-5 text-gray-500" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Open Escalations</h1>
                        <p className="text-sm text-gray-500">
                            High-priority matters requiring partner oversight.
                        </p>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Case & Status</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Reason</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ownership</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Triggered</th>
                                <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {escalations && escalations.length > 0 ? (
                                escalations.map((esc) => (
                                    <tr key={esc.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex flex-col">
                                                <Link href={`/cases/${esc.case_id}`} className="text-sm font-semibold text-gray-900 hover:text-primary transition-colors flex items-center">
                                                    <Briefcase className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
                                                    {(esc.case as any)?.client_name || "Unknown Case"}
                                                </Link>
                                                <div className="mt-1">
                                                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${getStatusColor(esc.status!)}`}>
                                                        {esc.status}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <p className="text-sm text-gray-600 line-clamp-2 max-w-xs italic capitalize">
                                                "{esc.reason}"
                                            </p>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex flex-col text-xs text-gray-500 space-y-1">
                                                <div className="flex items-center">
                                                    <span className="w-10 text-gray-400">To:</span>
                                                    <span className="font-medium text-gray-700">{(esc.escalated_to_user as any)?.name || "Partner"}</span>
                                                </div>
                                                <div className="flex items-center">
                                                    <span className="w-10 text-gray-400">From:</span>
                                                    <span>{(esc.escalated_from_user as any)?.name || "Auto-detected"}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {formatDistanceToNow(new Date(esc.triggered_at!), { addSuffix: true })}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <Link href={`/cases/${esc.case_id}`} className="text-primary hover:text-primary-light">
                                                View Case
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center">
                                        <CheckCircle2 className="mx-auto h-12 w-12 text-green-300 mb-4" />
                                        <h3 className="text-sm font-medium text-gray-900">All clear</h3>
                                        <p className="text-sm text-gray-500">No open escalations found in the system.</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 sm:px-6 rounded-lg shadow-sm">
                    {/* ... (Same pagination controls as activity page) ... */}
                    <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                        <div>
                            <p className="text-sm text-gray-700">
                                Showing <span className="font-medium">{from + 1}</span> to{" "}
                                <span className="font-medium">{Math.min(to + 1, count || 0)}</span> of{" "}
                                <span className="font-medium">{count}</span> results
                            </p>
                        </div>
                        <div>
                            <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                                <Link
                                    href={`/escalations?page=${Math.max(1, currentPage - 1)}`}
                                    className={`relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 ${currentPage === 1 ? "pointer-events-none opacity-50" : ""}`}
                                >
                                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                                </Link>
                                {[...Array(totalPages)].map((_, i) => (
                                    <Link
                                        key={i}
                                        href={`/escalations?page=${i + 1}`}
                                        className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ${currentPage === i + 1 ? "z-10 bg-primary text-white" : "text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50"}`}
                                    >
                                        {i + 1}
                                    </Link>
                                ))}
                                <Link
                                    href={`/escalations?page=${Math.min(totalPages, currentPage + 1)}`}
                                    className={`relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 ${currentPage === totalPages ? "pointer-events-none opacity-50" : ""}`}
                                >
                                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                                </Link>
                            </nav>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
