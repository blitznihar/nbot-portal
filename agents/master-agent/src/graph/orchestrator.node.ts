import { randomUUID } from "node:crypto";
import type { A2ATransport } from "@agent-portal/shared-a2a";
import { postA2ATask } from "@agent-portal/shared-a2a";
import type { AgentContext } from "@agent-portal/shared-types";
import type { MasterAgentConfig } from "../config/env.js";
import type { MasterGraphState, PlannedAgent } from "./types.js";

export interface OrchestratorDependencies {
  config: MasterAgentConfig;
  transport?: A2ATransport;
}

const agentUrlKey: Record<PlannedAgent, keyof MasterAgentConfig["a2aUrls"]> = {
  newBusiness: "newBusiness",
  inforce: "inforce",
  commission: "commission",
  forms: "forms"
};

export function createOrchestratorNode(dependencies: OrchestratorDependencies) {
  const transport = dependencies.transport ?? postA2ATask;

  return async function orchestratorNode(state: MasterGraphState): Promise<Partial<MasterGraphState>> {
    const results: MasterGraphState["results"] = {};
    const limitations: string[] = [...state.limitations];

    for (const planned of state.plan) {
      const url = dependencies.config.a2aUrls[agentUrlKey[planned.agent]];
      try {
        results[planned.agent] = await transport(url, {
          taskId: randomUUID(),
          intent: planned.intent,
          input: planned.input,
          context: state.context as AgentContext
        });
      } catch (error) {
        limitations.push(
          `${planned.agent} A2A call failed: ${error instanceof Error ? error.message : "unknown transport error"}`
        );
      }
    }

    return { results, limitations };
  };
}
