"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useState, useRef, useEffect, useMemo } from "react";
import { Send, X, Loader2, RotateCcw, Square } from "lucide-react";
import clsx from "clsx";
import { useUser } from "@/components/providers/UserProvider";
import { usePathname } from "next/navigation";
import { ALOSLogo } from "@/components/brand/ALOSLogo";

const STARTER_PROMPTS = [
    "How many cases do we have?",
    "Tell me about our latest case",
    "Who is on our team?",
    "Any open escalations or deadlines?",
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

export function CortexChat() {
    const transport = useMemo(
        () =>
            new DefaultChatTransport({
                api: "/api/chat",
                fetch: async (input, init) => {
                    const controller = new AbortController();
                    const timeoutId = setTimeout(() => controller.abort(), 25000);
                    const externalSignal = init?.signal;

                    const onExternalAbort = () => controller.abort();
                    if (externalSignal) {
                        if (externalSignal.aborted) controller.abort();
                        else externalSignal.addEventListener("abort", onExternalAbort, { once: true });
                    }

                    try {
                        return await fetch(input, { ...init, signal: controller.signal });
                    } finally {
                        clearTimeout(timeoutId);
                        externalSignal?.removeEventListener("abort", onExternalAbort);
                    }
                },
            }),
        []
    );

    const { messages, setMessages, sendMessage, status, error, stop, clearError } = useChat({
        transport,
    });

    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState("");
    const [lastPrompt, setLastPrompt] = useState("");
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const user = useUser();
    const pathname = usePathname();

    const isLoading = status === "submitted" || status === "streaming";

    useEffect(() => {
        setIsOpen(false);
    }, [pathname]);

    useEffect(() => {
        const handleOpenChat = (e: Event) => {
            const custom = e as CustomEvent<{ prompt?: string }>;
            setIsOpen(true);
            if (custom.detail?.prompt) {
                setInput(custom.detail.prompt);
            }
        };
        window.addEventListener("alos:open-chat", handleOpenChat);
        return () => window.removeEventListener("alos:open-chat", handleOpenChat);
    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isLoading, error]);

    const submitText = (raw: string) => {
        const trimmed = raw.trim();
        if (!trimmed || isLoading) return;
        clearError();
        setLastPrompt(trimmed);
        setInput("");
        sendMessage({ text: trimmed });
    };

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        submitText(input);
    };

    if (!user) return null;

    const getMessageText = (m: (typeof messages)[number]): string => {
        return (m.parts ?? [])
            .filter((p) => p.type === "text")
            .map((p) => (p as { type: "text"; text: string }).text)
            .join("");
    };

    const lastMessage = messages[messages.length - 1];
    const lastAssistantHasText =
        lastMessage?.role === "assistant" && Boolean(getMessageText(lastMessage).trim());

    return (
        <>
            {/* Trigger Button */}
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-white shadow-2xl transition-all hover:scale-105 hover:bg-primary-light"
                >
                    <div className="flex-shrink-0">
                        <ALOSLogo variant="icon" size="sm" darkBg />
                    </div>
                    <span className="font-medium text-sm">Ask ALOS</span>
                </button>
            )}

            {/* Chat Window */}
            <div
                className={clsx(
                    "fixed bottom-6 right-6 z-50 flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white/95 shadow-2xl backdrop-blur-xl transition-all duration-300 ease-in-out sm:w-[410px] w-[92vw]",
                    isOpen
                        ? "visible opacity-100 translate-y-0 h-[600px] max-h-[82vh]"
                        : "invisible opacity-0 translate-y-10 h-0 pointer-events-none"
                )}
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50/70 px-4 py-3">
                    <div className="flex items-center gap-2">
                        <ALOSLogo variant="icon" size="sm" className="scale-75 origin-left" />
                        <div>
                            <h3 className="text-sm font-semibold text-gray-900">ALOS Assistant</h3>
                            <p className="text-xs text-gray-500 flex items-center gap-1">
                                <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                                Online • Your Junior Associate
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1">
                        {messages.length > 0 && (
                            <button
                                type="button"
                                title="Start new conversation"
                                onClick={() => {
                                    stop();
                                    clearError();
                                    setMessages([]);
                                }}
                                className="rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                            >
                                <RotateCcw className="h-4 w-4" />
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            className="rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50/30">
                    {messages.length === 0 && (
                        <div className="space-y-3">
                            <div className="flex w-fit max-w-[88%] rounded-2xl px-4 py-3 text-sm self-start bg-white border border-gray-200 text-gray-800 rounded-bl-none shadow-sm">
                                <p className="whitespace-pre-wrap font-medium">
                                    I am ALOS, your Junior Associate. Ask me about any case, person,
                                    deadline, escalation, document, or ask me to draft a memo.
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {STARTER_PROMPTS.map((prompt) => (
                                    <button
                                        key={prompt}
                                        type="button"
                                        onClick={() => submitText(prompt)}
                                        className="text-left px-3 py-1.5 rounded-xl bg-white border border-gray-200 text-xs text-gray-700 hover:border-primary hover:text-primary transition-colors shadow-xs"
                                    >
                                        {prompt}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {messages.map((m) => {
                        const text = getMessageText(m);
                        if (m.role === "assistant" && !text) return null;
                        return (
                            <div
                                key={m.id}
                                className={clsx(
                                    "flex w-fit max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
                                    m.role === "user"
                                        ? "self-end bg-primary text-white rounded-br-none ml-auto"
                                        : "self-start bg-white border border-gray-200 text-gray-800 rounded-bl-none shadow-sm"
                                )}
                            >
                                <div className="whitespace-pre-wrap">
                                    {m.role === "assistant" ? renderFormattedText(text) : text}
                                </div>
                            </div>
                        );
                    })}

                    {isLoading && !lastAssistantHasText && (
                        <div className="self-start flex items-center gap-2 bg-white border border-gray-200 px-4 py-2.5 rounded-2xl rounded-bl-none shadow-sm">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                            <span className="text-xs text-gray-500">Checking firm records...</span>
                        </div>
                    )}

                    {error && (
                        <div className="self-start w-fit max-w-[90%] rounded-2xl px-4 py-3 text-sm bg-red-50 border border-red-200 text-red-700 rounded-bl-none space-y-2">
                            <p>
                                The assistant hit a temporary error while responding. Please try
                                again, or contact support@buildationlabs.com.ng if it persists.
                            </p>
                            {lastPrompt && (
                                <button
                                    type="button"
                                    onClick={() => submitText(lastPrompt)}
                                    className="text-xs font-semibold underline hover:text-red-900"
                                >
                                    Retry last question
                                </button>
                            )}
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <form onSubmit={handleFormSubmit} className="border-t border-gray-100 bg-white p-3">
                    <div className="relative flex items-center">
                        <input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ask about a case, person, deadline, or draft..."
                            className="w-full rounded-xl border-0 bg-gray-100 py-3 pl-4 pr-11 text-sm text-gray-900 focus:ring-2 focus:ring-primary/30 placeholder:text-gray-400"
                        />
                        {isLoading ? (
                            <button
                                type="button"
                                onClick={() => stop()}
                                title="Stop generating"
                                className="absolute right-2 rounded-lg p-2 text-gray-500 hover:text-primary"
                            >
                                <Square className="h-4 w-4 fill-current" />
                            </button>
                        ) : (
                            <button
                                type="submit"
                                disabled={!input.trim()}
                                className="absolute right-2 rounded-lg p-2 text-gray-500 hover:text-primary disabled:opacity-40"
                            >
                                <Send className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                    <div className="mt-2 flex justify-center text-[10px] text-gray-400">
                        Press Enter to send • Confidential & Privileged
                    </div>
                </form>
            </div>
        </>
    );
}
