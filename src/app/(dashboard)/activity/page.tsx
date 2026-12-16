import { createClient } from "@/utils/supabase/server";
import { formatDistanceToNow } from "date-fns";
import Link from "next/link";
import {
    Phone,
    MessageSquare,
    FileUp,
    Mail,
    Clock,
    Activity as ActivityIcon,
    ChevronLeft,
    ChevronRight,
    ArrowLeft
} from "lucide-react";
import { redirect } from "next/navigation";

const PAGE_SIZE = 20;

const ActivityIconMap = {
    call: Phone,
    email: Mail,
    note: MessageSquare,
    filing: FileUp,
    meeting: Clock,
    other: ActivityIcon,
};

interface ActivityPageProps {
    searchParams: Promise<{
        page?: string;
    }>;
}

export default async function ActivityPage({ searchParams }: ActivityPageProps) {
    const supabase = await createClient();
    const resolvedParams = await searchParams;
    const currentPage = parseInt(resolvedParams.page || "1");

    // Fetch activities with related case and user data
    const from = (currentPage - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    const { data: activities, count } = await supabase
        .from("activities")
        .select(`
            *,
            user:users(name),
            case:cases(client_name)
        `, { count: "exact" })
        .order("created_at", { ascending: false })
        .range(from, to);

    const totalPages = Math.ceil((count || 0) / PAGE_SIZE);

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                    <Link href="/dashboard" className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                        <ArrowLeft className="h-5 w-5 text-gray-500" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Firm Activity History</h1>
                        <p className="text-sm text-gray-500">
                            A complete record of all operational movements.
                        </p>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="flow-root">
                    <ul role="list" className="divide-y divide-gray-100">
                        {activities && activities.length > 0 ? (
                            activities.map((activity) => {
                                const Icon = ActivityIconMap[activity.activity_type as keyof typeof ActivityIconMap] || ActivityIcon;
                                return (
                                    <li key={activity.id} className="p-6 hover:bg-gray-50 transition-colors">
                                        <div className="flex space-x-4">
                                            <div className="flex-shrink-0">
                                                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                                                    <Icon className="h-5 w-5 text-primary" />
                                                </div>
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center justify-between">
                                                    <p className="text-sm font-semibold text-gray-900">
                                                        {(activity.user as any)?.name || "Someone"}
                                                        <span className="font-normal text-gray-500"> on </span>
                                                        <Link href={`/cases/${activity.case_id}`} className="text-primary hover:underline">
                                                            {(activity.case as any)?.client_name || "a case"}
                                                        </Link>
                                                    </p>
                                                    <time className="text-xs text-gray-400 whitespace-nowrap ml-4">
                                                        {formatDistanceToNow(new Date(activity.created_at!), { addSuffix: true })}
                                                    </time>
                                                </div>
                                                <p className="text-sm text-gray-600 mt-1">
                                                    {activity.description}
                                                </p>
                                                <div className="mt-2 flex items-center space-x-2">
                                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800 capitalize">
                                                        {activity.activity_type}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </li>
                                );
                            })
                        ) : (
                            <div className="p-12 text-center">
                                <ActivityIcon className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                                <h3 className="text-sm font-medium text-gray-900">No activity yet</h3>
                                <p className="text-sm text-gray-500">Recent firm movements will appear here.</p>
                            </div>
                        )}
                    </ul>
                </div>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 sm:px-6 rounded-lg shadow-sm">
                    <div className="flex flex-1 justify-between sm:hidden">
                        <Link
                            href={`/activity?page=${Math.max(1, currentPage - 1)}`}
                            className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                        >
                            Previous
                        </Link>
                        <Link
                            href={`/activity?page=${Math.min(totalPages, currentPage + 1)}`}
                            className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                        >
                            Next
                        </Link>
                    </div>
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
                                    href={`/activity?page=${Math.max(1, currentPage - 1)}`}
                                    className={`relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 ${currentPage === 1 ? "pointer-events-none opacity-50" : ""}`}
                                >
                                    <span className="sr-only">Previous</span>
                                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                                </Link>
                                {[...Array(totalPages)].map((_, i) => (
                                    <Link
                                        key={i}
                                        href={`/activity?page=${i + 1}`}
                                        className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ${currentPage === i + 1 ? "z-10 bg-primary text-white focus:z-20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" : "text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0"}`}
                                    >
                                        {i + 1}
                                    </Link>
                                ))}
                                <Link
                                    href={`/activity?page=${Math.min(totalPages, currentPage + 1)}`}
                                    className={`relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 ${currentPage === totalPages ? "pointer-events-none opacity-50" : ""}`}
                                >
                                    <span className="sr-only">Next</span>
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
