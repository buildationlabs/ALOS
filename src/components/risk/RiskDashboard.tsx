"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { AlertTriangle, TrendingUp, CheckCircle, ArrowRight } from "lucide-react";
import Link from "next/link";
import clsx from "clsx";

interface RiskStats {
    high: number;
    medium: number;
    low: number;
    total: number;
}

interface RiskyCase {
    id: string;
    client_name: string;
    risk_score: number;
    trend?: 'up' | 'down' | 'stable';
}

interface Recommendation {
    id: string;
    description: string;
    priority: 'high' | 'medium' | 'low' | 'critical';
    case_name: string;
    case_id: string;
}

interface RiskDashboardProps {
    stats: RiskStats;
    riskyCases: RiskyCase[];
    recommendations: Recommendation[];
}

const COLORS = ['#ef4444', '#eab308', '#22c55e']; // Red, Yellow, Green

export function RiskDashboard({ stats, riskyCases, recommendations }: RiskDashboardProps) {
    const data = [
        { name: 'High Risk', value: stats.high },
        { name: 'Medium Risk', value: stats.medium },
        { name: 'Low Risk', value: stats.low },
    ];

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 1. Risk Overview Chart */}
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 lg:col-span-1 flex flex-col items-center justify-center">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 w-full text-left">Risk Distribution</h3>
                <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={data}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={80}
                                paddingAngle={5}
                                dataKey="value"
                            >
                                {data.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip />
                            <Legend verticalAlign="bottom" height={36} />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
                <div className="mt-4 text-center">
                    <p className="text-3xl font-bold text-gray-900">{stats.total}</p>
                    <p className="text-sm text-gray-500">Total Active Cases</p>
                </div>
            </div>

            {/* 2. Top Risky Cases */}
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 lg:col-span-1">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">Highest Risk Cases</h3>
                    <TrendingUp className="w-5 h-5 text-red-500" />
                </div>
                <div className="space-y-4">
                    {riskyCases.length === 0 ? (
                        <p className="text-gray-500 text-sm">No high risk cases detected.</p>
                    ) : (
                        riskyCases.map((c) => (
                            <Link key={c.id} href={`/cases/${c.id}`} className="block group">
                                <div className="flex items-center justify-between p-3 rounded-md hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100">
                                    <div>
                                        <p className="font-medium text-gray-900 group-hover:text-primary transition-colors">{c.client_name}</p>
                                        <p className="text-xs text-gray-500">Score: {c.risk_score}/100</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="w-16 bg-gray-200 rounded-full h-1.5 overflow-hidden">
                                            <div
                                                className="bg-red-500 h-1.5 rounded-full transition-all duration-500"
                                                style={{ width: `${c.risk_score}%` }}
                                            />
                                        </div>
                                        <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-primary transition-colors" />
                                    </div>
                                </div>
                            </Link>
                        ))
                    )}
                </div>
                <button className="w-full mt-6 text-sm text-center text-primary hover:underline">
                    View Full Risk Report
                </button>
            </div>

            {/* 3. Priority Recommendations */}
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 lg:col-span-1">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">Recommended Actions</h3>
                    <CheckCircle className="w-5 h-5 text-blue-500" />
                </div>
                <div className="space-y-3">
                    {recommendations.length === 0 ? (
                        <p className="text-gray-500 text-sm">No pending recommendations.</p>
                    ) : (
                        recommendations.map((rec) => (
                            <div key={rec.id} className="p-3 bg-gray-50 rounded border border-gray-100">
                                <div className="flex items-start gap-2">
                                    <AlertTriangle className={clsx(
                                        "w-4 h-4 mt-0.5 flex-shrink-0",
                                        rec.priority === 'critical' ? "text-red-500" : "text-yellow-500"
                                    )} />
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">{rec.description}</p>
                                        <p className="text-xs text-gray-500 mt-1">
                                            Case: <span className="font-medium">{rec.case_name}</span>
                                        </p>
                                    </div>
                                </div>
                                <button className="mt-2 w-full text-xs bg-white border border-gray-200 py-1 rounded hover:bg-gray-50 text-gray-600 transition-colors">
                                    Mark as Done
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
