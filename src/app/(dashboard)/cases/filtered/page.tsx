import { createClient } from "@/utils/supabase/server";
import { ActiveCasesTable } from "@/components/dashboard/ActiveCasesTable";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Briefcase } from "lucide-react";
import { redirect } from "next/navigation";
import { subDays } from "date-fns";

interface FilteredCasesPageProps {
    searchParams: Promise<{
        type?: string;
        page?: string;
    }>;
}

const PAGE_SIZE = 15;

export default async function FilteredCasesPage({ searchParams }: FilteredCasesPageProps) {
    const supabase = await createClient();
    const resolvedParams = await searchParams;
    const type = resolvedParams.type || "all";
    const currentPage = parseInt(resolvedParams.page || "1");

    let query = supabase.from("cases").select("*", { count: "exact" });

    // Apply filters based on type
    if (type === "urgent") {
        query = query.filter("risk_score", "gt", 60);
    } else if (type === "high_risk") {
        query = query.filter("risk_score", "gt", 60);
    } else if (type === "pending_tasks") {
        // Cases with pending recommendations are considered having pending tasks
        const { data: pendingRecs } = await supabase
            .from("recommendations")
            .select("case_id")
            .eq("status", "pending");

        const caseIds = Array.from(new Set(pendingRecs?.map(r => r.case_id) || []));
        if (caseIds.length > 0) {
            query = query.in("id", caseIds);
        } else {
            // No pending tasks, return empty
            query = query.eq("id", "none");
        }
    } else if (type === "compliance") {
        query = query.filter("risk_score", "lte", 30);
    } else if (type === "documents_pending") {
        const { data: pendingDocs } = await supabase
            .from("documents")
            .select("case_id")
            .eq("status", "pending");

        const caseIds = Array.from(new Set(pendingDocs?.map(d => d.case_id) || []));
        if (caseIds.length > 0) {
            query = query.in("id", caseIds);
        } else {
            query = query.eq("id", "none");
        }
    } else if (type === "fully_compiled") {
        // Cases with NO pending documents and NO pending recommendations
        const { data: pendingDocs } = await supabase
            .from("documents")
            .select("case_id")
            .eq("status", "pending");

        const { data: pendingRecs } = await supabase
            .from("recommendations")
            .select("case_id")
            .eq("status", "pending");

        const dirtyCaseIds = new Set([
            ...(pendingDocs?.map(d => d.case_id) || []),
            ...(pendingRecs?.map(r => r.case_id) || [])
        ]);

        if (dirtyCaseIds.size > 0) {
            query = query.not("id", "in", `(${Array.from(dirtyCaseIds).join(",")})`);
        }
    } else if (type === "stalled") {
        const fourteenDaysAgo = subDays(new Date(), 14).toISOString();
        query = query.or(`last_activity_at.lt.${fourteenDaysAgo},and(last_activity_at.is.null,created_at.lt.${fourteenDaysAgo})`);
    }

    // Pagination
    const from = (currentPage - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    const { data: cases, count } = await query
        .order("risk_score", { ascending: false })
        .range(from, to);

    const totalPages = Math.ceil((count || 0) / PAGE_SIZE);

    const filterTitles: Record<string, string> = {
        urgent: "Urgent Matters",
        high_risk: "High Risk Cases",
        pending_tasks: "Cases with Pending Tasks",
        compliance: "Compliant & Healthy Cases",
        documents_pending: "Cases with Pending Documents",
        fully_compiled: "Fully Compiled Cases (No pending items)",
        stalled: "Stalled Cases (No activity in 14 days)",
        all: "All Cases"
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">{filterTitles[type] || "Filtered Cases"}</h1>
                    <p className="text-sm text-gray-500">
                        {count || 0} cases found matching this criteria.
                    </p>
                </div>
                <Link href="/dashboard" className="text-sm font-medium text-primary hover:text-primary-light">
                    Back to Dashboard
                </Link>
            </div>

            <ActiveCasesTable cases={cases || []} />

            {/* Pagination Controls */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 sm:px-6 rounded-lg shadow-sm">
                    <div className="flex flex-1 justify-between sm:hidden">
                        <Link
                            href={`/cases/filtered?type=${type}&page=${Math.max(1, currentPage - 1)}`}
                            className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                        >
                            Previous
                        </Link>
                        <Link
                            href={`/cases/filtered?type=${type}&page=${Math.min(totalPages, currentPage + 1)}`}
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
                                    href={`/cases/filtered?type=${type}&page=${Math.max(1, currentPage - 1)}`}
                                    className={`relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 ${currentPage === 1 ? "pointer-events-none opacity-50" : ""}`}
                                >
                                    <span className="sr-only">Previous</span>
                                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                                </Link>
                                {[...Array(totalPages)].map((_, i) => (
                                    <Link
                                        key={i}
                                        href={`/cases/filtered?type=${type}&page=${i + 1}`}
                                        className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ${currentPage === i + 1 ? "z-10 bg-primary text-white focus:z-20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" : "text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0"}`}
                                    >
                                        {i + 1}
                                    </Link>
                                ))}
                                <Link
                                    href={`/cases/filtered?type=${type}&page=${Math.min(totalPages, currentPage + 1)}`}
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

            <div className="flex justify-center mt-6">
                <Link href="/cases" className="inline-flex items-center px-6 py-3 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors bg-white shadow-sm">
                    <Briefcase className="h-4 w-4 mr-2" /> View All Cases
                </Link>
            </div>
        </div>
    );
}
