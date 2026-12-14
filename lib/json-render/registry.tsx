"use client";

import { defineRegistry } from "@json-render/react";
import { catalog } from "./catalog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const gridCols: Record<number, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
};

export const { registry } = defineRegistry(catalog, {
  components: {
    Card: ({ props, children }) => (
      <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <h3 className="text-lg font-semibold tracking-tight">{props.title}</h3>
        <div className="mt-5 flex flex-col gap-6">{children}</div>
      </section>
    ),
    Grid: ({ props, children }) => (
      <div className={`grid grid-cols-1 gap-4 ${gridCols[props.columns] ?? gridCols[2]}`}>
        {children}
      </div>
    ),
    Text: ({ props }) => (
      <p className="text-sm text-muted-foreground">{props.content}</p>
    ),
    Button: ({ props, emit }) => (
      <button
        data-action-id={props.actionId}
        onClick={() => emit("press")}
        className="rounded-full border border-input px-4 py-2 text-sm hover:border-primary/50"
      >
        {props.label}
      </button>
    ),
    MetricCard: ({ props }) => (
      <div className="flex h-full min-h-[140px] flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-sm">
        <p className="text-base font-semibold text-foreground">{props.label}</p>
        <p className="mt-4 text-4xl font-semibold tabular-nums text-foreground">{props.value}</p>
      </div>
    ),
    Table: ({ props }) => (
      <div className="space-y-3">
        {props.title && <h4 className="text-sm font-semibold">{props.title}</h4>}
        <div className="rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                {props.columns.map((c, i) => (
                  <TableHead key={i} className={i > 0 ? "text-right" : ""}>{c}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {props.rows.map((row, r) => (
                <TableRow key={r}>
                  {row.map((cell, i) => (
                    <TableCell key={i} className={`capitalize tabular-nums ${i > 0 ? "text-right" : ""}`}>{cell}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    ),
    BarChart: ({ props }) => {
      const max = Math.max(1, ...props.values);
      // Each bar gets its own color.
      const palette = ["#7c3aed", "#db2777", "#0891b2", "#f59e0b", "#16a34a", "#dc2626", "#64748b"];
      return (
        <div>
          {props.title && <h4 className="mb-3 text-sm font-semibold">{props.title}</h4>}
          <div className="flex h-56 items-end gap-4">
            {props.labels.map((label, i) => (
              <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                <span className="text-sm font-medium tabular-nums">{props.values[i]}</span>
                <div className="flex h-40 w-full items-end">
                  <div
                    className="w-full rounded-t-md"
                    style={{ height: `${(props.values[i] / max) * 100}%`, background: palette[i % palette.length] }}
                  />
                </div>
                <span className="min-h-8 w-full text-center text-xs leading-tight text-muted-foreground">{label}</span>
              </div>
            ))}
          </div>
        </div>
      );
    },
    DonutChart: ({ props }) => {
      const total = props.values.reduce((s, v) => s + v, 0) || 1;
      const colors = ["#6366f1", "#22c55e", "#f59e0b", "#ef4444", "#06b6d4", "#a855f7", "#64748b"];
      let offset = 0;
      return (
        <div>
          {props.title && (
            <h4 className="mb-3 text-sm font-semibold">{props.title}</h4>
          )}
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <svg viewBox="0 0 42 42" className="h-48 w-48 shrink-0 -rotate-90">
              <circle cx="21" cy="21" r="15.9155" fill="transparent" stroke="#f4f4f5" strokeWidth="6" />
              {props.values.map((v, i) => {
                const pct = (v / total) * 100;
                const slice = (
                  <circle
                    key={i}
                    cx="21"
                    cy="21"
                    r="15.9155"
                    fill="transparent"
                    stroke={colors[i % colors.length]}
                    strokeWidth="6"
                    strokeDasharray={`${pct} ${100 - pct}`}
                    strokeDashoffset={-offset}
                  />
                );
                offset += pct;
                return slice;
              })}
            </svg>
            <ul className="flex w-full max-w-xs flex-col gap-2 text-sm">
              {props.labels.map((label, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: colors[i % colors.length] }}
                  />
                  <span className="capitalize text-muted-foreground">{label}</span>
                  <span className="ml-auto font-medium tabular-nums">{props.values[i]}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      );
    },
    ScatterChart: ({ props }) => {
      const pts = props.points;
      const title = props.title ? (
        <h4 className="mb-3 text-sm font-semibold">{props.title}</h4>
      ) : null;
      if (!pts.length) {
        return (
          <div>
            {title}
            <p className="text-sm text-muted-foreground">No data to chart.</p>
          </div>
        );
      }
      const maxX = Math.max(1, ...pts.map((p) => p.x));
      const maxY = Math.max(1, ...pts.map((p) => p.y));
      const W = 560;
      const H = 280;
      const L = 56;
      const R = 16;
      const T = 16;
      const B = 40;
      const sx = (x: number) => L + (x / maxX) * (W - L - R);
      const sy = (y: number) => H - B - (y / maxY) * (H - T - B);
      const ticks = [0, 0.5, 1];
      return (
        <div>
          {title}
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
            {ticks.map((t) => (
              <g key={`y${t}`}>
                <line
                  x1={L}
                  x2={W - R}
                  y1={H - B - t * (H - T - B)}
                  y2={H - B - t * (H - T - B)}
                  stroke="#f4f4f5"
                />
                <text
                  x={L - 8}
                  y={H - B - t * (H - T - B) + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#71717a"
                >
                  {Math.round(t * maxY).toLocaleString("en-MY")}
                </text>
              </g>
            ))}
            {ticks.map((t) => (
              <text
                key={`x${t}`}
                x={L + t * (W - L - R)}
                y={H - B + 16}
                textAnchor="middle"
                fontSize="11"
                fill="#71717a"
              >
                {Math.round(t * maxX)}
              </text>
            ))}
            <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="#d4d4d8" />
            <line x1={L} y1={T} x2={L} y2={H - B} stroke="#d4d4d8" />
            {pts.map((p, i) => (
              <circle
                key={i}
                cx={sx(p.x)}
                cy={sy(p.y)}
                r="5"
                fill="#6366f1"
                fillOpacity="0.75"
              />
            ))}
            <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" fontSize="11" fill="#71717a">
              Items per order
            </text>
            <text x={L} y={10} fontSize="11" fill="#71717a">
              Order total (MYR)
            </text>
          </svg>
        </div>
      );
    },
    StoryCard: ({ props }) => {
      const paragraphs = props.text.split(/\n+/).filter((line) => line.trim());
      return (
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="h-1.5 bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500" />
          <div className="p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              AI summary
            </p>
            <h4 className="mt-1 text-xl font-semibold tracking-tight">{props.title}</h4>
            <div className="mt-4 space-y-4 text-[15px] leading-7 text-foreground">
              {paragraphs.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          </div>
        </section>
      );
    },
  },
});