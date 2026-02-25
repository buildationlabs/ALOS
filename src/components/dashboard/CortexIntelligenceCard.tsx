import { AlertCircle, Clock, CheckCircle2, AlertTriangle, ShieldAlert } from "lucide-react";
import Link from "next/link";

export type IntelligenceAlert = {
    id: string;
    type: 'stall' | 'deadline' | 'billing' | 'unassigned' | 'anomaly';
    severity: 'high' | 'medium' | 'low';
    title: string;
    description: string;
    href?: string;
};

const IconMap = {
    stall: Clock,
    deadline: AlertCircle,
    billing: AlertTriangle,
    unassigned: ShieldAlert,
    anomaly: AlertCircle,
};

const SeverityMap = {
    high: "text-red-600 bg-red-50 border-red-100",
    medium: "text-amber-600 bg-amber-50 border-amber-100",
    low: "text-blue-600 bg-blue-50 border-blue-100",
};

export function CortexIntelligenceCard({ alerts }: { alerts: IntelligenceAlert[] }) {
    return (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-medium text-gray-900">ALOS Intelligence Monitoring</h3>
                    <p className="text-xs text-gray-500 mt-1">Junior Associate Insights</p>
                </div>
                <div className="px-2 py-1 bg-primary/10 text-primary text-[10px] font-bold rounded uppercase tracking-wider">
                    Live Analysis
                </div>
            </div>
            <div className="p-0">
                <ul role="list" className="divide-y divide-gray-100">
                    {alerts.length > 0 ? (
                        alerts.map((alert) => {
                            const Icon = IconMap[alert.type] || AlertCircle;
                            const content = (
                                <div className="flex items-start space-x-3 p-4 hover:bg-gray-50 transition-colors cursor-pointer group">
                                    <div className={`mt-0.5 p-1.5 rounded-lg border ${SeverityMap[alert.severity]}`}>
                                        <Icon className="h-4 w-4" />
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-center justify-between">
                                            <h4 className="text-sm font-semibold text-gray-900 group-hover:text-primary transition-colors">
                                                {alert.title}
                                            </h4>
                                            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full uppercase ${SeverityMap[alert.severity]}`}>
                                                {alert.severity}
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-600 mt-1">
                                            {alert.description}
                                        </p>
                                    </div>
                                </div>
                            );

                            return (
                                <li key={alert.id}>
                                    {alert.href ? (
                                        <Link href={alert.href} className="block w-full text-left">
                                            {content}
                                        </Link>
                                    ) : (
                                        content
                                    )}
                                </li>
                            );
                        })
                    ) : (
                        <div className="p-8 text-center bg-green-50/50">
                            <CheckCircle2 className="h-8 w-8 text-green-500 mx-auto mb-2" />
                            <p className="text-sm font-medium text-green-800">No critical issues detected by ALOS</p>
                            <p className="text-xs text-green-600 mt-1">All cases are moving according to schedule.</p>
                        </div>
                    )}
                </ul>
            </div>
        </div>
    );
}
