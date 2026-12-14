// Eve Woo Agent chat screen. The buttons fetch orders through the Eve server, and the suggestions and answers come from the model via Eve.
"use client";

import { useState, type ReactNode } from "react";
import ChatShell, { Bubble, ChatInput } from "@/components/ChatShell";
import UserBar from "@/components/UserBar";
import { ReportBlock } from "@/components/reports/ReportBlock";

type OrderRow = {
  order: string;
  date: string;
  status: string;
  total: number;
  currency: string;
  items: number;
  lineItems: { name: string; quantity: number; total: number }[];
};
type Entry =
  | { kind: "text"; role: "user" | "assistant"; text: string }
  | { kind: "orders"; title: string; orders: OrderRow[] };

const buttonClass = "rounded-full border border-input bg-card px-3 py-1 text-sm hover:bg-muted disabled:opacity-50";

type Props = { toolbar: ReactNode; title: string; subtitle?: string; welcome: string };

const PRESETS = [
  { label: "Top 10 orders", body: { sort: "total", status: "any", limit: 10 } },
  { label: "Latest 10 orders", body: { sort: "date", status: "any", limit: 10 } },
  { label: "Top 10 pending orders", body: { sort: "total", status: "pending", limit: 10 } },
];

// Sends one call to the server proxy, which forwards it to the Eve server, and returns its JSON.
async function callEve(action: "orders" | "suggest" | "answer", payload: object) {
  const res = await fetch("/api/eve-woo", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...payload }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Request failed");
  return data;
}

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

export default function WooEveButtonsChat({ toolbar, title, subtitle, welcome }: Props) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [busy, setBusy] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [suggesting, setSuggesting] = useState(false);
  const [orders, setOrders] = useState<OrderRow[]>([]);

  async function showTopOrders(label: string, body: object) {
    if (busy) return;
    setBusy(true);
    setEntries((prev) => [...prev, { kind: "text", role: "user", text: label }]);
    try {
      const list: OrderRow[] = await callEve("orders", body);
      setOrders(list);
      setEntries((prev) => [...prev, { kind: "orders", title: label, orders: list }]);
      const previous = suggestions;
      setSuggestions([]);
      setSuggesting(true);
      callEve("suggest", { title: label, avoid: previous, orders: list })
        .then((d) => setSuggestions(d.questions ?? []))
        .catch(() => {})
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
      const data = await callEve("answer", { question, orders });
      setEntries((prev) => [...prev, { kind: "text", role: "assistant", text: data.answer }]);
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
          onChange={() => {}}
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
            <button key={p.label} type="button" disabled={busy} onClick={() => showTopOrders(p.label, p.body)} className={buttonClass}>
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