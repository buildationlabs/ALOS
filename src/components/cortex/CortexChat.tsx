"use client";

import { useChat } from '@ai-sdk/react';
import { useState, useRef, useEffect } from 'react';
import {
    Send,
    Sparkles,
    X,
    Loader2
} from 'lucide-react';
import clsx from 'clsx';
import { useUser } from '@/components/providers/UserProvider';
import { usePathname } from 'next/navigation';
import { ALOSLogo } from '@/components/brand/ALOSLogo';

export function CortexChat() {
    const { messages, sendMessage, status } = useChat({
        id: 'cortex-chat',
    } as any) as any;

    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const user = useUser();
    const pathname = usePathname();

    const isLoading = status === 'submitted' || status === 'streaming';

    // Auto-minimize on page change for better UX
    useEffect(() => {
        if (isOpen) {
            setIsOpen(false);
        }
    }, [pathname]);

    // Handle external triggers (e.g., from Cases page)
    useEffect(() => {
        const handleOpenChat = (e: any) => {
            setIsOpen(true);
            if (e.detail?.prompt) {
                setInput(e.detail.prompt);
            }
        };

        window.addEventListener('alos:open-chat' as any, handleOpenChat);
        return () => window.removeEventListener('alos:open-chat' as any, handleOpenChat);
    }, []);

    // Auto-scroll to bottom of chat
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const content = input;
        setInput('');

        await sendMessage({ text: content });
    };

    if (!user) return null; // Only show for logged in users

    // Helper to extract text content from message
    const getMessageText = (m: any) => {
        if (m.content) return m.content;
        return '';
    };

    return (
        <>
            {/* The Trigger Button */}
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-black/90 px-4 py-3 text-white shadow-2xl backdrop-blur-md transition-all hover:scale-105 hover:bg-black group"
                >
                    <div className="flex-shrink-0">
                        <ALOSLogo variant="icon" size="sm" darkBg />
                    </div>
                    <span className="font-medium text-sm">Ask ALOS</span>
                </button>
            )}

            {/* The Chat Window */}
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
                                <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse"></span>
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

                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/30">
                    {/* Welcome message */}
                    {messages.length === 0 && (
                        <div className="flex w-fit max-w-[85%] flex-col gap-1 rounded-2xl px-4 py-2 text-sm self-start bg-white border border-gray-200 text-gray-800 rounded-bl-none shadow-sm">
                            <p className="whitespace-pre-wrap font-medium">I am ALOS your Junior associate. What do you want me to do?</p>
                        </div>
                    )}
                    {messages.map((m: any) => (
                        <div
                            key={m.id}
                            className={clsx(
                                "flex w-fit max-w-[85%] flex-col gap-1 rounded-2xl px-4 py-2 text-sm",
                                m.role === 'user'
                                    ? "self-end bg-black text-white rounded-br-none"
                                    : "self-start bg-white border border-gray-200 text-gray-800 rounded-bl-none shadow-sm"
                            )}
                        >
                            <p className="whitespace-pre-wrap">{getMessageText(m)}</p>
                        </div>
                    ))}
                    {isLoading && (
                        <div className="self-start flex items-center gap-2 bg-white border border-gray-200 px-4 py-2 rounded-2xl rounded-bl-none shadow-sm">
                            <Loader2 className="h-3 w-3 animate-spin text-gray-400" />
                            <span className="text-xs text-gray-400">Thinking...</span>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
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
