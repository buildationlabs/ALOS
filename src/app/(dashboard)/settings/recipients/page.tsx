import { RecipientManagement } from "@/components/dashboard/RecipientManagement";

export default function RecipientsPage() {
    return (
        <div className="p-8 max-w-5xl mx-auto">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">Briefing Settings</h1>
                <p className="text-gray-600 mt-2">
                    Manage your firm's automated briefing distribution. Recipients will receive high-level health summaries and risk alerts via email.
                </p>
            </div>

            <RecipientManagement />
        </div>
    );
}
