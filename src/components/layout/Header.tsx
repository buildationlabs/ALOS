"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Briefcase, CheckSquare, FileText, Loader2, Search, User } from "lucide-react";
import { useUser } from "@/components/providers/UserProvider";
import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/utils/supabase/client";

const roleBadgeColors: Record<string, string> = {
    managing_partner: "bg-slate-900 text-white",
    associate: "bg-slate-200 text-slate-800",
    paralegal: "bg-slate-100 text-slate-700 border border-slate-200",
    admin: "bg-slate-800 text-slate-100",
};

const roleLabels: Record<string, string> = {
    managing_partner: "Managing Partner",
    associate: "Associate",
    paralegal: "Paralegal",
    admin: "Admin",
};

interface SearchResultItem {
    id: string;
    category: "case" | "document" | "person" | "task";
    title: string;
    subtitle: string;
    href: string;
}

export function Header() {
    const user = useUser();
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState("");
    const [searching, setSearching] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
    const searchBoxRef = useRef<HTMLDivElement>(null);

    const [unreadCount, setUnreadCount] = useState(0);
    const [showNotifications, setShowNotifications] = useState(false);
    const [notifications, setNotifications] = useState<
        { id: string; message: string; severity: string; created_at: string; is_read: boolean }[]
    >([]);

    const badgeColor = roleBadgeColors[user.role] || "bg-gray-100 text-gray-700";

    useEffect(() => {
        async function fetchNotifications() {
            const supabase = createClient();
            const { data, count } = await supabase
                .from("escalation_notifications")
                .select("*", { count: "exact" })
                .eq("is_read", false)
                .order("created_at", { ascending: false })
                .limit(10);

            if (data) setNotifications(data);
            if (count !== null) setUnreadCount(count);
        }

        if (user.role === "managing_partner" || user.role === "associate") {
            fetchNotifications();
        }
    }, [user.role]);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
                setSearchOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        const trimmed = searchQuery.trim();
        if (!trimmed) {
            setSearchResults([]);
            setSearching(false);
            return;
        }

        const timer = setTimeout(async () => {
            setSearching(true);
            try {
                const supabase = createClient();
                const safe = trimmed.replace(/[,()]/g, "");

                const [casesRes, docsRes, peopleRes, tasksRes] = await Promise.all([
                    supabase
                        .from("cases")
                        .select("id, client_name, case_type, jurisdiction, status, opposing_counsel, adverse_party")
                        .or(
                            `client_name.ilike.%${safe}%,jurisdiction.ilike.%${safe}%,opposing_counsel.ilike.%${safe}%,adverse_party.ilike.%${safe}%`
                        )
                        .limit(5),
                    supabase
                        .from("documents")
                        .select("id, file_name, doc_type, status")
                        .or(`file_name.ilike.%${safe}%,doc_type.ilike.%${safe}%`)
                        .limit(4),
                    supabase
                        .from("profiles")
                        .select("id, full_name, name, email, role")
                        .or(`full_name.ilike.%${safe}%,name.ilike.%${safe}%,email.ilike.%${safe}%`)
                        .limit(4),
                    supabase
                        .from("tasks")
                        .select("id, title, status")
                        .ilike("title", `%${safe}%`)
                        .limit(4),
                ]);

                const items: SearchResultItem[] = [];

                for (const c of casesRes.data ?? []) {
                    items.push({
                        id: `case-${c.id}`,
                        category: "case",
                        title: c.client_name,
                        subtitle: [c.case_type, c.jurisdiction, c.status].filter(Boolean).join(" • "),
                        href: `/cases/${c.id}`,
                    });
                }

                for (const d of docsRes.data ?? []) {
                    items.push({
                        id: `doc-${d.id}`,
                        category: "document",
                        title: d.file_name,
                        subtitle: [d.doc_type, d.status].filter(Boolean).join(" • "),
                        href: "/documents",
                    });
                }

                for (const p of peopleRes.data ?? []) {
                    items.push({
                        id: `person-${p.id}`,
                        category: "person",
                        title: p.full_name || p.name || p.email || "Team Member",
                        subtitle: [roleLabels[p.role] || p.role, p.email].filter(Boolean).join(" • "),
                        href: user.role === "managing_partner" || user.role === "admin" ? "/settings/team" : "/settings",
                    });
                }

                for (const t of tasksRes.data ?? []) {
                    items.push({
                        id: `task-${t.id}`,
                        category: "task",
                        title: t.title,
                        subtitle: `Task • ${t.status}`,
                        href: "/tasks",
                    });
                }

                setSearchResults(items);
                setSearchOpen(true);
            } finally {
                setSearching(false);
            }
        }, 250);

        return () => clearTimeout(timer);
    }, [searchQuery, user.role]);

    const markAsRead = async (id: string) => {
        const supabase = createClient();
        await supabase
            .from("escalation_notifications")
            .update({ is_read: true, read_at: new Date().toISOString() })
            .eq("id", id);

        setNotifications((prev) =>
            prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = searchQuery.trim();
        if (!trimmed) return;
        setSearchOpen(false);
        router.push(`/cases?q=${encodeURIComponent(trimmed)}`);
    };

    const categoryIcon = (category: SearchResultItem["category"]) => {
        switch (category) {
            case "case":
                return <Briefcase className="h-4 w-4 text-primary" />;
            case "document":
                return <FileText className="h-4 w-4 text-slate-600" />;
            case "person":
                return <User className="h-4 w-4 text-slate-700" />;
            case "task":
                return <CheckSquare className="h-4 w-4 text-slate-600" />;
        }
    };

    return (
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-8 sticky top-0 z-20">
            {/* Live Global Search Bar */}
            <div ref={searchBoxRef} className="w-full max-w-lg relative hidden md:block">
                <form onSubmit={handleSearchSubmit}>
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        {searching ? (
                            <Loader2 className="h-4 w-4 text-gray-400 animate-spin" />
                        ) : (
                            <Search className="h-4 w-4 text-gray-400" />
                        )}
                    </div>
                    <input
                        type="text"
                        value={searchQuery}
                        onFocus={() => {
                            if (searchQuery.trim()) setSearchOpen(true);
                        }}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="block w-full pl-10 pr-3 py-2 border border-gray-200 rounded-md leading-5 bg-gray-50 placeholder-gray-400 focus:outline-none focus:bg-white focus:ring-1 focus:ring-primary focus:border-primary sm:text-sm transition duration-150 ease-in-out"
                        placeholder="Search cases, clients, people, or documents..."
                    />
                </form>

                {searchOpen && searchQuery.trim() && (
                    <div className="absolute left-0 right-0 mt-1.5 bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden z-30 max-h-80 overflow-y-auto">
                        {searching && searchResults.length === 0 ? (
                            <div className="p-4 text-xs text-gray-400 text-center">Searching...</div>
                        ) : searchResults.length === 0 ? (
                            <div className="p-4 text-xs text-gray-500 text-center">
                                No matching cases, documents, people, or tasks found.
                            </div>
                        ) : (
                            <ul className="divide-y divide-gray-100">
                                {searchResults.map((item) => (
                                    <li key={item.id}>
                                        <Link
                                            href={item.href}
                                            onClick={() => setSearchOpen(false)}
                                            className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors"
                                        >
                                            <div className="p-1.5 rounded-lg bg-gray-100 flex-shrink-0">
                                                {categoryIcon(item.category)}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-medium text-gray-900 truncate">
                                                    {item.title}
                                                </p>
                                                <p className="text-xs text-gray-500 truncate capitalize">
                                                    {item.subtitle}
                                                </p>
                                            </div>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </div>

            {/* Right Actions */}
            <div className="flex items-center space-x-4 ml-auto">
                {/* Escalation Notification Bell */}
                {(user.role === "managing_partner" || user.role === "associate") && (
                    <div className="relative">
                        <button
                            onClick={() => setShowNotifications(!showNotifications)}
                            className="relative p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 focus:outline-none transition-colors"
                        >
                            <Bell className="h-5 w-5" />
                            {unreadCount > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center h-4 w-4 rounded-full bg-red-500 text-white text-[10px] font-bold ring-2 ring-white">
                                    {unreadCount > 9 ? "9+" : unreadCount}
                                </span>
                            )}
                        </button>

                        {showNotifications && (
                            <>
                                <div
                                    className="fixed inset-0 z-10"
                                    onClick={() => setShowNotifications(false)}
                                />
                                <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-xl border border-gray-200 z-20 max-h-96 overflow-y-auto">
                                    <div className="p-3 border-b border-gray-100 flex items-center justify-between">
                                        <h3 className="text-sm font-semibold text-gray-900">
                                            Escalation Alerts
                                        </h3>
                                        {unreadCount > 0 && (
                                            <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium">
                                                {unreadCount} unread
                                            </span>
                                        )}
                                    </div>
                                    {notifications.length === 0 ? (
                                        <div className="p-6 text-center text-sm text-gray-400">
                                            No escalation alerts
                                        </div>
                                    ) : (
                                        notifications.map((n) => (
                                            <div
                                                key={n.id}
                                                className={clsx(
                                                    "p-3 border-b border-gray-50 hover:bg-gray-50 transition-colors cursor-pointer",
                                                    !n.is_read && "bg-slate-50"
                                                )}
                                                onClick={() => !n.is_read && markAsRead(n.id)}
                                            >
                                                <div className="flex items-start gap-2">
                                                    <span
                                                        className={clsx(
                                                            "mt-1 h-2 w-2 rounded-full flex-shrink-0",
                                                            n.severity === "critical" ? "bg-red-500" : "bg-yellow-500"
                                                        )}
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="text-sm text-gray-700 leading-snug">
                                                            {n.message}
                                                        </p>
                                                        <p className="text-xs text-gray-400 mt-1">
                                                            {new Date(n.created_at).toLocaleString()}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                )}

                <Link href="/settings" className="flex items-center hover:bg-gray-50 p-1.5 rounded-lg transition-colors group">
                    {user.avatar_url ? (
                        <img
                            src={user.avatar_url}
                            alt={user.name}
                            className="h-8 w-8 rounded-full object-cover border border-gray-200"
                        />
                    ) : (
                        <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-white font-medium text-sm group-hover:bg-primary-light transition-colors">
                            {user.name.charAt(0)}
                        </div>
                    )}
                    <div className="ml-3 hidden md:block">
                        <p className="text-sm font-medium text-gray-700 group-hover:text-primary transition-colors">{user.name}</p>
                        <span
                            className={clsx(
                                "inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wide",
                                badgeColor
                            )}
                        >
                            {roleLabels[user.role]}
                        </span>
                    </div>
                </Link>
            </div>
        </header>
    );
}
