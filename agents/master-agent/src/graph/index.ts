import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import type { A2ATransport } from "@agent-portal/shared-a2a";
import type { AgentContext, SourceReference } from "@agent-portal/shared-types";
import type { MasterAgentConfig } from "../config/env.js";
import { createOrchestratorNode } from "./orchestrator.node.js";
import { plannerNode } from "./planner.node.js";
import { responderNode } from "./responder.node.js";
import type { MasterGraphState, PlannedTask } from "./types.js";
import { validatorNode } from "./validator.node.js";

const StateAnnotation = Annotation.Root({
  query: Annotation<string>(),
  context: Annotation<AgentContext>({
    reducer: (_current, next) => next,
    default: () => ({})
  }),
  policyNumber: Annotation<string | undefined>({
    reducer: (_current, next) => next,
    default: () => undefined
  }),
  plan: Annotation<PlannedTask[]>({
    reducer: (_current, next) => next,
    default: () => []
  }),
  results: Annotation<MasterGraphState["results"]>({
    reducer: (_current, next) => next,
    default: () => ({})
  }),
  sources: Annotation<SourceReference[]>({
    reducer: (_current, next) => next,
    default: () => []
  }),
  limitations: Annotation<string[]>({
    reducer: (_current, next) => next,
    default: () => []
  }),
  answer: Annotation<string>({
    reducer: (_current, next) => next,
    default: () => ""
  })
});

interface MasterGraphOptions {
  config: MasterAgentConfig;
  transport?: A2ATransport;
}

export function createMasterGraph(options: MasterGraphOptions) {
  return new StateGraph(StateAnnotation)
    .addNode("planner", plannerNode)
    .addNode("orchestrator", createOrchestratorNode(options))
    .addNode("validator", validatorNode)
    .addNode("responder", responderNode)
    .addEdge(START, "planner")
    .addEdge("planner", "orchestrator")
    .addEdge("orchestrator", "validator")
    .addEdge("validator", "responder")
    .addEdge("responder", END)
    .compile();
}
