import { createClient } from "@/utils/supabase/server";
import { ActiveCasesTable } from "@/components/dashboard/ActiveCasesTable";
import Link from "next/link";
import { Plus } from "lucide-react";

export default async function CasesPage() {
    const supabase = await createClient();

    const { data: cases } = await supabase
        .from("cases")
        .select("*")
        .order("created_at", { ascending: false });

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">All Cases</h1>
                    <p className="text-sm text-gray-500">Manage and track all legal matters.</p>
                </div>
                <Link
                    href="/cases/new"
                    className="flex items-center space-x-2 bg-primary text-white px-4 py-2 rounded-md hover:bg-primary-light transition-colors"
                >
                    <Plus className="h-4 w-4" />
                    <span>New Case</span>
                </Link>
            </div>

            <ActiveCasesTable cases={cases || []} />
        </div>
    );
}
