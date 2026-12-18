# amogaagentchataisdk

AI SDK chat (AI SDK 7.1, Next.js) for amoga agents. Every agent talks AG-UI to its Eve agent; results show as json-render cards that open in an editor panel.

## Agents

Listed in `lib/agents/agents.json`, all with `"transport": "ag-ui"`:
- Flight Booking (AI), Woo Sales (bot), Woo Sales Analyst (AI)

Each agent's login comes from env: `<AGENT_ID>_USER` and `<AGENT_ID>_PASSWORD` (for example `WOO_SALES_USER`).

To add an agent: add an entry to `agents.json` and its two env values. Its results get the generic card UI automatically.

## How it works

- `app/page.tsx`: agent picker + chat
- `components/AgentChat.tsx`: messages, questions (buttons or typed answers), tool results as cards
- `app/api/agents/[id]/agui`: AG-UI bridge (agent events → AI SDK stream)
- `lib/json-render/report-layout.ts`: generic card layout for any tool result
- `components/agui/flight-cards.tsx`: flight's own cards (Book buttons)

## Run

    pnpm install
    cp .env.example .env.local   # fill in the values
    pnpm dev