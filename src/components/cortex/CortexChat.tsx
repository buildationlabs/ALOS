"use client";

import { useChat } from '@ai-sdk/react';
import { useState, useRef, useEffect } from 'react';
import { Send, X, Loader2 } from 'lucide-react';
import clsx from 'clsx';
import { useUser } from '@/components/providers/UserProvider';
import { usePathname } from 'next/navigation';
import { ALOSLogo } from '@/components/brand/ALOSLogo';

export function CortexChat() {
    const { messages, sendMessage, status, error } = useChat();

    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const user = useUser();
    const pathname = usePathname();

    const isLoading = status === 'submitted' || status === 'streaming';

    // Auto-minimize on page change
    useEffect(() => {
        setIsOpen(false);
    }, [pathname]);

    // Handle external triggers (e.g., from Cases page)
    useEffect(() => {
        const handleOpenChat = (e: CustomEvent) => {
            setIsOpen(true);
            if (e.detail?.prompt) {
                setInput(e.detail.prompt);
            }
        };
        window.addEventListener('alos:open-chat' as any, handleOpenChat as any);
        return () => window.removeEventListener('alos:open-chat' as any, handleOpenChat as any);
    }, []);

    // Auto-scroll to bottom
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = input.trim();
        if (!trimmed || isLoading) return;
        setInput('');
        sendMessage({ text: trimmed });
    };

    if (!user) return null;

    // Extract visible text from a message — UIMessage v6 stores text in parts[]
    const getMessageText = (m: (typeof messages)[number]): string => {
        return m.parts
            .filter((p) => p.type === 'text')
            .map((p) => (p as { type: 'text'; text: string }).text)
            .join('');
    };

    return (
        <>
            {/* Trigger Button */}
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-black/90 px-4 py-3 text-white shadow-2xl backdrop-blur-md transition-all hover:scale-105 hover:bg-black"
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
                    "fixed bottom-6 right-6 z-50 flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white/95 shadow-2xl backdrop-blur-xl transition-all duration-300 ease-in-out sm:w-[400px] w-[90vw]",
                    isOpen
                        ? "visible opacity-100 translate-y-0 h-[600px]"
                        : "invisible opacity-0 translate-y-10 h-0 pointer-events-none"
                )}
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50/50 px-4 py-3">
                    <div className="flex items-center gap-2">
                        <ALOSLogo variant="icon" size="sm" className="scale-75 origin-left" />
                        <div>
                            <h3 className="text-sm font-semibold text-gray-900">ALOS Assistant</h3>
                            <p className="text-xs text-gray-500 flex items-center gap-1">
                                <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                                Online • Your Junior Associate
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={() => setIsOpen(false)}
                        className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/30">
                    {messages.length === 0 && (
                        <div className="flex w-fit max-w-[85%] rounded-2xl px-4 py-3 text-sm self-start bg-white border border-gray-200 text-gray-800 rounded-bl-none shadow-sm">
                            <p className="whitespace-pre-wrap font-medium">I am ALOS your Junior associate. What do you want me to do?</p>
                        </div>
                    )}
                    {messages.map((m) => {
                        const text = getMessageText(m);
                        // Skip tool-call-only messages from assistant
                        if (m.role === 'assistant' && !text) return null;
                        return (
                            <div
                                key={m.id}
                                className={clsx(
                                    "flex w-fit max-w-[85%] rounded-2xl px-4 py-3 text-sm",
                                    m.role === 'user'
                                        ? "self-end bg-black text-white rounded-br-none ml-auto"
                                        : "self-start bg-white border border-gray-200 text-gray-800 rounded-bl-none shadow-sm"
                                )}
                            >
                                <p className="whitespace-pre-wrap">{text}</p>
                            </div>
                        );
                    })}
                    {isLoading && (
                        <div className="self-start flex items-center gap-2 bg-white border border-gray-200 px-4 py-2 rounded-2xl rounded-bl-none shadow-sm">
                            <Loader2 className="h-3 w-3 animate-spin text-gray-400" />
                            <span className="text-xs text-gray-400">Thinking...</span>
                        </div>
                    )}
                    {error && (
                        <div className="self-start flex w-fit max-w-[85%] rounded-2xl px-4 py-3 text-sm bg-red-50 border border-red-200 text-red-700 rounded-bl-none">
                            <p>We currently have an error on our server. Please reach out to us at support@buildationlabs.com.ng to file a bug report and get help.</p>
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
                            placeholder="Ask about a case, deadline, or draft..."
                            className="w-full rounded-xl border-0 bg-gray-100 py-3 pl-4 pr-10 text-sm focus:ring-2 focus:ring-black placeholder:text-gray-400"
                            autoFocus
                        />
                        <button
                            type="submit"
                            disabled={isLoading || !input.trim()}
                            className="absolute right-2 rounded-lg p-2 text-gray-400 hover:text-black disabled:opacity-50"
                        >
                            {isLoading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Send className="h-4 w-4" />
                            )}
                        </button>
                    </div>
                    <div className="mt-2 flex justify-center text-[10px] text-gray-400">
                        Press Enter to send • Confidential & Privileged
                    </div>
                </form>
            </div>
        </>
    );
}
