import type { A2ATaskResponse } from "@agent-portal/shared-schemas";
import type { AgentContext, SourceReference } from "@agent-portal/shared-types";

export type PlannedAgent = "newBusiness" | "inforce" | "commission" | "forms";

export interface PlannedTask {
  agent: PlannedAgent;
  intent: string;
  input: Record<string, unknown>;
}

export interface MasterGraphState {
  query: string;
  context: AgentContext;
  policyNumber?: string;
  plan: PlannedTask[];
  results: Partial<Record<PlannedAgent, A2ATaskResponse>>;
  sources: SourceReference[];
  limitations: string[];
  answer: string;
}
