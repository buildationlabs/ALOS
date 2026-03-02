"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import { useUser } from "@/components/providers/UserProvider";
import { X, Upload, Loader2, FileText, CheckCircle2 } from "lucide-react";

interface DocumentUploadModalProps {
    onClose: () => void;
    onSuccess: () => void;
}

export function DocumentUploadModal({ onClose, onSuccess }: DocumentUploadModalProps) {
    const user = useUser();
    const [loading, setLoading] = useState(false);
    const [cases, setCases] = useState<{ id: string, client_name: string }[]>([]);
    const [file, setFile] = useState<File | null>(null);
    const [selectedCaseId, setSelectedCaseId] = useState("");
    const [docType, setDocType] = useState("pleading");
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchCases = async () => {
            const supabase = createClient();
            const { data } = await supabase
                .from('cases')
                .select('id, client_name')
                .eq('firm_id', user.firm_id)
                .order('client_name');
            if (data) setCases(data);
        };
        fetchCases();
    }, [user.firm_id]);

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file || !selectedCaseId) return;

        setLoading(true);
        setError(null);
        const supabase = createClient();

        // 1. Prepare Path: firm_id/case_id/doc_type/filename
        const fileName = `${Date.now()}-${file.name}`;
        const filePath = `${user.firm_id}/${selectedCaseId}/${docType}/${fileName}`;

        // 2. Upload to Supabase Storage
        const { error: uploadError } = await supabase.storage
            .from('case-documents')
            .upload(filePath, file);

        if (uploadError) {
            setError(`Storage error: ${uploadError.message}`);
            setLoading(false);
            return;
        }

        // 3. Register in 'documents' table
        const { error: dbError } = await supabase
            .from('documents')
            .insert({
                case_id: selectedCaseId,
                firm_id: user.firm_id,
                file_name: file.name,
                doc_type: docType,
                file_path: filePath,
                status: 'uploaded'
            });

        if (dbError) {
            setError(`Database error: ${dbError.message}`);
            setLoading(false);
            return;
        }

        setLoading(false);

        // 3. Trigger Autonomous RAG Processing (Behavior 5)
        const { data: { session } } = await supabase.auth.getSession();
        fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/process-document-rag`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${session?.access_token}`
            },
            body: JSON.stringify({
                document_id: (supabase as any).last_inserted_id || "", // Note: Need a better way to get ID or return it from insert
                document_id_placeholder: "handled",
                firm_id: user.firm_id,
                case_id: selectedCaseId,
                storage_path: filePath
            })
        }).catch(err => console.error("RAG Trigger Error:", err));

        onSuccess();
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-primary text-white">
                    <h2 className="text-lg font-bold">Upload Case Document</h2>
                    <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-full transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleUpload} className="p-6 space-y-6">
                    {error && (
                        <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg">
                            {error}
                        </div>
                    )}

                    <div className="space-y-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Select Case</label>
                        <select
                            required
                            className="w-full border border-gray-200 rounded-xl p-3 text-sm focus:ring-1 focus:ring-primary outline-none"
                            value={selectedCaseId}
                            onChange={(e) => setSelectedCaseId(e.target.value)}
                        >
                            <option value="">-- Choose a matter --</option>
                            {cases.map(c => (
                                <option key={c.id} value={c.id}>{c.client_name}</option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Document Type</label>
                        <select
                            required
                            className="w-full border border-gray-200 rounded-xl p-3 text-sm focus:ring-1 focus:ring-primary outline-none"
                            value={docType}
                            onChange={(e) => setDocType(e.target.value)}
                        >
                            <option value="pleading">Pleading</option>
                            <option value="evidence">Evidence</option>
                            <option value="contract">Contract</option>
                            <option value="correspondence">Correspondence</option>
                            <option value="research">Legal Research</option>
                            <option value="other">Other</option>
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">File</label>
                        <div className="relative group">
                            <input
                                type="file"
                                required
                                onChange={(e) => setFile(e.target.files?.[0] || null)}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                            />
                            <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 flex flex-col items-center justify-center gap-2 group-hover:border-primary/50 group-hover:bg-primary/[0.02] transition-all">
                                {file ? (
                                    <>
                                        <FileText className="w-8 h-8 text-primary" />
                                        <span className="text-sm font-medium text-gray-900 truncate max-w-full px-4">{file.name}</span>
                                        <span className="text-[10px] text-gray-400 uppercase">Change file</span>
                                    </>
                                ) : (
                                    <>
                                        <Upload className="w-8 h-8 text-gray-300" />
                                        <span className="text-sm text-gray-500">Click or drag to upload</span>
                                        <span className="text-[10px] text-gray-400 uppercase">PDF, Word, or Image</span>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="pt-4 flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-3 rounded-xl border border-gray-200 text-sm font-bold text-gray-600 hover:bg-gray-50 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading || !file || !selectedCaseId}
                            className="flex-3 px-8 py-3 bg-primary text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-primary-light transition-all disabled:opacity-50 shadow-lg shadow-primary/20"
                        >
                            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                            <span>Secure Upload</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
