import Link from "next/link";
import clsx from "clsx";
import type { Database } from "@/types/database.types";

type CaseRow = Database['public']['Tables']['cases']['Row'];

interface ActiveCasesTableProps {
    cases: CaseRow[];
}

export function ActiveCasesTable({ cases }: ActiveCasesTableProps) {
    return (
        <div className="bg-white shadow overflow-hidden sm:rounded-lg border border-gray-200 mt-8">
            <div className="px-4 py-5 sm:px-6 flex justify-between items-center border-b border-gray-100">
                <h3 className="text-lg leading-6 font-medium text-gray-900">Active Cases</h3>
                <Link href="/cases" className="text-sm font-medium text-primary hover:text-primary-light">
                    View all
                </Link>
            </div>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Case Name
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Client
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Assessment
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Next Hearing
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Risk Score
                            </th>
                            <th scope="col" className="relative px-6 py-3">
                                <span className="sr-only">Actions</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {cases.map((c) => {
                            const risk = c.risk_score || 0;
                            return (
                                <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-medium text-gray-900">{c.client_name}</div>
                                        <div className="text-xs text-gray-500 capitalize">{c.case_type}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {c.client_name}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        <span className={clsx(
                                            "px-2 inline-flex text-xs leading-5 font-semibold rounded-full",
                                            risk > 60 ? "bg-red-100 text-red-800" :
                                                risk > 30 ? "bg-yellow-100 text-yellow-800" : "bg-green-100 text-green-800"
                                        )}>
                                            {risk > 60 ? "High Risk" : risk > 30 ? "Medium Risk" : "Low Risk"}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {c.next_hearing_date ? new Date(c.next_hearing_date).toLocaleDateString() : 'None'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center">
                                            <div
                                                className={clsx(
                                                    "h-2.5 w-2.5 rounded-full mr-2",
                                                    risk > 60
                                                        ? "bg-danger animate-pulse"
                                                        : risk > 30
                                                            ? "bg-warning"
                                                            : "bg-success"
                                                )}
                                            />
                                            <span className="text-sm font-medium text-gray-900">{risk}/100</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <Link href={`/cases/${c.id}`} className="text-primary hover:text-primary-light">
                                            View
                                        </Link>
                                    </td>
                                </tr>
                            );
                        })}
                        {cases.length === 0 && (
                            <tr>
                                <td colSpan={6} className="px-6 py-8 text-center text-gray-500 text-sm">
                                    No active cases found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
