// components/agui/flight-cards.tsx: Flight agent cards over AG-UI as json-render specs, drawn with the app's registry.
"use client";

import { ReportBlock } from "@/components/reports/ReportBlock";

type Ctx = { busy: boolean; send: (text: string) => void };
type El = { type: string; props: Record<string, unknown>; children: string[] };
type Spec = { root: string; elements: Record<string, El> };

const time = (iso?: string) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC" : "";

// A card with the given child elements (ids are assigned in order).
function cardSpec(title: string, children: El[]): Spec {
  const elements: Record<string, El> = {};
  const ids = children.map((el, i) => {
    elements[`e${i}`] = el;
    return `e${i}`;
  });
  elements.card = { type: "Card", props: { title }, children: ids };
  return { root: "card", elements };
}

// Label/value pairs as metric tiles in a 2-column grid (empty values skipped).
function metrics(rows: [string, unknown][]): El[] {
  const tiles = rows.filter(([, v]) => v !== undefined && v !== null && v !== "");
  const grid: El = { type: "Grid", props: { columns: 2 }, children: tiles.map((_, i) => `m${i}`) };
  return [grid, ...tiles.map(([label, value]) => ({ type: "MetricCard", props: { label, value: String(value) }, children: [] }))];
}

// Fixes child ids for metrics(): the grid's children are the tiles that follow it.
function withMetrics(title: string, rows: [string, unknown][]): Spec {
  const [grid, ...tiles] = metrics(rows);
  const elements: Record<string, El> = {
    card: { type: "Card", props: { title }, children: ["grid"] },
    grid: { ...grid, children: tiles.map((_, i) => `m${i}`) },
  };
  tiles.forEach((t, i) => (elements[`m${i}`] = t));
  return { root: "card", elements };
}

// Turns a flight tool part into a json-render spec, or null if it isn't drawn.
function flightSpec(part: any): Spec | null {
  if (part.toolName === "render_ui") return null; // fixed mode: ignore AI-made layouts
  if (part.state !== "output-available") return null;
  const out = part.output ?? {};

  switch (part.toolName) {
    case "search_flights": {
      const flights: any[] = out.flights ?? [];
      if (!flights.length) return cardSpec("Flights", [{ type: "Text", props: { content: "No flights found." }, children: [] }]);
      const table: El = {
        type: "Table",
        props: {
          title: "",
          columns: ["Flight", "Airline", "Departs", "Arrives", "Status", "Price"],
          rows: flights.map((f) => [f.flightNumber, f.airline, time(f.departure), time(f.arrival), f.status, `$${f.price}`]),
        },
        children: [],
      };
      const buttons: El[] = flights.map((f) => ({
        type: "Button",
        props: { label: `Book ${f.flightNumber}`, actionId: `send:Book flight ${f.flightNumber}` },
        children: [],
      }));
      const spec = cardSpec(out.message ?? "Flights", [table]);
      spec.elements.buttons = { type: "Grid", props: { columns: 3 }, children: buttons.map((_, i) => `b${i}`) };
      buttons.forEach((b, i) => (spec.elements[`b${i}`] = b));
      spec.elements.card.children.push("buttons");
      return spec;
    }
    case "book_flight":
      return withMetrics("Booking confirmed", [
        ["Confirmation", out.confirmationNumber],
        ["Flight", out.flightNumber ?? part.input?.flightNumber],
        ["Passenger", out.passengerName ?? part.input?.passengerName],
        ["Seat", out.seatNumber],
        ["Price", part.input?.price !== undefined ? `$${part.input.price}` : undefined],
      ]);
    case "check_flight_status":
      return withMetrics(`Flight ${out.flightNumber ?? ""} · ${out.status ?? ""}`, [
        ["Airline", out.airline],
        ["Route", out.from && out.to ? `${out.from} → ${out.to}` : undefined],
        ["Departs", time(out.departure)],
        ["Arrives", time(out.arrival)],
        ["Terminal", out.terminal],
        ["Gate", out.gate],
      ]);
    case "get_airport_info":
      return out.error
        ? withMetrics("Airport not found", [["Error", out.error], ["Try", out.suggestion]])
        : withMetrics(`${out.code ?? ""} · ${out.name ?? ""}`, [
            ["City", out.city],
            ["Time zone", out.timezone],
            ["Terminals", out.terminals],
            ["Average delay", out.averageDelay],
          ]);
    case "check_baggage_allowance":
      return withMetrics(`Baggage · ${out.airline ?? ""} ${out.class ?? ""}`, [
        ["Carry-on bags", out.carryOnBags],
        ["Checked bags", out.checkedBags],
        ["Max weight per bag", out.maxWeightPerBag],
        ["Oversize fee", out.oversizeFee],
      ]);
    default:
      return null;
  }
}

// Draws a spec with the app's json-render registry; a Button whose actionId starts with "send:" sends that text.
function SpecCard({ spec, busy, send }: { spec: Spec } & Ctx) {
  return (
    <div
      className="w-full"
      onClick={(e) => {
        if (busy) return;
        const id = (e.target as HTMLElement).closest("[data-action-id]")?.getAttribute("data-action-id");
        if (id?.startsWith("send:")) send(id.slice(5));
      }}
    >
      <ReportBlock spec={spec} />
    </div>
  );
}

export function flightCard(part: any, ctx: Ctx) {
  const spec = flightSpec(part);
  return spec ? <SpecCard spec={spec} {...ctx} /> : null;
}