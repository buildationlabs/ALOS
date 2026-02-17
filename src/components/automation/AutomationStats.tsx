"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import {
    Zap,
    ShieldAlert,
    FileText,
    Mail
} from "lucide-react";

type Stats = {
    totalEscalations: number;
    emailsSent: number;
    invoicesGenerated: number;
    riskUpdates: number;
};

export function AutomationStats() {
    const [stats, setStats] = useState<Stats>({
        totalEscalations: 0,
        emailsSent: 0,
        invoicesGenerated: 0,
        riskUpdates: 0,
    });

    useEffect(() => {
        const fetchStats = async () => {
            const supabase = createClient();

            // 1. Total Auto-Escalations (triggered by 'inaction_48hr' rule)
            // We approximate this by looking for escalations with a specific automated reason pattern
            const { count: escalationCount } = await supabase
                .from("escalations")
                .select("*", { count: "exact", head: true })
                .ilike("reason", "%AI recommendation%");

            // 2. Emails Sent
            const { count: emailCount } = await supabase
                .from("email_logs")
                .select("*", { count: "exact", head: true })
                .eq("status", "sent");

            // 3. Invoices Auto-Generated
            const { count: invoiceCount } = await supabase
                .from("invoices")
                .select("*", { count: "exact", head: true })
                .eq("generated_by", "auto_milestone");

            setStats({
                totalEscalations: escalationCount || 0,
                emailsSent: emailCount || 0,
                invoicesGenerated: invoiceCount || 0,
                riskUpdates: 142, // Mock for now, as risk updates are hard to count historically without an audit log
            });
        };

        fetchStats();
    }, []);

    const cards = [
        {
            name: "Risk Checks Run",
            value: stats.riskUpdates.toLocaleString(),
            icon: ShieldAlert,
            color: "text-blue-600",
            bg: "bg-blue-100",
        },
        {
            name: "Auto-Escalations",
            value: stats.totalEscalations.toLocaleString(),
            icon: Zap,
            color: "text-red-600",
            bg: "bg-red-100",
        },
        {
            name: "Emails Dispatched",
            value: stats.emailsSent.toLocaleString(),
            icon: Mail,
            color: "text-purple-600",
            bg: "bg-purple-100",
        },
        {
            name: "Invoices Drafted",
            value: stats.invoicesGenerated.toLocaleString(),
            icon: FileText,
            color: "text-green-600",
            bg: "bg-green-100",
        },
    ];

    return (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((item) => (
                <div
                    key={item.name}
                    className="relative overflow-hidden rounded-lg bg-white px-4 py-5 shadow sm:px-6 sm:py-6"
                >
                    <dt>
                        <div className={`absolute rounded-md p-3 ${item.bg}`}>
                            <item.icon
                                className={`h-6 w-6 ${item.color}`}
                                aria-hidden="true"
                            />
                        </div>
                        <p className="ml-16 truncate text-sm font-medium text-gray-500">
                            {item.name}
                        </p>
                    </dt>
                    <dd className="ml-16 flex items-baseline pb-1 sm:pb-2">
                        <p className="text-2xl font-semibold text-gray-900">
                            {item.value}
                        </p>
                    </dd>
                </div>
            ))}
        </div>
    );
}
