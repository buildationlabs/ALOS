import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import clsx from "clsx";

interface MetricCardProps {
    title: string;
    value: string | number;
    trend?: string;
    trendDirection?: "up" | "down";
    icon: React.ElementType;
    className?: string;
    urgent?: boolean;
    href?: string;
}

export function MetricCard({
    title,
    value,
    trend,
    trendDirection,
    icon: Icon,
    className,
    urgent = false,
    href,
}: MetricCardProps) {
    const content = (
        <div
            className={clsx(
                "bg-white rounded-lg shadow-sm border p-6 flex items-start justify-between transition-all",
                href ? "hover:-translate-y-1 hover:shadow-md cursor-pointer" : "",
                urgent ? "border-l-4 border-l-danger bg-red-50/10" : "border-gray-200",
                className
            )}
        >
            <div>
                <dt className="text-sm font-medium text-gray-500 truncate">{title}</dt>
                <dd className="mt-1 text-3xl font-semibold text-gray-900">{value}</dd>
                {trend && (
                    <div
                        className={clsx(
                            "mt-2 flex items-baseline text-sm font-semibold",
                            trendDirection === "up" ? "text-success" : "text-danger"
                        )}
                    >
                        {trendDirection === "up" ? (
                            <ArrowUpRight className="self-center flex-shrink-0 h-4 w-4 text-success" aria-hidden="true" />
                        ) : (
                            <ArrowUpRight className="self-center flex-shrink-0 h-4 w-4 text-danger rotate-180" aria-hidden="true" />
                        )}
                        <span className="sr-only">{trendDirection === "up" ? "Increased" : "Decreased"} by</span>
                        {trend}
                    </div>
                )}
            </div>
            <div
                className={clsx(
                    "p-3 rounded-md",
                    urgent ? "bg-red-100 text-danger" : "bg-slate-100 text-primary"
                )}
            >
                <Icon className="h-6 w-6" aria-hidden="true" />
            </div>
        </div>
    );

    if (href) {
        return <Link href={href} className="block">{content}</Link>;
    }

    return content;
}
