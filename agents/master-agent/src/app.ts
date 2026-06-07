import Fastify from "fastify";
import type { A2ATransport } from "@agent-portal/shared-a2a";
import { InvokeRequestSchema } from "@agent-portal/shared-schemas";
import { healthResponse } from "@agent-portal/shared-utils";
import { getMasterAgentConfig, type MasterAgentConfig } from "./config/env.js";
import { selectDisplayAnswer } from "./formatting/answer.js";
import { createMasterGraph } from "./graph/index.js";
import { createLocalLlmClient, type LocalLlmClient } from "./llm/client.js";

interface AppOptions {
  config?: MasterAgentConfig;
  transport?: A2ATransport;
  llmClient?: LocalLlmClient;
}

export async function createApp(options: AppOptions = {}) {
  const config = options.config ?? getMasterAgentConfig();
  const graph = createMasterGraph({ config, transport: options.transport });
  const llmClient = options.llmClient ?? createLocalLlmClient(config.localLlm);
  const app = Fastify({ logger: process.env.NODE_ENV !== "test" });

  app.get("/health", async () => healthResponse("master-agent"));

  app.get("/metadata", async () => ({
    service: "master-agent",
    version: "0.1.0",
    capabilities: ["direct-rest", "langgraph-planning", "a2a-orchestration", "local-llm-response-shaping"],
    orchestrationRule: "Master Agent calls Specialized Agents through A2A only.",
    localLlm: {
      baseUrl: config.localLlm.baseUrl,
      tcpPort: config.localLlm.tcpPort,
      defaultModel: config.localLlm.defaultModel,
      availableModels: config.localLlm.availableModels
    }
  }));

  app.post("/api/invoke", async (request) => {
    const body = InvokeRequestSchema.parse(request.body);
    const query = body.message ?? body.query ?? "";
    const result = await graph.invoke({
      query,
      context: body.context,
      policyNumber: undefined,
      plan: [],
      results: {},
      sources: [],
      limitations: [],
      answer: ""
    });

    const selectedModel = body.model || config.localLlm.defaultModel;
    let answer = result.answer;
    let modelUsed: string | undefined;
    const limitations = [...result.limitations];

    if (llmClient) {
      try {
        const llmResult = await llmClient.complete({
          model: selectedModel,
          question: query,
          groundedAnswer: result.answer,
          sources: result.sources,
          limitations: result.limitations
        });
        answer = selectDisplayAnswer(llmResult.answer, result.answer);
        modelUsed = llmResult.model;
      } catch (error) {
        limitations.push(
          `Local LLM unavailable; returned grounded deterministic answer. ${
            error instanceof Error ? error.message : "Unknown local LLM error."
          }`
        );
      }
    }

    return {
      answer,
      data: {
        policyNumber: result.policyNumber,
        plan: result.plan,
        results: result.results,
        localLlm: {
          baseUrl: config.localLlm.baseUrl,
          requestedModel: selectedModel,
          modelUsed
        }
      },
      sources: result.sources,
      limitations
    };
  });

  return app;
}
