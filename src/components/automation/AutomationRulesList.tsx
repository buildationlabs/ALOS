"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import {
    ToggleLeft,
    ToggleRight,
    Power
} from "lucide-react";
import clsx from "clsx";

type AutomationRule = {
    id: string;
    name: string;
    description: string;
    trigger_type: string;
    action_type: string;
    is_active: boolean;
};

export function AutomationRulesList() {
    const [rules, setRules] = useState<AutomationRule[]>([]);

    useEffect(() => {
        const fetchRules = async () => {
            const supabase = createClient();
            const { data } = await supabase
                .from("automation_rules")
                .select("*")
                .order("name");

            if (data) setRules(data as AutomationRule[]);
        };

        fetchRules();
    }, []);

    const toggleRule = async (id: string, currentStatus: boolean) => {
        const supabase = createClient();
        const { error } = await supabase
            .from("automation_rules")
            .update({ is_active: !currentStatus })
            .eq("id", id);

        if (!error) {
            setRules(rules.map(r => r.id === id ? { ...r, is_active: !currentStatus } : r));
        }
    };

    return (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
                    <Power className="h-4 w-4 text-gray-600" />
                    Automation Rules Dashboard
                </h3>
            </div>

            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Rule Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">
                            Workflow Type
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Status
                        </th>
                        <th className="px-6 py-3 text-right">
                            <span className="sr-only">Actions</span>
                        </th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {rules.length === 0 ? (
                        <tr>
                            <td colSpan={4} className="px-6 py-8 text-center text-gray-500 text-sm italic">
                                No automation rules configured. Database may need seeding.
                            </td>
                        </tr>
                    ) : (
                        rules.map((rule) => (
                            <tr key={rule.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="text-sm font-medium text-gray-900">{rule.name}</div>
                                    <div className="text-xs text-gray-500">{rule.description}</div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 hidden md:table-cell">
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                                        {rule.trigger_type} → {rule.action_type}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span
                                        className={clsx(
                                            "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                                            rule.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
                                        )}
                                    >
                                        {rule.is_active ? "Active" : "Disabled"}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    <button
                                        onClick={() => toggleRule(rule.id, rule.is_active)}
                                        className="text-gray-400 hover:text-primary transition-colors focus:outline-none"
                                    >
                                        {rule.is_active ? (
                                            <ToggleRight className="h-6 w-6 text-green-500" />
                                        ) : (
                                            <ToggleLeft className="h-6 w-6 text-gray-300" />
                                        )}
                                    </button>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}
