import { createClient } from '@/utils/supabase/server';
import { DocumentsTable } from '@/components/documents/DocumentsTable';
import { UploadCloud } from 'lucide-react';

export const metadata = {
    title: 'Documents - ALOS',
    description: 'Centralized document repository for all cases.',
};

export default async function DocumentsPage() {
    const supabase = await createClient();

    // Fetch documents with joined case info
    const { data: documents, error } = await supabase
        .from('documents')
        .select(`
            id,
            file_name,
            doc_type,
            status,
            uploaded_at,
            file_path,
            cases (
                id,
                client_name
            )
        `)
        .order('uploaded_at', { ascending: false });

    if (error) {
        console.error("Error fetching documents:", error);
    }

    // Transform logic to match component props if needed (handling array vs object)
    // Supabase returns single object for foreign key if relationship is 1:1 or N:1
    const formattedDocs = (documents || []).map(doc => ({
        ...doc,
        // Ensure 'cases' is treated as single object (or null)
        cases: Array.isArray(doc.cases) ? doc.cases[0] : doc.cases
    }));

    return (
        <div className="h-full flex flex-col space-y-6">
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Document Center</h1>
                    <p className="text-sm text-gray-500">Manage, review, and organize case files.</p>
                </div>
                <div className="flex items-center gap-2">
                    <button className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-md hover:bg-primary-light shadow-sm transition-all">
                        <UploadCloud className="w-4 h-4" />
                        <span>Upload File</span>
                    </button>
                </div>
            </div>

            <DocumentsTable initialDocuments={formattedDocs} />
        </div>
    );
}
