"use client";

import { useState } from "react";
import { format } from "date-fns";
import { FileText, Download, Eye, Search, Filter, MoreHorizontal } from "lucide-react";
import Link from "next/link";
import clsx from "clsx";

type DocumentRow = {
    id: string;
    file_name: string;
    doc_type: string;
    status: 'pending' | 'uploaded' | 'verified';
    uploaded_at: string | null;
    filepath?: string | null;
    cases?: {
        id: string;
        client_name: string;
    } | null;
};

interface DocumentsTableProps {
    initialDocuments: DocumentRow[];
}

export function DocumentsTable({ initialDocuments }: DocumentsTableProps) {
    const [search, setSearch] = useState("");
    const [filterType, setFilterType] = useState<string>("all");

    // Filter Logic
    const filteredDocs = initialDocuments.filter((doc) => {
        const matchesSearch =
            doc.file_name.toLowerCase().includes(search.toLowerCase()) ||
            doc.cases?.client_name.toLowerCase().includes(search.toLowerCase()) ||
            doc.doc_type.toLowerCase().includes(search.toLowerCase());

        const matchesType = filterType === "all" || doc.doc_type === filterType;

        return matchesSearch && matchesType;
    });

    return (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col h-full">
            {/* Toolbar */}
            <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-4 items-center justify-between">
                <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search documents..."
                        className="pl-9 pr-4 py-2 w-full text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                    <Filter className="w-4 h-4 text-gray-500" />
                    <select
                        className="text-sm border-none bg-transparent focus:ring-0 text-gray-600 font-medium cursor-pointer"
                        value={filterType}
                        onChange={(e) => setFilterType(e.target.value)}
                    >
                        <option value="all">All Types</option>
                        <option value="contract">Contracts</option>
                        <option value="filing">Correct filings</option>
                        <option value="pleading">Pleadings</option>
                        <option value="evidence">Evidence</option>
                        <option value="other">Other</option>
                    </select>
                </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto flex-1">
                <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-200">
                        <tr>
                            <th className="px-6 py-3">Name</th>
                            <th className="px-6 py-3">Case</th>
                            <th className="px-6 py-3">Type</th>
                            <th className="px-6 py-3">Date</th>
                            <th className="px-6 py-3">Status</th>
                            <th className="px-6 py-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {filteredDocs.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                                    No documents found matching your filters.
                                </td>
                            </tr>
                        ) : (
                            filteredDocs.map((doc) => (
                                <tr key={doc.id} className="hover:bg-gray-50 transition-colors group">
                                    <td className="px-6 py-3 font-medium text-gray-900 flex items-center gap-3">
                                        <div className="p-2 bg-primary/5 rounded text-primary">
                                            <FileText className="w-4 h-4" />
                                        </div>
                                        <div className="truncate max-w-[200px]" title={doc.file_name}>
                                            {doc.file_name}
                                        </div>
                                    </td>
                                    <td className="px-6 py-3 text-gray-500">
                                        {doc.cases ? (
                                            <Link href={`/cases/${doc.cases.id}`} className="hover:text-primary hover:underline">
                                                {doc.cases.client_name}
                                            </Link>
                                        ) : (
                                            <span className="italic text-gray-400">Unassigned</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-3">
                                        <span className="capitalize px-2 py-1 bg-gray-100 rounded text-xs text-gray-600">
                                            {doc.doc_type}
                                        </span>
                                    </td>
                                    <td className="px-6 py-3 text-gray-500 tabular-nums">
                                        {doc.uploaded_at ? format(new Date(doc.uploaded_at), "MMM d, yyyy") : '-'}
                                    </td>
                                    <td className="px-6 py-3">
                                        <span className={clsx(
                                            "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize",
                                            doc.status === 'uploaded' ? "bg-green-100 text-green-800" :
                                                doc.status === 'verified' ? "bg-blue-100 text-blue-800" :
                                                    "bg-yellow-100 text-yellow-800"
                                        )}>
                                            {doc.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-3 text-right">
                                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button className="p-1 hover:bg-gray-200 rounded text-gray-600" title="Preview">
                                                <Eye className="w-4 h-4" />
                                            </button>
                                            <button className="p-1 hover:bg-gray-200 rounded text-gray-600" title="Download">
                                                <Download className="w-4 h-4" />
                                            </button>
                                            <button className="p-1 hover:bg-gray-200 rounded text-gray-600">
                                                <MoreHorizontal className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Simple Pagination/Footer */}
            <div className="p-4 border-t border-gray-100 text-xs text-gray-500 flex justify-between">
                <span>Showing {filteredDocs.length} of {initialDocuments.length} documents</span>
                <div className="flex gap-2">
                    <button className="hover:text-primary disabled:opacity-50" disabled>Previous</button>
                    <button className="hover:text-primary disabled:opacity-50" disabled>Next</button>
                </div>
            </div>
        </div>
    );
}
