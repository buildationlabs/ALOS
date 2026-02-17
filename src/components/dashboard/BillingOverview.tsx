"use client";

import { createClient } from "@/utils/supabase/client";
import { useEffect, useState } from "react";
import { Loader2, DollarSign, FileText, CheckCircle, Clock } from "lucide-react";
import clsx from "clsx";

type BillingRecord = {
    id: string;
    client_name: string;
    case_type: string;
    billing_status: "paid" | "pending" | "overdue";
    billing_amount: number;
    created_at: string;
    primary_lawyer_name: string;
};

export function BillingOverview() {
    const [records, setRecords] = useState<BillingRecord[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchBilling() {
            const supabase = createClient();
            const { data } = await supabase
                .from("case_billing_summary")
                .select("*")
                .order("created_at", { ascending: false })
                .limit(10);

            if (data) setRecords(data as BillingRecord[]);
            setLoading(false);
        }
        fetchBilling();
    }, []);

    if (loading) {
        return (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    const totalRevenue = records.reduce((sum, r) => sum + (r.billing_amount || 0), 0);
    const pendingCount = records.filter((r) => r.billing_status === "pending").length;

    return (
        <div className="space-y-6">
            {/* Financial Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white rounded-lg p-5 border border-gray-200 shadow-sm flex items-center">
                    <div className="p-3 rounded-full bg-green-100 text-green-600 mr-4">
                        <DollarSign className="h-6 w-6" />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-gray-500">Total Invoiced</p>
                        <p className="text-2xl font-bold text-gray-900">
                            ${totalRevenue.toLocaleString()}
                        </p>
                    </div>
                </div>
                <div className="bg-white rounded-lg p-5 border border-gray-200 shadow-sm flex items-center">
                    <div className="p-3 rounded-full bg-yellow-100 text-yellow-600 mr-4">
                        <Clock className="h-6 w-6" />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-gray-500">Pending Invoices</p>
                        <p className="text-2xl font-bold text-gray-900">{pendingCount}</p>
                    </div>
                </div>
                <div className="bg-white rounded-lg p-5 border border-gray-200 shadow-sm flex items-center">
                    <div className="p-3 rounded-full bg-blue-100 text-blue-600 mr-4">
                        <FileText className="h-6 w-6" />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-gray-500">Active Records</p>
                        <p className="text-2xl font-bold text-gray-900">{records.length}</p>
                    </div>
                </div>
            </div>

            {/* Recent Billing Table */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                    <h3 className="text-lg font-medium text-gray-900">Recent Invoices</h3>
                    <button className="text-sm text-primary hover:text-primary-dark font-medium">
                        View All
                    </button>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Client
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Amount
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Status
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Lawyer
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Date
                                </th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {records.map((record) => (
                                <tr key={record.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-medium text-gray-900">
                                            {record.client_name}
                                        </div>
                                        <div className="text-xs text-gray-500">
                                            {record.case_type}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm text-gray-900">
                                            ${record.billing_amount?.toLocaleString() || "0.00"}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span
                                            className={clsx(
                                                "px-2 inline-flex text-xs leading-5 font-semibold rounded-full",
                                                {
                                                    "bg-green-100 text-green-800":
                                                        record.billing_status === "paid",
                                                    "bg-yellow-100 text-yellow-800":
                                                        record.billing_status === "pending",
                                                    "bg-red-100 text-red-800":
                                                        record.billing_status === "overdue",
                                                }
                                            )}
                                        >
                                            {record.billing_status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {record.primary_lawyer_name || "Unassigned"}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {new Date(record.created_at).toLocaleDateString()}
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
