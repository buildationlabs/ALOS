"use client";

import { useState } from "react";
import { Loader2, ArrowRight, MessageSquareCode } from "lucide-react";
import { ALOSLogo } from "@/components/brand/ALOSLogo";

export function AskAlosBar() {
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(false);
    const [response, setResponse] = useState<string | null>(null);

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim()) return;

        setLoading(true);
        setResponse(null);

        try {
            const res = await fetch("/api/ask-alos", {
                method: "POST",
                body: JSON.stringify({ query }),
                headers: { "Content-Type": "application/json" },
            });
            const data = await res.json();
            setResponse(data.answer);
        } catch {
            setResponse(
                "We currently have an error on our server. Please reach out to us at support@buildationlabs.com.ng to file a bug report and get help."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full max-w-4xl mx-auto">
            <form onSubmit={handleSearch} className="relative">
                <div className="flex items-center bg-white border border-gray-200 rounded-2xl shadow-sm focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary transition-colors overflow-hidden">
                    <div className="pl-4 flex-shrink-0">
                        <ALOSLogo variant="icon" size="sm" />
                    </div>
                    <input
                        type="text"
                        placeholder="Ask ALOS anything: 'How many high-risk cases?' or 'Summarize recent escalations'..."
                        className="w-full px-4 py-4 text-gray-900 placeholder-gray-400 focus:outline-none text-base"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                    />
                    <button
                        type="submit"
                        disabled={loading}
                        className="mr-3 px-5 py-2 bg-primary text-white rounded-xl font-semibold text-sm flex items-center gap-2 hover:bg-primary-light transition-colors disabled:opacity-50"
                    >
                        {loading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <ArrowRight className="w-4 h-4" />
                        )}
                        <span>Inquire</span>
                    </button>
                </div>
            </form>

            {response && (
                <div className="mt-4 p-5 bg-white border border-gray-200 rounded-2xl shadow-sm">
                    <div className="flex items-start gap-3">
                        <div className="p-2 bg-primary/10 rounded-lg text-primary">
                            <MessageSquareCode className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                            <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mb-1">
                                ALOS Intelligence Output
                            </p>
                            <div className="text-gray-800 text-sm leading-relaxed whitespace-pre-wrap">
                                {response}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
