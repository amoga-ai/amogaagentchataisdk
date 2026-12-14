// components/PopupMenu.tsx: Pill button with a dropdown that opens upward. Options can be disabled and are shown greyed out.
"use client";

import { useEffect, useRef, useState } from "react";

export type MenuOption = { value: string; label: string; disabled?: boolean };

export default function PopupMenu({
  prefix,
  value,
  options,
  onChange,
  disabled,
}: {
  prefix: string;
  value: string;
  options: MenuOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = options.find((o) => o.value === value)?.label ?? value;

  // Close the menu when the user clicks anywhere outside it.
  useEffect(() => {
    function onPointerDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition hover:bg-muted disabled:opacity-40"
      >
        <span className="text-muted-foreground">{prefix}:</span>
        <span className="font-medium text-foreground">{current}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className={`h-3.5 w-3.5 text-muted-foreground transition ${open ? "rotate-180" : ""}`}
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute bottom-full left-0 z-20 mb-2 min-w-[14rem] overflow-hidden rounded-xl border border-border bg-card p-1 shadow-lg"
        >
          {options.map((o) => {
            const selected = o.value === value;
            return (
              <button
                key={o.value}
                type="button"
                role="option"
                aria-selected={selected}
                disabled={o.disabled}
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${
                  o.disabled
                    ? "cursor-not-allowed text-muted-foreground"
                    : selected
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-muted"
                }`}
              >
                <span className="truncate">{o.label}</span>
                {selected && !o.disabled && <span aria-hidden="true">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}