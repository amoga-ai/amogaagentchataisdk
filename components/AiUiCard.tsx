// components/AiUiCard.tsx: draws the AI-generated json-render spec (data-ai-ui from the agent's render_ui) with the app theme; buttons send their message back to the agent.
"use client";

import { JSONUIProvider, Renderer, defineRegistry } from "@json-render/react";
import { defineCatalog } from "@json-render/core";
import { schema } from "@json-render/react/schema";
import { createContext, useContext, type ReactNode } from "react";
import { z } from "zod";

// Same blocks as the agent's ui-catalog.ts and the Eve web chat.
const catalog = defineCatalog(schema, {
  components: {
    Card: { props: z.object({ title: z.string() }), description: "Card with a heading" },
    Text: { props: z.object({ text: z.string() }), description: "Short text" },
    Fields: { props: z.object({ items: z.array(z.object({ label: z.string(), value: z.string() })) }), description: "Label/value pairs" },
    Table: { props: z.object({ columns: z.array(z.string()), rows: z.array(z.array(z.string())) }), description: "Table" },
    Metric: { props: z.object({ label: z.string(), value: z.string() }), description: "One key number" },
    Buttons: { props: z.object({ items: z.array(z.object({ label: z.string(), message: z.string() })) }), description: "Next-step buttons" },
  },
  actions: {},
});

// Lets Buttons send a chat message.
const SendContext = createContext<{ send: (text: string) => void; disabled: boolean } | null>(null);

function ActionButtons({ items }: { items: { label: string; message: string }[] }) {
  const ctx = useContext(SendContext);
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          disabled={!ctx || ctx.disabled}
          onClick={() => ctx?.send(item.message)}
          className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

const { registry } = defineRegistry(catalog, {
  components: {
    Card: ({ props, children }: { props: { title: string }; children?: ReactNode }) => (
      <section className="flex w-full flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h3 className="font-semibold text-foreground">{props.title}</h3>
        <div className="h-px bg-border" />
        {children}
      </section>
    ),
    Text: ({ props }: { props: { text: string } }) => <p className="text-sm text-foreground">{props.text}</p>,
    Fields: ({ props }: { props: { items: { label: string; value: string }[] } }) => (
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
        {props.items.map((item) => (
          <div key={item.label} className="contents">
            <dt className="text-muted-foreground">{item.label}</dt>
            <dd className="text-foreground">{item.value}</dd>
          </div>
        ))}
      </dl>
    ),
    Table: ({ props }: { props: { columns: string[]; rows: string[][] } }) => (
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="text-muted-foreground">
            <tr>{props.columns.map((c) => <th key={c} className="px-3 py-2 text-left font-medium">{c}</th>)}</tr>
          </thead>
          <tbody>
            {props.rows.map((row, r) => (
              <tr key={r} className="border-t border-border">
                {row.map((cell, i) => <td key={i} className="px-3 py-2 text-foreground">{cell}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ),
    Metric: ({ props }: { props: { label: string; value: string } }) => (
      <div className="rounded-xl border border-border p-3">
        <div className="text-xs text-muted-foreground">{props.label}</div>
        <div className="text-2xl font-semibold text-foreground">{props.value}</div>
      </div>
    ),
    Buttons: ({ props }: { props: { items: { label: string; message: string }[] } }) => <ActionButtons items={props.items} />,
  },
});

export default function AiUiCard({ spec, onSend, disabled }: { spec: unknown; onSend: (text: string) => void; disabled: boolean }) {
  if (!spec || typeof spec !== "object") return null;
  return (
    <div className="w-full max-w-2xl">
      <SendContext.Provider value={{ send: onSend, disabled }}>
        <JSONUIProvider registry={registry}>
          <Renderer spec={spec as never} registry={registry} />
        </JSONUIProvider>
      </SendContext.Provider>
    </div>
  );
}