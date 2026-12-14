"use client";

// components/ExportPanel.tsx: Right panel for the non-AI Eve agent. PDF shows in the viewer, CSV as text, and Word, Excel, and PowerPoint as the HTML that officeparser builds from each file. Each tab has a download button for its file.
import { useEffect, useState } from "react";

const MIN_PANEL = 320;
const MIN_CHAT = 320;

const FORMATS = [
    { id: "csv", label: "CSV" },
    { id: "xlsx", label: "Excel" },
    { id: "docx", label: "Word" },
    { id: "pptx", label: "PPT" },
    { id: "pdf", label: "PDF" },
] as const;
type FormatId = (typeof FORMATS)[number]["id"];
const HTML_PREVIEW: FormatId[] = ["xlsx", "docx", "pptx"];

// Sends a JSON request to one of our routes and fails on an error reply.
async function postJson(path: string, body: unknown): Promise<Response> {
    const res = await fetch(path, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return res;
}

export default function ExportPanel({
    title,
    spec,
    onClose,
    width,
    onWidthChange
}: {
    title: string;
    spec: any;
    onClose: () => void;
    width: number;
    onWidthChange: (w: number) => void;
}) {
    const [format, setFormat] = useState<FormatId>("csv");
    const [view, setView] = useState<{ html?: string; url?: string; text?: string; error?: string }>({});
    const table: any = Object.values(spec?.elements ?? {}).find((e: any) => e.type === "Table");
    const columns: string[] = table?.props?.columns ?? [];
    const rows: (string | number)[][] = table?.props?.rows ?? [];
    const slug = title.toLowerCase().replace(/\s+/g, "-");
    const label = FORMATS.find((f) => f.id === format)?.label ?? format;

    // Loads the view for the chosen tab, and frees the old file's URL when the tab changes.
    useEffect(() => {
        let cancelled = false;
        let objectUrl: string | undefined;
        setView({});
        const load = async () => {
            if (HTML_PREVIEW.includes(format)) {
                const res = await postJson("/api/export/preview", { format, title, columns, rows });
                const html = await res.text();
                if (!cancelled) setView({ html });
                return;
            }
            const res = await postJson("/api/export", { format, title, columns, rows });
            const blob = await res.blob();
            objectUrl = URL.createObjectURL(blob);
            const text = format === "csv" ? await blob.text() : undefined;
            if (!cancelled) setView({ url: objectUrl, text });
        };
        load().catch((e) => {
            if (!cancelled) setView({ error: e.message });
        });
        return () => {
            cancelled = true;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [format, title, spec]);

    // Downloads the file for the chosen tab.
    async function saveFile() {
        const res = await postJson("/api/export", { format, title, columns, rows });
        const url = URL.createObjectURL(await res.blob());
        const link = document.createElement("a");
        link.href = url;
        link.download = `${slug}.${format}`;
        link.click();
        URL.revokeObjectURL(url);
    }

    function startResize(e: { preventDefault: () => void }) {
        e.preventDefault();
        const move = (ev: PointerEvent) => {
            const next = window.innerWidth - ev.clientX;
            onWidthChange(Math.min(Math.max(next, MIN_PANEL), window.innerWidth - MIN_CHAT));
        };
        const up = () => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", up);
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
    }

    return (
        <div
            className="fixed inset-0 z-50 flex flex-col border-l border-input bg-card md:relative md:inset-auto md:z-auto md:h-screen"
            style={typeof window !== "undefined" && window.innerWidth >= 768 ? { width } : undefined}>
            <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize panel"
                onPointerDown={startResize}
                className="absolute inset-y-0 -left-1 z-10 hidden w-2 cursor-col-resize hover:bg-muted md:block"
            />
            <div className="flex items-center justify-between border-b border-border p-4">
                <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-foreground">{title}</h3>
                    <p className="text-xs text-muted-foreground">Report</p>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close"
                    className="rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-muted"
                >
                    ✕
                </button>
            </div>

            <div className="flex flex-wrap gap-1 border-b border-border p-2">
                {FORMATS.map((f) => (
                    <button
                        key={f.id}
                        type="button"
                        onClick={() => setFormat(f.id)}
                        className={`rounded-md px-3 py-1 text-sm ${format === f.id
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:bg-muted"
                            }`}
                    >
                        {f.label}
                    </button>
                ))}
            </div>

            <div className="min-h-0 flex-1 p-4">
                {view.error && <p className="text-sm text-red-600">{view.error}</p>}
                {!view.error && !view.html && !view.url && (
                    <p className="text-sm text-muted-foreground">Building the {label} file…</p>
                )}
                {view.url && format === "pdf" && (
                    <iframe src={view.url} title="PDF preview" className="h-full w-full rounded-md border border-border" />
                )}
                {view.url && format === "csv" && (
                    <pre className="whitespace-pre-wrap text-xs text-foreground">{view.text}</pre>
                )}
                {view.html && (
                    <iframe
                        srcDoc={view.html}
                        sandbox="allow-scripts"
                        title={`${label} preview`}
                        className="h-full w-full rounded-md border border-border bg-card"
                    />
                )}
            </div>

            <div className="flex justify-end border-t border-border p-3">
                <button
                    type="button"
                    onClick={saveFile}
                    className="rounded-md border border-input bg-card px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted"
                >
                    Download {label}
                </button>
            </div>
        </div>
    );
}