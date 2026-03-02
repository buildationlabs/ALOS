"use client";

import { useState } from "react";
import { Search, Sparkles, Loader2, ArrowRight, MessageSquareCode } from "lucide-react";
import clsx from "clsx";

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
                headers: { "Content-Type": "application/json" }
            });
            const data = await res.json();
            setResponse(data.answer);
        } catch (error) {
            setResponse("I encountered an error querying the firm database. Please try a simpler question.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full max-w-4xl mx-auto mb-8">
            <form onSubmit={handleSearch} className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-accent/20 to-primary/20 rounded-2xl blur opacity-25 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
                <div className="relative flex items-center bg-white border border-gray-200 rounded-2xl shadow-xl overflow-hidden focus-within:ring-2 focus-within:ring-accent/50 transition-all">
                    <div className="pl-6 text-accent">
                        <Sparkles className="w-5 h-5 animate-pulse" />
                    </div>
                    <input
                        type="text"
                        placeholder="Ask ALOS anything: 'How many high-risk cases in New York?' or 'Summarize recent escalations'..."
                        className="w-full px-4 py-5 text-gray-900 placeholder-gray-400 focus:outline-none text-lg"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                    />
                    <button
                        type="submit"
                        disabled={loading}
                        className="mr-4 px-6 py-2 bg-primary text-white rounded-xl font-bold flex items-center gap-2 hover:bg-primary-light transition-all disabled:opacity-50"
                    >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                        <span>Inquire</span>
                    </button>
                </div>
            </form>

            {response && (
                <div className="mt-4 p-6 bg-white border border-accent/20 rounded-2xl shadow-lg animate-in slide-in-from-top-2 duration-300">
                    <div className="flex items-start gap-4">
                        <div className="p-2 bg-accent/10 rounded-lg text-accent">
                            <MessageSquareCode className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                            <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mb-1">Cortex Intelligence Output</p>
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
