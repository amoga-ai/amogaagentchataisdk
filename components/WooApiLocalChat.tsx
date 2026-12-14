// Eve Woo API LocalAI chat screen. The Top 10 orders button calls the WooCommerce API route and shows the orders as a table. No AI yet.
"use client";

import { useState, type ReactNode } from "react";
import ChatShell, { Bubble, ChatInput } from "@/components/ChatShell";
import UserBar from "@/components/UserBar";
import { ReportBlock } from "@/components/reports/ReportBlock";

type OrderRow = {
    order: number;
    date: string;
    status: string;
    total: number;
    currency: string;
    items: number;
    lineItems: { name: string; quantity: number; total: string }[];
};
type Entry =
    | { kind: "text"; role: "user" | "assistant"; text: string }
    | { kind: "orders"; title: string; orders: OrderRow[] };

const buttonClass = "rounded-full border border-input bg-card px-3 py-1 text-sm hover:bg-muted disabled:opacity-50";

type Props = { toolbar: ReactNode; title: string; subtitle?: string; welcome: string };

const PRESETS = [
    { label: "Top 10 orders", query: "sort=total" },
    { label: "Latest 10 orders", query: "sort=date" },
    { label: "Top 10 pending orders", query: "sort=total&status=pending" },
];

function ordersSpec(title: string, orders: OrderRow[]) {
    return {
        root: "card",
        elements: {
            card: { type: "Card", props: { title }, children: ["table"] },
            table: {
                type: "Table",
                props: {
                    title: "",
                    columns: ["Order", "Date", "Status", "Total", "Items"],
                    rows: orders.map((o) => [`#${o.order}`, o.date, o.status, `${o.currency} ${o.total.toFixed(2)}`, String(o.items)]),
                },
                children: [],
            },
        },
    };
}

export default function WooApiLocalChat({ toolbar, title, subtitle, welcome }: Props) {
    const [entries, setEntries] = useState<Entry[]>([]);
    const [busy, setBusy] = useState(false);
    const [suggestions, setSuggestions] = useState<string[]>([]);
    const [suggesting, setSuggesting] = useState(false);
    const [orders, setOrders] = useState<OrderRow[]>([]);

    async function showTopOrders(label: string, query: string) {
        if (busy) return;
        setBusy(true);
        setEntries((prev) => [...prev, { kind: "text", role: "user", text: label }]);
        try {
            const res = await fetch(`/api/woo-api/top-orders?${query}`);
            const data = await res.json();
            if (!res.ok) throw new Error(data.error ?? "Request failed");
            setOrders(data.orders);
            setEntries((prev) => [...prev, { kind: "orders", title: label, orders: data.orders }]);
            const previous = suggestions;
            setSuggestions([]);
            setSuggesting(true);
            fetch("/api/woo-api-local/suggest", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orders: data.orders, title: label, avoid: previous }),
            })
                .then((r) => r.json())
                .then((d) => setSuggestions(d.suggestions ?? []))
                .catch(() => { })
                .finally(() => setSuggesting(false));
        } catch {
            setEntries((prev) => [...prev, { kind: "text", role: "assistant", text: "Could not load orders. Please try again." }]);
        } finally {
            setBusy(false);
        }
    }

    async function ask(question: string) {
        if (busy || orders.length === 0) return;
        setBusy(true);
        setEntries((prev) => [...prev, { kind: "text", role: "user", text: question }]);
        try {
            const res = await fetch("/api/woo-api-local/answer", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ question, orders }),
            });
            const data = await res.json();
            const text = res.ok ? data.text : data.error ?? "Could not answer. Please try again.";
            setEntries((prev) => [...prev, { kind: "text", role: "assistant", text }]);
        } catch {
            setEntries((prev) => [...prev, { kind: "text", role: "assistant", text: "Could not answer. Please try again." }]);
        } finally {
            setBusy(false);
        }
    }
    return (
        <ChatShell
            topBar={<UserBar />}
            title={title}
            subtitle={subtitle}
            footer={
                <ChatInput
                    value=""
                    onChange={() => { }}
                    onSubmit={(e) => e.preventDefault()}
                    disabled
                    placeholder="Pick a button above for now"
                    toolbar={toolbar}
                />
            }
        >
            <div className="flex flex-col items-center gap-6 py-10">
                <Bubble role="assistant">{welcome}</Bubble>
                <div className="flex flex-wrap justify-center gap-2">
                    {PRESETS.map((p) => (
                        <button key={p.label} type="button" disabled={busy} onClick={() => showTopOrders(p.label, p.query)} className={buttonClass}>
                            {p.label}
                        </button>
                    ))}
                </div>
            </div>
            {entries.map((e, i) =>
                e.kind === "text" ? (
                    <Bubble key={i} role={e.role}>{e.text}</Bubble>
                ) : (
                    <ReportBlock key={i} spec={ordersSpec(e.title, e.orders)} suggestions={i === entries.length - 1 ? suggestions : []} />
                ),
            )}
            {busy && <p className="text-xs text-muted-foreground">Loading orders…</p>}
            {suggesting && <p className="text-xs text-muted-foreground">Finding follow-up questions…</p>}
            {suggestions.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {suggestions.map((q) => (
                        <button key={q} type="button" disabled={busy} onClick={() => ask(q)} className={buttonClass}>{q}</button>
                    ))}
                </div>
            )}
        </ChatShell>
    );
}