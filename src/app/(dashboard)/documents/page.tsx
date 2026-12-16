import { createClient } from '@/utils/supabase/server';
import { requireRole } from '@/lib/requireRole';
import { DocumentsTable } from '@/components/documents/DocumentsTable';
import { UploadCloud } from 'lucide-react';
import { DocumentCenterHeader } from '@/components/documents/DocumentCenterHeader';

export const metadata = {
    title: 'Documents - ALOS',
    description: 'Centralized document repository for all cases.',
};

export default async function DocumentsPage() {
    await requireRole(['managing_partner', 'associate', 'paralegal']);
    const supabase = await createClient();

    // Fetch documents with joined case info (Phase 0 Hierarchy)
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

    const formattedDocs = (documents || []).map(doc => ({
        ...doc,
        cases: Array.isArray(doc.cases) ? doc.cases[0] : doc.cases
    }));

    return (
        <div className="h-full flex flex-col space-y-6">
            <DocumentCenterHeader />
            <DocumentsTable initialDocuments={formattedDocs} />
        </div>
    );
}
