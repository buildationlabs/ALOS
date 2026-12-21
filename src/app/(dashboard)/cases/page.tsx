import { createClient } from "@/utils/supabase/server";
import { ActiveCasesTable } from "@/components/dashboard/ActiveCasesTable";
import { AskAlosCasesButton } from "@/components/cases/AskAlosCasesButton";
import Link from "next/link";
import { Plus, Filter, ChevronLeft, ChevronRight } from "lucide-react";

interface CasesPageProps {
    searchParams: Promise<{
        page?: string;
        q?: string;
    }>;
}

const PAGE_SIZE = 15;

export default async function CasesPage({ searchParams }: CasesPageProps) {
    const supabase = await createClient();
    const resolvedSearchParams = await searchParams;
    const currentPage = parseInt(resolvedSearchParams.page || "1");
    const searchTerm = (resolvedSearchParams.q || "").trim();

    const from = (currentPage - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    let query = supabase
        .from("cases")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false });

    if (searchTerm) {
        const safe = searchTerm.replace(/[,()]/g, "");
        query = query.or(
            `client_name.ilike.%${safe}%,jurisdiction.ilike.%${safe}%,opposing_counsel.ilike.%${safe}%,adverse_party.ilike.%${safe}%`
        );
    }

    const { data: cases, count } = await query.range(from, to);

    const totalPages = Math.ceil((count || 0) / PAGE_SIZE);

    const filters = [
        { name: "Urgent", href: "/cases/filtered?type=urgent" },
        { name: "High Risk", href: "/cases/filtered?type=high_risk" },
        { name: "Low Risk", href: "/cases/filtered?type=compliance" },
        { name: "Docs Pending", href: "/cases/filtered?type=documents_pending" },
        { name: "Stalled", href: "/cases/filtered?type=stalled" },
    ];

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">All Cases</h1>
                    <p className="text-sm text-gray-500">
                        {searchTerm
                            ? `Showing ${count ?? 0} result(s) matching "${searchTerm}".`
                            : "Manage and track all legal matters."}
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    {searchTerm && (
                        <Link
                            href="/cases"
                            className="px-3 py-2 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-md hover:bg-gray-50 transition-colors"
                        >
                            Clear Search
                        </Link>
                    )}
                    <Link
                        href="/cases/new"
                        className="flex items-center space-x-2 bg-primary text-white px-4 py-2 rounded-md hover:bg-primary-light transition-colors shadow-sm"
                    >
                        <Plus className="h-4 w-4" />
                        <span className="text-sm font-medium">New Case</span>
                    </Link>
                </div>
            </div>

            {/* Filter Bar & AI CTA */}
            <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider mr-2">Filters:</span>
                    {filters.map((filter) => (
                        <Link
                            key={filter.name}
                            href={filter.href}
                            className="px-3 py-1.5 text-xs font-medium bg-gray-50 text-gray-700 rounded-full border border-gray-200 hover:border-primary hover:text-primary transition-all"
                        >
                            {filter.name}
                        </Link>
                    ))}
                    <button className="px-3 py-1.5 text-xs font-medium bg-gray-50 text-gray-700 rounded-full border border-gray-200 hover:bg-gray-100 transition-all flex items-center gap-1">
                        <Filter className="h-3 w-3" /> More
                    </button>
                </div>

                <div className="flex items-center gap-3">
                    <div className="h-4 w-[1px] bg-gray-200 hidden lg:block mx-2"></div>
                    <AskAlosCasesButton />
                </div>
            </div>

            <ActiveCasesTable cases={cases || []} />

            {/* Pagination Controls */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 sm:px-6 rounded-lg shadow-sm">
                    <div className="flex flex-1 justify-between sm:hidden">
                        <Link
                            href={`/cases?page=${Math.max(1, currentPage - 1)}`}
                            className={currentPage === 1 ? "pointer-events-none opacity-50" : "text-sm text-gray-700"}
                        >
                            Previous
                        </Link>
                        <Link
                            href={`/cases?page=${Math.min(totalPages, currentPage + 1)}`}
                            className={currentPage === totalPages ? "pointer-events-none opacity-50" : "text-sm text-gray-700"}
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
                                    href={`/cases?page=${Math.max(1, currentPage - 1)}`}
                                    className={`relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 ${currentPage === 1 ? "pointer-events-none opacity-50" : ""}`}
                                >
                                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                                </Link>
                                {[...Array(totalPages)].map((_, i) => (
                                    <Link
                                        key={i}
                                        href={`/cases?page=${i + 1}`}
                                        className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ${currentPage === i + 1 ? "z-10 bg-primary text-white" : "text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50"}`}
                                    >
                                        {i + 1}
                                    </Link>
                                ))}
                                <Link
                                    href={`/cases?page=${Math.min(totalPages, currentPage + 1)}`}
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
