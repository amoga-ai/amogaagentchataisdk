// lib/json-render/report-layout.ts: Builds json-render specs for WooCommerce report results, and reads report data out of tool results.
type SalesDay = { sales: string; orders: number };

// Reads report rows from a tool result. The result can be plain rows, a JSON string, or an MCP text block holding JSON.
export function reportRows(output: unknown): unknown {
    if (Array.isArray(output)) return output;
    if (typeof output === "string") {
        try { return JSON.parse(output); } catch { return output; }
    }
    const content = (output as { content?: { type: string; text?: string }[] })?.content;
    const text = content?.find((c) => c.type === "text")?.text;
    if (text) {
        try { return JSON.parse(text); } catch { return output; }
    }
    return output;
}

// Sales report: total sales and orders as number tiles, then a table of the days that had orders.
function salesSpec(output: unknown) {
    const report = (Array.isArray(output) ? output[0] : output) as
        | { total_sales?: string; total_orders?: number; totals?: Record<string, SalesDay> }
        | undefined;
    const rows = Object.entries(report?.totals ?? {})
        .filter(([, d]) => d.orders > 0)
        .map(([day, d]) => [day, d.sales, String(d.orders)]);
    const body = rows.length
        ? { type: "Table", props: { title: "Days with orders", columns: ["Day", "Sales", "Orders"], rows }, children: [] }
        : { type: "Text", props: { content: "No sales in this period." }, children: [] };
    return {
        root: "card",
        elements: {
            card: { type: "Card", props: { title: "Sales" }, children: ["kpis", "body"] },
            kpis: { type: "Grid", props: { columns: 2 }, children: ["sales", "orders"] },
            sales: { type: "MetricCard", props: { label: "Total sales", value: report?.total_sales ?? "0.00" }, children: [] },
            orders: { type: "MetricCard", props: { label: "Orders", value: String(report?.total_orders ?? 0) }, children: [] },
            body,
        },
    };
}

// Order, product, customer and coupon totals: a table of rows, then a bar chart.
function totalsSpec(tool: string, output: unknown) {
    const titles: Record<string, string> = {
        woocommerce__get_orders_report: "Orders by status",
        woocommerce__get_products_report: "Products by type",
        woocommerce__get_customers_report: "Customers",
        woocommerce__get_coupons_report: "Coupons by type",
    };
    const rows = (Array.isArray(output) ? output : ((output as { statuses?: unknown })?.statuses ?? [])) as { name: string; total: number; percent?: number }[];
    const shown = rows.filter((r) => r.total > 0);
    // Order rows carry a percent share, so they get a Status / Count / Share table. Other reports get Name / Total.
    const hasPercent = shown.some((r) => r.percent !== undefined);
    const tableColumns = hasPercent ? ["Status", "Count", "Share"] : ["Name", "Total"];
    const tableRows = shown.map((r) => (hasPercent ? [r.name, String(r.total), `${r.percent ?? 0}%`] : [r.name, String(r.total)]));

    if (!shown.length) {
        return { root: "card", elements: { card: { type: "Card", props: { title: titles[tool] ?? "Report" }, children: ["none"] }, none: { type: "Text", props: { content: "No data yet." }, children: [] } } };
    }

    return {
        root: "card",
        elements: {
            card: { type: "Card", props: { title: titles[tool] ?? "Report" }, children: ["table", "chart"] },
            table: { type: "Table", props: { title: "", columns: tableColumns, rows: tableRows }, children: [] },
            chart: {
                type: "BarChart",
                props: {
                    title: "",
                    labels: shown.map((r) => r.name),
                    values: shown.map((r) => r.total),
                },
                children: [],
            },
        },
    };
}

// Picks the right layout for each WooCommerce report tool.
export function reportSpec(tool: string, output: unknown) {
    if (tool === "woocommerce__get_sales_report") return salesSpec(output);
    return totalsSpec(tool, output);
}

// Builds a spec from an AI SDK tool result, accepting tool names with or without the woocommerce__ prefix.
const KNOWN_REPORTS = new Set(["get_sales_report", "get_orders_report", "get_products_report", "get_customers_report", "get_coupons_report"]);

// "total_sales" → "Total sales"
const label = (key: string) =>
    key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim().toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

// One table cell: lists of simple values are joined, nested objects shown short.
const cell = (v: unknown): string =>
    v === null || v === undefined ? ""
    : Array.isArray(v) ? (v.every((x) => typeof x !== "object") ? v.join(", ") : `${v.length} items`)
    : typeof v === "object" ? JSON.stringify(v)
    : String(v);

// A table from a list of records (columns from the records' keys, at most 8).
function tableOf(rows: Record<string, unknown>[], title = "") {
    const cols = Array.from(new Set(rows.flatMap((r) => Object.keys(r)))).slice(0, 8);
    return { type: "Table", props: { title, columns: cols.map(label), rows: rows.map((r) => cols.map((c) => cell(r[c]))) }, children: [] };
}

const isRecordList = (v: unknown): v is Record<string, unknown>[] =>
    Array.isArray(v) && v.length > 0 && v.every((r) => r && typeof r === "object" && !Array.isArray(r));

// Generic card for any agent's tool result: a list → table; an object → number tiles + a table per list inside it.
export function genericSpec(toolName: string, output: unknown) {
    const elements: Record<string, any> = {};
    const children: string[] = [];
    if (isRecordList(output)) {
        elements.t = tableOf(output);
        children.push("t");
    } else if (output && typeof output === "object" && !Array.isArray(output)) {
        const entries = Object.entries(output as Record<string, unknown>).filter(([k]) => k !== "ok");
        const simple = entries.filter(([, v]) => v === null || typeof v !== "object");
        if (simple.length) {
            elements.kpis = { type: "Grid", props: { columns: 2 }, children: simple.map((_, i) => `k${i}`) };
            simple.forEach(([k, v], i) => (elements[`k${i}`] = { type: "MetricCard", props: { label: label(k), value: cell(v) }, children: [] }));
            children.push("kpis");
        }
        entries.forEach(([k, v], i) => {
            if (isRecordList(v)) {
                elements[`t${i}`] = tableOf(v, label(k));
                children.push(`t${i}`);
            }
        });
    } else if (output !== null && output !== undefined && output !== "") {
        elements.text = { type: "Text", props: { content: cell(output) }, children: [] };
        children.push("text");
    }
    if (!children.length) {
        elements.none = { type: "Text", props: { content: "No data yet." }, children: [] };
        children.push("none");
    }
    elements.card = { type: "Card", props: { title: label(toolName.replace(/^[a-z0-9]+__/i, "")) }, children };
    return { root: "card", elements };
}

// Builds a spec from any AI SDK tool result: Woo report tools keep their layouts, everything else is generic.
export function toolPartSpec(toolName: string, output: unknown) {
    const base = toolName.replace(/^(woocommerce|woo)__/, "");
    if (KNOWN_REPORTS.has(base)) return reportSpec(`woocommerce__${base}`, reportRows(output));
    return genericSpec(toolName, reportRows(output));
}

export function combineSpecs(specs: { elements: Record<string, any> }[], title: string) {
    const elements: Record<string, any> = {};
    const children: string[] = [];
    specs.forEach((spec, n) => {
        const rename = (id: string) => `r${n}_${id}`;
        for (const [id, el] of Object.entries(spec.elements)) {
            if (id === "card") continue;
            elements[rename(id)] = { ...el, children: (el.children ?? []).map(rename) };
        }
        children.push(...(spec.elements.card.children ?? []).map(rename));
    });
    elements.card = { type: "Card", props: { title }, children };
    return { root: "card", elements };
}