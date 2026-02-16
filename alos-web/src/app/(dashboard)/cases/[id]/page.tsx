import { createClient } from "@/utils/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Upload, FileText, AlertTriangle, CheckCircle } from "lucide-react";
import clsx from "clsx";

export default async function CaseDetailsPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const supabase = await createClient();
    const { data: caseData, error } = await supabase
        .from("cases")
        .select("*, employees:primary_lawyer_id(name)")
        .eq("id", id)
        .single();

    if (error || !caseData) {
        notFound();
    }

    const { data: documents } = await supabase
        .from("documents")
        .select("*")
        .eq("case_id", id);

    const { data: recommendations } = await supabase
        .from("recommendations")
        .select("*")
        .eq("case_id", id);

    return (
        <div className="space-y-6">
            {/* Header / Breadcrumb */}
            <div className="flex items-center space-x-4 mb-6">
                <Link href="/dashboard" className="text-gray-500 hover:text-gray-700">
                    <ArrowLeft className="h-5 w-5" />
                </Link>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">{caseData.client_name}</h1>
                    <p className="text-sm text-gray-500 font-mono">Case ID: {caseData.id}</p>
                </div>
                <div className="ml-auto flex space-x-3">
                    <span className={clsx(
                        "px-3 py-1 rounded-full text-sm font-medium",
                        caseData.status === 'active' ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
                    )}>
                        {caseData.status}
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Content: Risk & Details */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Risk Panel */}
                    <div className={clsx(
                        "rounded-lg border p-6 shadow-sm",
                        (caseData.risk_score || 0) > 60 ? "bg-red-50 border-red-200" :
                            (caseData.risk_score || 0) > 30 ? "bg-yellow-50 border-yellow-200" : "bg-green-50 border-green-200"
                    )}>
                        <div className="flex items-start justify-between">
                            <div>
                                <h2 className={clsx(
                                    "text-lg font-semibold",
                                    (caseData.risk_score || 0) > 60 ? "text-red-900" : "text-gray-900"
                                )}>
                                    Risk Assessment
                                </h2>
                                <div className="mt-2 flex items-baseline">
                                    <span className="text-4xl font-bold tracking-tight">
                                        {caseData.risk_score}/100
                                    </span>
                                    <span className="ml-2 text-sm font-medium text-gray-500">
                                        Current Score
                                    </span>
                                </div>
                            </div>
                            <AlertTriangle className={clsx(
                                "h-8 w-8",
                                (caseData.risk_score || 0) > 60 ? "text-red-500" : "text-gray-400"
                            )} />
                        </div>

                        {/* Risk Factors */}
                        <div className="mt-6 space-y-3">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-600">Upcoming Hearing (3 days)</span>
                                <span className="font-medium text-red-600">+30 pts</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-600">Missing Critical Documents</span>
                                <span className="font-medium text-red-600">+25 pts</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-600">Pending Billing</span>
                                <span className="font-medium text-yellow-600">+15 pts</span>
                            </div>
                        </div>
                    </div>

                    {/* Recommendations Section */}
                    <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                            <h3 className="font-medium text-gray-900">AI Recommendations</h3>
                            <span className="bg-primary/10 text-primary text-xs px-2 py-1 rounded-full">
                                {recommendations?.filter(r => r.status === 'pending').length ?? 0} Actions
                            </span>
                        </div>
                        <div className="divide-y divide-gray-100">
                            {recommendations?.map((rec) => (
                                <div key={rec.id} className="p-6 hover:bg-gray-50 transition-colors">
                                    <div className="flex items-start justify-between">
                                        <div className="space-y-1">
                                            <div className="flex items-center space-x-2">
                                                <span className={clsx(
                                                    "w-2 h-2 rounded-full",
                                                    rec.priority === 'critical' ? "bg-red-500" :
                                                        rec.priority === 'high' ? "bg-orange-500" : "bg-blue-500"
                                                )} />
                                                <p className="font-medium text-gray-900">{rec.description}</p>
                                            </div>
                                            <p className="text-sm text-gray-500 pl-4">{rec.ai_reasoning}</p>
                                        </div>
                                        <button className="text-sm text-primary font-medium border border-primary px-3 py-1 rounded hover:bg-primary hover:text-white transition-colors">
                                            Mark Complete
                                        </button>
                                    </div>
                                </div>
                            ))}
                            {(!recommendations || recommendations.length === 0) && (
                                <div className="p-6 text-center text-gray-500 text-sm">
                                    No active recommendations.
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Sidebar: Documents & Info */}
                <div className="space-y-6">
                    {/* Case Info */}
                    <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-6">
                        <h3 className="font-medium text-gray-900 mb-4">Case Details</h3>
                        <dl className="space-y-4 text-sm">
                            <div>
                                <dt className="text-gray-500">Jurisdiction</dt>
                                <dd className="font-medium text-gray-900">{caseData.jurisdiction}</dd>
                            </div>
                            <div>
                                <dt className="text-gray-500">Next Hearing</dt>
                                <dd className="font-medium text-gray-900 text-red-600">
                                    {caseData.next_hearing_date
                                        ? new Date(caseData.next_hearing_date).toLocaleDateString()
                                        : 'Not Scheduled'}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-gray-500">Assigned Lawyer</dt>
                                <dd className="font-medium text-gray-900">
                                    {(caseData.employees as { name: string } | null)?.name || 'Unassigned'}
                                </dd>
                            </div>
                        </dl>
                    </div>

                    {/* Documents */}
                    <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                            <h3 className="font-medium text-gray-900">Documents</h3>
                            <button className="text-primary hover:text-primary-light">
                                <Upload className="h-4 w-4" />
                            </button>
                        </div>
                        <div className="divide-y divide-gray-100">
                            {documents?.map((doc) => (
                                <div key={doc.id} className="p-4 flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                        <FileText className="h-5 w-5 text-gray-400" />
                                        <div>
                                            <p className="text-sm font-medium text-gray-900 truncate max-w-[150px]">
                                                {doc.file_name}
                                            </p>
                                            <p className="text-xs text-gray-500 capitalize">{doc.doc_type}</p>
                                        </div>
                                    </div>
                                    {doc.status === 'uploaded' ? (
                                        <CheckCircle className="h-4 w-4 text-green-500" />
                                    ) : (
                                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                                            Missing
                                        </span>
                                    )}
                                </div>
                            ))}
                            {(!documents || documents.length === 0) && (
                                <div className="p-4 text-center text-gray-500 text-sm">
                                    No documents found.
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
