import { createClient } from "@/utils/supabase/server";
import { getUserProfile } from "@/lib/getUserProfile";
import { redirect } from "next/navigation";
import {
    Plus,
    FileText,
    DollarSign,
    Calendar,
    Search,
    Filter
} from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";

export default async function BillingPage() {
    const supabase = await createClient();
    const profile = await getUserProfile();

    if (!profile) redirect("/login");
    if (!["managing_partner", "admin"].includes(profile.role)) {
        redirect("/dashboard");
    }

    // Fetch invoices
    const { data: invoices } = await supabase
        .from("invoices")
        .select("*, cases(client_name, case_type)")
        .order("created_at", { ascending: false });

    const totalRevenue = invoices?.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0) || 0;
    const pendingAmount = invoices?.filter(i => i.status === "sent" || i.status === "draft").reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0) || 0;
    const overdueAmount = invoices?.filter(i => i.status === "overdue").reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0) || 0;

    return (
        <div className="space-y-6">
            <div className="sm:flex sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Billing & Invoices</h1>
                    <p className="mt-2 text-sm text-gray-700">
                        Manage all client invoices, track payments, and review auto-generated drafts.
                    </p>
                </div>
                <div className="mt-4 sm:ml-16 sm:mt-0 sm:flex-none">
                    <Link
                        href="/billing/new"
                        className="block rounded-md bg-primary px-3 py-2 text-center text-sm font-semibold text-white shadow-sm hover:bg-primary-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                        <Plus className="inline-block -ml-1 mr-2 h-4 w-4" />
                        Create Invoice
                    </Link>
                </div>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                <div className="overflow-hidden rounded-lg bg-white px-4 py-5 shadow sm:p-6 border border-gray-200">
                    <dt className="truncate text-sm font-medium text-gray-500">Total Revenue (All Time)</dt>
                    <dd className="mt-1 text-3xl font-semibold tracking-tight text-gray-900">${totalRevenue.toLocaleString()}</dd>
                </div>
                <div className="overflow-hidden rounded-lg bg-white px-4 py-5 shadow sm:p-6 border border-gray-200">
                    <dt className="truncate text-sm font-medium text-gray-500">Pending Collection</dt>
                    <dd className="mt-1 text-3xl font-semibold tracking-tight text-yellow-600">${pendingAmount.toLocaleString()}</dd>
                </div>
                <div className="overflow-hidden rounded-lg bg-white px-4 py-5 shadow sm:p-6 border border-gray-200">
                    <dt className="truncate text-sm font-medium text-gray-500">Overdue Invoices</dt>
                    <dd className="mt-1 text-3xl font-semibold tracking-tight text-red-600">${overdueAmount.toLocaleString()}</dd>
                </div>
            </div>

            {/* List */}
            <div className="bg-white shadow-sm ring-1 ring-gray-900/5 sm:rounded-xl overflow-hidden">
                <div className="border-b border-gray-200 px-4 py-5 sm:px-6 flex items-center justify-between bg-gray-50">
                    <div className="relative max-w-xs">
                        <label htmlFor="search" className="sr-only">Search</label>
                        <div className="relative">
                            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                <Search className="h-5 w-5 text-gray-400" aria-hidden="true" />
                            </div>
                            <input
                                type="text"
                                name="search"
                                id="search"
                                className="block w-full rounded-md border-0 py-1.5 pl-10 text-gray-900 ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-primary sm:text-sm sm:leading-6"
                                placeholder="Search client or invoice #..."
                            />
                        </div>
                    </div>
                    <button className="inline-flex items-center gap-x-1.5 rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50">
                        <Filter className="-ml-0.5 h-5 w-5 text-gray-400" aria-hidden="true" />
                        Filter
                    </button>
                </div>
                <ul role="list" className="divide-y divide-gray-100">
                    {(invoices || []).map((invoice) => (
                        <li key={invoice.id} className="relative flex justify-between gap-x-6 px-4 py-5 hover:bg-gray-50 sm:px-6">
                            <div className="flex min-w-0 gap-x-4">
                                <div className="h-12 w-12 flex-none rounded-full bg-gray-50 flex items-center justify-center text-gray-400 border border-gray-200">
                                    <FileText className="h-6 w-6" />
                                </div>
                                <div className="min-w-0 flex-auto">
                                    <p className="text-sm font-semibold leading-6 text-gray-900">
                                        <Link href={`/billing/${invoice.id}`}>
                                            <span className="absolute inset-x-0 -top-px bottom-0" />
                                            {invoice.client_name}
                                        </Link>
                                    </p>
                                    <p className="mt-1 flex text-xs leading-5 text-gray-500">
                                        <span className="truncate">Invoice #{invoice.id.slice(0, 8)}</span>
                                        <span className="mx-1">•</span>
                                        <span>{invoice.generated_by === 'auto_milestone' ? 'Auto-Generated' : 'Manual'}</span>
                                    </p>
                                </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-x-4">
                                <div className="hidden sm:flex sm:flex-col sm:items-end">
                                    <p className="text-sm leading-6 text-gray-900 font-medium">${Number(invoice.amount).toLocaleString()}</p>
                                    <p className="mt-1 text-xs leading-5 text-gray-500">
                                        Due {invoice.due_date ? format(new Date(invoice.due_date), "MMM d, yyyy") : "N/A"}
                                    </p>
                                </div>
                                <div className={`rounded-md py-1 px-2 text-xs font-medium ring-1 ring-inset ${invoice.status === 'paid' ? 'text-green-700 bg-green-50 ring-green-600/20' :
                                        invoice.status === 'overdue' ? 'text-red-700 bg-red-50 ring-red-600/10' :
                                            invoice.status === 'sent' ? 'text-blue-700 bg-blue-50 ring-blue-600/10' :
                                                'text-yellow-800 bg-yellow-50 ring-yellow-600/20' // draft
                                    }`}>
                                    {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                                </div>
                                <svg className="h-5 w-5 flex-none text-gray-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                    <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
                                </svg>
                            </div>
                        </li>
                    ))}
                    {(invoices?.length === 0) && (
                        <div className="px-6 py-12 text-center text-sm text-gray-500">
                            No invoices found. Generate one automatically or create one manually.
                        </div>
                    )}
                </ul>
            </div>
        </div>
    );
}
