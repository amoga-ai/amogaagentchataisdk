// app/page.tsx: Chat page. Holds the selected agent and shows its chat; every agent talks to its Eve agent over AG-UI.
"use client";

import { useState } from "react";
import agents from "@/lib/agents/agents.json";
import type { Agent } from "@/components/AgentSelector";
import { MODEL_OPTIONS } from "@/lib/agents/models";
import ChatToolbar from "@/components/ChatToolbar";
import AgentChat from "@/components/AgentChat";
import { ArtifactProvider } from "@/components/ArtifactProvider";
import { flightCard } from "@/components/agui/flight-cards";
// import { PRESETS } from "@/lib/presets/presets";

export default function Page() {
  const list = agents as Agent[];
  const [agentId, setAgentId] = useState(list[0].id);
  const [model, setModel] = useState(MODEL_OPTIONS[0]?.value ?? "");
  const agent = list.find((a) => a.id === agentId) ?? list[0];

  // Each agent picks its own model, so the model picker is shown but disabled.
  const toolbar = <ChatToolbar agentId={agent.id} onAgentChange={setAgentId} model={model} onModelChange={setModel} modelDisabled />;

  // The provider holds the open report, so the editor panel lives beside the chat.
  return (
    <ArtifactProvider key={agent.id}>
      <AgentChat
        key={agent.id}
        agentId={agent.id}
        api={`/api/agents/${agent.id}/agui`}
        title={agent.name}
        subtitle={agent.description}
        toolbar={toolbar}
        welcome={agent.welcome}
        // presets={(agent as { presets?: boolean }).presets ? PRESETS.map(({ id, label }) => ({ id, label })) : []}
        renderTool={agent.id === "flight-agui" ? flightCard : undefined}
        placeholder="Type a message"
      />
    </ArtifactProvider>
  );
}