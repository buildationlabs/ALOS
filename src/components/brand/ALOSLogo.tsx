import clsx from "clsx";

interface ALOSLogoProps {
    size?: "sm" | "md" | "lg";
    variant?: "full" | "icon" | "text";
    className?: string;
    darkBg?: boolean;
}

const sizes = {
    sm: { icon: 28, text: "text-lg", tagline: "text-[8px]", gap: "gap-2" },
    md: { icon: 40, text: "text-2xl", tagline: "text-[10px]", gap: "gap-3" },
    lg: { icon: 56, text: "text-4xl", tagline: "text-xs", gap: "gap-4" },
};

export function ALOSLogo({ size = "md", variant = "full", className, darkBg = false }: ALOSLogoProps) {
    const s = sizes[size];
    const textColor = darkBg ? "text-white" : "text-[#0F172A]";
    const taglineColor = darkBg ? "text-gray-400" : "text-[#475569]";

    const ShieldIcon = () => (
        <svg
            width={s.icon}
            height={s.icon * 1.2}
            viewBox="0 0 100 120"
            xmlns="http://www.w3.org/2000/svg"
            className="flex-shrink-0"
        >
            <defs>
                <linearGradient id={`alosGrad-${size}`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor={darkBg ? "#3B82F6" : "#0F172A"} />
                    <stop offset="100%" stopColor={darkBg ? "#60A5FA" : "#1E293B"} />
                </linearGradient>
            </defs>
            <path
                d="M50 0 L100 20 L100 60 C100 95 75 115 50 120 C25 115 0 95 0 60 L0 20 Z"
                fill={`url(#alosGrad-${size})`}
            />
            <rect x="35" y="30" width="6" height="45" fill="#FFFFFF" opacity="0.9" />
            <rect x="49" y="25" width="6" height="55" fill="#FFFFFF" />
            <rect x="63" y="30" width="6" height="45" fill="#FFFFFF" opacity="0.9" />
        </svg>
    );

    if (variant === "icon") {
        return (
            <div className={className}>
                <ShieldIcon />
            </div>
        );
    }

    if (variant === "text") {
        return (
            <div className={clsx("flex flex-col", className)}>
                <span className={clsx("font-bold tracking-[4px]", s.text, textColor)}>
                    ALOS
                </span>
                <span className={clsx("tracking-[2px] uppercase", s.tagline, taglineColor)}>
                    Governance Automation
                </span>
            </div>
        );
    }

    return (
        <div className={clsx("flex items-center", s.gap, className)}>
            <ShieldIcon />
            <div className="flex flex-col">
                <span className={clsx("font-bold tracking-[4px]", s.text, textColor)}>
                    ALOS
                </span>
                <span className={clsx("tracking-[2px] uppercase", s.tagline, taglineColor)}>
                    Governance Automation
                </span>
            </div>
        </div>
    );
}
