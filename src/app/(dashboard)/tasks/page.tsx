import { createClient } from "@/utils/supabase/server";
import { requireRole } from "@/lib/requireRole";
import { TasksBoard, type TaskItem } from "@/components/tasks/TasksBoard";

export const metadata = {
    title: "Tasks - ALOS",
    description: "Operational task queue and litigation action items.",
};

export default async function TasksPage() {
    await requireRole(["paralegal", "managing_partner"]);
    const supabase = await createClient();

    const { data: tasks } = await supabase
        .from("tasks")
        .select("id, title, status, case_id, assigned_to_id, created_at, cases(client_name)")
        .order("created_at", { ascending: false });

    const { data: cases } = await supabase
        .from("cases")
        .select("id, client_name")
        .eq("status", "active")
        .order("client_name");

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Operational Tasks</h1>
                <p className="text-sm text-gray-500">
                    Track paralegal action items, court prep steps, and automated deadline tasks.
                </p>
            </div>

            <TasksBoard
                initialTasks={(tasks || []) as unknown as TaskItem[]}
                cases={cases || []}
            />
        </div>
    );
}
