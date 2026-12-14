// components/WorkflowChat.tsx: Workflow agent chat. Shared ChatShell layout, with the menus under the input.
"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useChat } from "@ai-sdk/react";
import type { UIMessage } from "ai";
import { ReportCard } from "@/components/ArtifactProvider";
import { BotChatTransport } from "@/lib/chat/bot-transport";
import uiConfig from "@/bot-configs/sales-analyst/ui.json";
import UserBar from "@/components/UserBar";
import ChatShell, { Bubble, ChatInput } from "@/components/ChatShell";
import PresetBar from "@/components/PresetBar";

type Ui =
    | { type: "text" }
    | { type: "choice"; options: { label: string; value: string; loading?: string }[] };

// Converts a message from our bot session into the shape useChat stores.
function toUIMessage(m: any, i: number): UIMessage {
    if ("spec" in m) {
        return { id: `s${i}`, role: "assistant", parts: [{ type: "data-spec", data: m.spec } as any] };
    }
    return { id: `m${i}`, role: m.role, parts: [{ type: "text", text: m.text }] };
}

export default function WorkflowChat({ toolbar, flow }: { toolbar: ReactNode; flow?: string }) {
    const sessionRef = useRef<string | null>(null);
    const pendingOptionRef = useRef<string | undefined>(undefined);
    const bottomRef = useRef<HTMLDivElement>(null);
    const [ui, setUi] = useState<Ui>({ type: "text" });
    const [input, setInput] = useState("");
    const [loadingText, setLoadingText] = useState<string | null>(null);
    const [quickBusy, setQuickBusy] = useState(false);

    const transport = useMemo(
        () =>
            new BotChatTransport(
                () => sessionRef.current,
                () => {
                    const value = pendingOptionRef.current;
                    pendingOptionRef.current = undefined;
                    return value;
                },
                (next) => setUi(next as Ui),
            ),
        [],
    );

    const { messages, sendMessage, setMessages, status, error } = useChat({ transport });
    const busy = status === "submitted" || status === "streaming";

    useEffect(() => {
        fetch("/api/bot-session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ flow }),
        })
            .then((r) => r.json())
            .then((data) => {
                sessionRef.current = data.sessionId;
                transport.setSeen(data.messages.length);
                setMessages(data.messages.map(toUIMessage));
                setUi(data.ui);
            });
    }, [transport, setMessages]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, busy]);

    useEffect(() => {
        if (!busy) setLoadingText(null);
    }, [busy]);

    // Sends a message. For a button click, optionValue goes to the flow instead of the typed text.
    function send(text: string, optionValue?: string, loading?: string) {
        if (busy || !sessionRef.current) return;
        pendingOptionRef.current = optionValue;
        setLoadingText(loading ?? null);
        sendMessage({ text });
    }

    async function askQuickQuestion(actionId: string, label: string) {
        if (busy || quickBusy) return;
        setQuickBusy(true);
        try {
            const res = await fetch("/api/ui-action", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ actionId }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error ?? "Request failed");
            const stamp = Date.now();
            setMessages((prev) => [
                ...prev,
                { id: `u${stamp}`, role: "user", parts: [{ type: "text", text: label }] },
                { id: `a${stamp}`, role: "assistant", parts: [{ type: "data-spec", data: data.spec } as any] },
            ]);
        } catch {
            setMessages((prev) => [
                ...prev,
                {
                    id: `e${Date.now()}`,
                    role: "assistant",
                    parts: [{ type: "text", text: "Could not load that answer. Please try again." }],
                },
            ]);
        } finally {
            setQuickBusy(false);
        }
    }

    function submit(e: FormEvent) {
        e.preventDefault();
        const text = input.trim();
        if (!text) return;
        setInput("");
        send(text);
    }

    return (
        <ChatShell
            topBar={<UserBar />}
            title="Sales Analyst"
            subtitle="Answer the questions to run a review"
            footer={
                <ChatInput
                    value={input}
                    onChange={setInput}
                    onSubmit={submit}
                    disabled={busy || ui.type === "choice"}
                    placeholder={ui.type === "choice" ? "Tap an option above" : "Type your answer"}
                    chips={
                        <div className="flex flex-wrap gap-2">
                            {uiConfig.questions.map((q) => (
                                <button
                                    key={q.actionId}
                                    type="button"
                                    onClick={() => askQuickQuestion(q.actionId, q.label)}
                                    disabled={busy || quickBusy}
                                    className="rounded-full border border-input px-3 py-1 text-xs text-foreground transition hover:border-primary hover:text-primary disabled:opacity-40"
                                >
                                    {q.label}
                                </button>
                            ))}
                        </div>
                    }
                    toolbar={toolbar}
                />
            }
        >
            {messages.map((m) => (
                <div key={m.id} className="flex flex-col gap-3">
                    {m.parts.map((part, i) => {
                        if (part.type === "text") {
                            return (
                                <Bubble key={i} role={m.role === "user" ? "user" : "assistant"}>
                                    {part.text}
                                </Bubble>
                            );
                        }
                        if (part.type === "data-spec") {
                            return <ReportCard key={i} spec={(part as any).data} />;
                        }
                        return null;
                    })}
                </div>
            ))}

            {ui.type === "choice" && !busy && (
                <>
                    <div>
                        <PresetBar setMessages={setMessages} />
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {ui.options.map((option) => (
                            <button
                                key={option.value}
                                onClick={() => send(option.label, option.value, option.loading)}
                                className="rounded-full border border-primary bg-card px-4 py-2 text-sm font-medium text-primary transition hover:bg-accent"
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </>
            )}

            {busy && <p className="text-xs text-muted-foreground">{loadingText ?? "Working…"}</p>}
            {error && <p className="text-xs text-red-600">Something went wrong. Please try again.</p>}
            <div ref={bottomRef} />
        </ChatShell>
    );
}