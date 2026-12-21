"use client";

import { useState } from "react";
import { Loader2, ArrowRight, MessageSquareCode, X, MessagesSquare } from "lucide-react";
import { ALOSLogo } from "@/components/brand/ALOSLogo";

const QUICK_PROMPTS = [
    "How many cases do we have?",
    "Tell me about our latest case",
    "Who is on our team?",
    "Any open escalations?",
];

function renderFormattedText(text: string) {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
        if (part.startsWith("**") && part.endsWith("**")) {
            return (
                <strong key={idx} className="font-semibold text-gray-950">
                    {part.slice(2, -2)}
                </strong>
            );
        }
        return <span key={idx}>{part}</span>;
    });
}

export function AskAlosBar() {
    const [query, setQuery] = useState("");
    const [lastQuery, setLastQuery] = useState("");
    const [loading, setLoading] = useState(false);
    const [response, setResponse] = useState<string | null>(null);

    const runQuery = async (inputText: string) => {
        const trimmed = inputText.trim();
        if (!trimmed || loading) return;

        setQuery(trimmed);
        setLastQuery(trimmed);
        setLoading(true);
        setResponse(null);

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);

        try {
            const res = await fetch("/api/ask-alos", {
                method: "POST",
                body: JSON.stringify({ query: trimmed }),
                headers: { "Content-Type": "application/json" },
                signal: controller.signal,
            });
            const data = await res.json().catch(() => null);
            if (!res.ok) {
                setResponse(
                    data?.answer ||
                        "We currently have an error on our server. Please reach out to us at support@buildationlabs.com.ng to file a bug report and get help."
                );
            } else {
                setResponse(data?.answer || "No answer was returned. Please try again.");
            }
        } catch (err) {
            if (err instanceof Error && err.name === "AbortError") {
                setResponse("The request took too long to respond. Please try again.");
            } else {
                setResponse(
                    "We currently have an error on our server. Please reach out to us at support@buildationlabs.com.ng to file a bug report and get help."
                );
            }
        } finally {
            clearTimeout(timeoutId);
            setLoading(false);
        }
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        runQuery(query);
    };

    const handleContinueInChat = () => {
        window.dispatchEvent(
            new CustomEvent("alos:open-chat", {
                detail: { prompt: lastQuery || query },
            })
        );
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
                        placeholder="Ask ALOS anything: 'How many cases do we have?' or 'Tell me about a client'..."
                        className="w-full px-4 py-4 text-gray-900 placeholder-gray-400 focus:outline-none text-base"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                    />
                    {query && !loading && (
                        <button
                            type="button"
                            onClick={() => {
                                setQuery("");
                                setResponse(null);
                            }}
                            aria-label="Clear query"
                            className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                    <button
                        type="submit"
                        disabled={loading || !query.trim()}
                        className="mr-3 px-5 py-2 bg-primary text-white rounded-xl font-semibold text-sm flex items-center gap-2 hover:bg-primary-light transition-colors disabled:opacity-50"
                    >
                        {loading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <ArrowRight className="w-4 h-4" />
                        )}
                        <span>{loading ? "Checking..." : "Inquire"}</span>
                    </button>
                </div>
            </form>

            {!response && !loading && (
                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
                    {QUICK_PROMPTS.map((prompt) => (
                        <button
                            key={prompt}
                            type="button"
                            onClick={() => runQuery(prompt)}
                            className="px-3 py-1 rounded-full bg-white border border-gray-200 text-xs font-medium text-gray-600 hover:border-primary hover:text-primary transition-colors shadow-xs"
                        >
                            {prompt}
                        </button>
                    ))}
                </div>
            )}

            {response && (
                <div className="mt-4 p-5 bg-white border border-gray-200 rounded-2xl shadow-sm">
                    <div className="flex items-start gap-3">
                        <div className="p-2 bg-primary/10 rounded-lg text-primary flex-shrink-0">
                            <MessageSquareCode className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 mb-1">
                                <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest">
                                    ALOS Intelligence Output
                                </p>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={handleContinueInChat}
                                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                    >
                                        <MessagesSquare className="w-3.5 h-3.5" />
                                        Continue in Chat
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setResponse(null)}
                                        aria-label="Dismiss output"
                                        className="p-1 text-gray-400 hover:text-gray-600 rounded"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                            <div className="text-gray-800 text-sm leading-relaxed whitespace-pre-wrap">
                                {renderFormattedText(response)}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
