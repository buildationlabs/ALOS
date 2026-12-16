import { requireRole } from "@/lib/requireRole";
import { RecipientManagement } from "@/components/dashboard/RecipientManagement";

export default async function RecipientsPage() {
    await requireRole(["managing_partner", "admin"]);

    return (
        <div className="p-8 max-w-5xl mx-auto">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">Briefing Settings</h1>
                <p className="text-gray-600 mt-2">
                    Manage your firm&apos;s automated briefing distribution. Recipients will receive high-level health summaries and risk alerts via email.
                </p>
            </div>

            <RecipientManagement />
        </div>
    );
}
