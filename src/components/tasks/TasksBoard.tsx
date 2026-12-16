"use client";

import { useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { useUser } from "@/components/providers/UserProvider";
import { CheckCircle2, Circle, Plus, Loader2, ClipboardList, Briefcase } from "lucide-react";
import clsx from "clsx";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";

export interface TaskItem {
    id: string;
    title: string;
    status: string;
    case_id: string;
    assigned_to_id: string | null;
    created_at: string;
    cases?: { client_name: string } | null;
}

interface TasksBoardProps {
    initialTasks: TaskItem[];
    cases: { id: string; client_name: string }[];
}

export function TasksBoard({ initialTasks, cases }: TasksBoardProps) {
    const user = useUser();
    const [tasks, setTasks] = useState<TaskItem[]>(initialTasks);
    const [filter, setFilter] = useState<"all" | "todo" | "done">("all");
    const [newTitle, setNewTitle] = useState("");
    const [selectedCaseId, setSelectedCaseId] = useState(cases[0]?.id || "");
    const [creating, setCreating] = useState(false);
    const [togglingId, setTogglingId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleCreateTask = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim() || !selectedCaseId) return;

        setCreating(true);
        setError(null);
        const supabase = createClient();

        const { data, error: insertError } = await supabase
            .from("tasks")
            .insert({
                title: newTitle.trim(),
                case_id: selectedCaseId,
                firm_id: user.firm_id,
                assigned_to_id: user.id,
                status: "todo",
            })
            .select("id, title, status, case_id, assigned_to_id, created_at, cases(client_name)")
            .single();

        if (insertError) {
            setError(getFriendlyErrorMessage(insertError));
        } else if (data) {
            setTasks((prev) => [data as unknown as TaskItem, ...prev]);
            setNewTitle("");
        }

        setCreating(false);
    };

    const handleToggleStatus = async (task: TaskItem) => {
        const nextStatus = task.status === "done" ? "todo" : "done";
        setTogglingId(task.id);

        const supabase = createClient();
        const { error: updateError } = await supabase
            .from("tasks")
            .update({ status: nextStatus })
            .eq("id", task.id);

        if (!updateError) {
            setTasks((prev) =>
                prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t))
            );
        }
        setTogglingId(null);
    };

    const filteredTasks = tasks.filter((t) => {
        if (filter === "todo") return t.status !== "done";
        if (filter === "done") return t.status === "done";
        return true;
    });

    const todoCount = tasks.filter((t) => t.status !== "done").length;
    const doneCount = tasks.filter((t) => t.status === "done").length;

    return (
        <div className="space-y-6">
            {/* Add Task Form */}
            <form
                onSubmit={handleCreateTask}
                className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex flex-col md:flex-row gap-3"
            >
                <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Add a legal task (e.g., Draft motion to compel, verify exhibits)..."
                    className="flex-1 rounded-lg border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/30"
                    required
                />
                <select
                    value={selectedCaseId}
                    onChange={(e) => setSelectedCaseId(e.target.value)}
                    className="rounded-lg border border-gray-200 px-3.5 py-2.5 text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 md:w-64"
                    required
                >
                    {cases.length === 0 ? (
                        <option value="">No active cases available</option>
                    ) : (
                        cases.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.client_name}
                            </option>
                        ))
                    )}
                </select>
                <button
                    type="submit"
                    disabled={creating || cases.length === 0}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-light transition-colors disabled:opacity-50"
                >
                    {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    <span>Add Task</span>
                </button>
            </form>

            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {/* Filter Tabs */}
            <div className="flex items-center gap-2">
                {[
                    { key: "all", label: `All (${tasks.length})` },
                    { key: "todo", label: `To Do (${todoCount})` },
                    { key: "done", label: `Completed (${doneCount})` },
                ].map((tab) => (
                    <button
                        key={tab.key}
                        onClick={() => setFilter(tab.key as "all" | "todo" | "done")}
                        className={clsx(
                            "px-4 py-1.5 rounded-full text-xs font-semibold transition-colors",
                            filter === tab.key
                                ? "bg-primary text-white"
                                : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                        )}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Tasks List */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm divide-y divide-gray-100">
                {filteredTasks.length === 0 ? (
                    <div className="p-12 text-center">
                        <ClipboardList className="h-10 w-10 text-gray-300 mx-auto mb-3" />
                        <p className="text-sm font-medium text-gray-900">No tasks in this view</p>
                        <p className="text-xs text-gray-500 mt-1">
                            Create a task above or wait for autonomous deadline alerts to generate action items.
                        </p>
                    </div>
                ) : (
                    filteredTasks.map((task) => {
                        const isDone = task.status === "done";
                        return (
                            <div
                                key={task.id}
                                className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-gray-50 transition-colors"
                            >
                                <div className="flex items-start gap-3 min-w-0">
                                    <button
                                        onClick={() => handleToggleStatus(task)}
                                        disabled={togglingId === task.id}
                                        className="mt-0.5 text-gray-400 hover:text-primary transition-colors disabled:opacity-50"
                                        aria-label={isDone ? "Mark task as to do" : "Mark task as complete"}
                                    >
                                        {isDone ? (
                                            <CheckCircle2 className="h-5 w-5 text-green-600" />
                                        ) : (
                                            <Circle className="h-5 w-5" />
                                        )}
                                    </button>
                                    <div className="min-w-0">
                                        <p
                                            className={clsx(
                                                "text-sm font-medium",
                                                isDone ? "line-through text-gray-400" : "text-gray-900"
                                            )}
                                        >
                                            {task.title}
                                        </p>
                                        <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                                            {task.cases?.client_name && (
                                                <Link
                                                    href={`/cases/${task.case_id}`}
                                                    className="inline-flex items-center gap-1 text-primary hover:underline"
                                                >
                                                    <Briefcase className="h-3 w-3" />
                                                    {task.cases.client_name}
                                                </Link>
                                            )}
                                            <span>
                                                Added {formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <span
                                    className={clsx(
                                        "px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wide shrink-0",
                                        isDone
                                            ? "bg-green-100 text-green-700"
                                            : "bg-amber-100 text-amber-700"
                                    )}
                                >
                                    {isDone ? "Done" : "To Do"}
                                </span>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
