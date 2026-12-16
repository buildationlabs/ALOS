"use client";

import { ALOSLogo } from "@/components/brand/ALOSLogo";

export function AskAlosCasesButton() {
    return (
        <button
            type="button"
            onClick={() => {
                window.dispatchEvent(
                    new CustomEvent("alos:open-chat", {
                        detail: { prompt: "Find me all urgent cases that need attention." },
                    })
                );
            }}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-light transition-colors shadow-sm"
        >
            <ALOSLogo variant="icon" size="sm" darkBg />
            <span>Ask ALOS to find cases</span>
        </button>
    );
}
