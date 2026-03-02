"use client";

import { useState } from "react";
import { UploadCloud } from "lucide-react";
import { DocumentUploadModal } from "./DocumentUploadModal";
import { useRouter } from "next/navigation";

export function DocumentCenterHeader() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const router = useRouter();

    return (
        <>
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Document Center</h1>
                    <p className="text-sm text-gray-500">Manage, review, and organize case files.</p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-md hover:bg-primary-light shadow-sm transition-all"
                    >
                        <UploadCloud className="w-4 h-4" />
                        <span>Upload File</span>
                    </button>
                </div>
            </div>

            {isModalOpen && (
                <DocumentUploadModal
                    onClose={() => setIsModalOpen(false)}
                    onSuccess={() => {
                        router.refresh();
                    }}
                />
            )}
        </>
    );
}
