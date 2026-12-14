// components/ChatShell.tsx: Shared chat layout. Header with title and account menu, message column, and input footer with the menus under the input.
"use client";

import type { FormEvent, ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function ChatShell({
  topBar,
  title,
  subtitle,
  footer,
  children,
}: {
  topBar?: ReactNode;
  title: string;
  subtitle?: string;
  footer: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex h-screen flex-col bg-card text-foreground">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-border bg-card px-4 py-3">
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold">{title}</h1>
          {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-3">{topBar}</div>
      </header>
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6">{children}</div>
      </main>
      <footer className="border-t border-border bg-card px-4 py-3">
        <div className="mx-auto max-w-3xl">{footer}</div>
      </footer>
    </div>
  );
}

// One chat message. Both sides align left, as in Slack and Telegram. User messages get a light blue bubble, and assistant text is rendered as markdown.
export function Bubble({ role, children }: { role: "user" | "assistant"; children: ReactNode }) {
  const mine = role === "user";
  // Assistant text is rendered as markdown, so tables and bold text display properly.
  const markdown = !mine && typeof children === "string";
  return (
    <div className="flex justify-start">
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${mine
            ? "whitespace-pre-wrap bg-primary text-primary-foreground"
            : "bg-muted text-foreground [&_table]:my-2 [&_td]:border [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:px-2 [&_th]:py-1 [&_p]:my-2"
          }`}
      >
        {markdown ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown> : children}
      </div>
    </div>
  );
}

// The input bar. Optional chips sit above it, and the toolbar (model and agent menus) sits below it.
export function ChatInput({
  value,
  onChange,
  onSubmit,
  disabled,
  placeholder,
  chips,
  toolbar,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
  disabled?: boolean;
  placeholder?: string;
  chips?: ReactNode;
  toolbar?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      {chips}
      <form
        onSubmit={onSubmit}
        className="flex items-center gap-2 rounded-2xl border border-input bg-card p-1.5 shadow-sm focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/20"
      >
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          placeholder={placeholder}
          className="flex-1 bg-transparent px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
        />
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:bg-secondary disabled:text-muted-foreground"
        >
          Send
        </button>
      </form>
      {toolbar}
    </div>
  );
}