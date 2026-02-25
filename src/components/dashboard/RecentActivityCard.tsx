import { formatDistanceToNow } from "date-fns";
import Link from "next/link";
import {
    Phone,
    MessageSquare,
    FileUp,
    Mail,
    Clock,
    Activity as ActivityIcon
} from "lucide-react";

export type Activity = {
    id: string;
    case_id: string;
    user_id: string;
    activity_type: 'call' | 'email' | 'meeting' | 'filing' | 'note' | 'other';
    description: string;
    created_at: string;
    user_name?: string;
    case_name?: string;
};

const ActivityIconMap = {
    call: Phone,
    email: Mail,
    note: MessageSquare,
    filing: FileUp,
    meeting: Clock,
    other: ActivityIcon,
};

export function RecentActivityCard({ activities }: { activities: Activity[] }) {
    return (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900">Recent Firm Activity</h3>
                <Link href="/activity" className="text-sm font-medium text-primary hover:text-primary-light">
                    View all
                </Link>
            </div>
            <div className="flow-root">
                <ul role="list" className="divide-y divide-gray-100 p-6 pt-0">
                    {activities.length > 0 ? (
                        activities.map((activity) => {
                            const Icon = ActivityIconMap[activity.activity_type] || ActivityIcon;
                            return (
                                <li key={activity.id} className="py-4">
                                    <div className="flex space-x-3">
                                        <div className="flex-shrink-0">
                                            <div className="h-8 w-8 rounded-full bg-primary-muted flex items-center justify-center">
                                                <Icon className="h-4 w-4 text-primary" />
                                            </div>
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-medium text-gray-900">
                                                {activity.user_name || "Someone"}
                                                <span className="font-normal text-gray-500"> on </span>
                                                <span className="text-primary hover:underline cursor-pointer">{activity.case_name || "a case"}</span>
                                            </p>
                                            <p className="text-sm text-gray-500 line-clamp-1">
                                                {activity.description}
                                            </p>
                                            <p className="mt-0.5 text-xs text-gray-400">
                                                {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })}
                                            </p>
                                        </div>
                                    </div>
                                </li>
                            );
                        })
                    ) : (
                        <li className="py-8 text-center text-sm text-gray-500">
                            No recent activity found.
                        </li>
                    )}
                </ul>
            </div>
        </div>
    );
}
