import cors from "@fastify/cors";
import Fastify from "fastify";
import { z } from "zod";
import { healthResponse } from "@agent-portal/shared-utils";
import { getApiGatewayConfig, type ApiGatewayConfig } from "./config/env.js";
import { createAgentHttpClient, type AgentHttpClient } from "./clients/agentClient.js";
import {
  createDocumentMasterClient,
  isDocumentMasterUnavailableAnswer,
  isDocumentQuestion,
  shouldEnrichPolicyQuestionWithDocuments,
  type AgentAnswer,
  type DocumentMasterClient,
  type PortalChatBody
} from "./clients/documentMasterClient.js";

type SourceReference = AgentAnswer["sources"][number];

interface AppOptions {
  config?: ApiGatewayConfig;
  client?: AgentHttpClient;
  documentClient?: DocumentMasterClient;
}

const ChatBodySchema = z.object({
  message: z.string(),
  model: z.string().optional(),
  context: z
    .object({
      agentId: z.string().optional(),
      userId: z.string().optional(),
      correlationId: z.string().optional()
    })
    .default({})
});

export async function createApp(options: AppOptions = {}) {
  const config = options.config ?? getApiGatewayConfig();
  const client = options.client ?? createAgentHttpClient();
  const documentClient = options.documentClient ?? createDocumentMasterClient(config.documentMaster);
  const app = Fastify({ logger: process.env.NODE_ENV !== "test" });

  await app.register(cors, {
    origin: true
  });

  app.get("/health", async () => healthResponse("api-gateway"));

  app.get("/api/new-business/policies", async () =>
    client.invoke(config.agents.newBusiness, {
      intent: "listSubmittedPolicies",
      context: {}
    })
  );

  app.get("/api/new-business/policies/:policyNumber", async (request) => {
    const { policyNumber } = request.params as { policyNumber: string };
    return client.invoke(config.agents.newBusiness, {
      intent: "getPolicyStatus",
      input: { policyNumber },
      context: {}
    });
  });

  app.get("/api/inforce/policies", async () =>
    client.invoke(config.agents.inforce, {
      intent: "listInforcePolicies",
      context: {}
    })
  );

  app.get("/api/inforce/policies/:policyNumber", async (request) => {
    const { policyNumber } = request.params as { policyNumber: string };
    return client.invoke(config.agents.inforce, {
      intent: "getInforcePolicy",
      input: { policyNumber },
      context: {}
    });
  });

  app.get("/api/commissions", async (request) => {
    const { agentId } = request.query as { agentId?: string };
    return client.invoke(config.agents.commission, {
      intent: "listCommissions",
      context: { agentId }
    });
  });

  app.get("/api/commissions/policy/:policyNumber", async (request) => {
    const { policyNumber } = request.params as { policyNumber: string };
    const { agentId } = request.query as { agentId?: string };
    return client.invoke(config.agents.commission, {
      intent: "getCommissionByPolicy",
      input: { policyNumber },
      context: { agentId }
    });
  });

  app.get("/api/forms/search", async (request) => {
    const { q } = request.query as { q?: string };
    return client.invoke(config.agents.forms, {
      intent: "searchForms",
      input: { q: q ?? "" },
      context: {}
    });
  });

  app.post("/api/chat", async (request) => {
    const body = ChatBodySchema.parse(request.body) as PortalChatBody;
    if (isDocumentQuestion(body.message)) {
      return documentClient.answerQuestion(body);
    }
    if (shouldEnrichPolicyQuestionWithDocuments(body.message)) {
      const [portalAnswer, documentAnswer] = await Promise.all([
        client.invoke(config.masterAgentUrl, body) as Promise<AgentAnswer>,
        documentClient.answerQuestion(body)
      ]);
      return mergeDocumentSources(portalAnswer, documentAnswer);
    }
    return client.invoke(config.masterAgentUrl, body);
  });

  return app;
}

function mergeDocumentSources(portalAnswer: AgentAnswer, documentAnswer: AgentAnswer): AgentAnswer {
  if (isDocumentMasterUnavailableAnswer(documentAnswer)) {
    return portalAnswer;
  }

  const documentSources = uniqueSources(documentAnswer.sources.filter((source) => source.system === "DocumentMaster"));
  if (!documentSources.length) {
    return portalAnswer;
  }

  const sourceLines = documentSources.map((source) => {
    const label = [source.collection, source.recordId].filter(Boolean).join(": ");
    return `- ${label || "Document"}${source.url ? `\n  ${source.url}` : ""}`;
  });

  return {
    ...portalAnswer,
    answer: [portalAnswer.answer, ["Document Sources:", ...sourceLines].join("\n")].join("\n\n"),
    data: {
      ...(isObjectRecord(portalAnswer.data) ? portalAnswer.data : { portal: portalAnswer.data }),
      document: documentAnswer.data
    },
    sources: uniqueSources([...portalAnswer.sources, ...documentSources]),
    limitations: [
      ...(portalAnswer.limitations ?? []),
      ...(documentAnswer.limitations ?? []).filter((limitation) => !limitation.startsWith("Document master unavailable"))
    ]
  };
}

function uniqueSources(sources: SourceReference[]) {
  const seen = new Set<string>();
  return sources.filter((source) => {
    const key = [source.system, source.collection, source.table, source.recordId, source.url].filter(Boolean).join("|");
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
