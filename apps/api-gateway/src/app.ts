import cors from "@fastify/cors";
import Fastify from "fastify";
import { z } from "zod";
import { healthResponse } from "@agent-portal/shared-utils";
import { getApiGatewayConfig, type ApiGatewayConfig } from "./config/env.js";
import { createAgentHttpClient, type AgentHttpClient } from "./clients/agentClient.js";

interface AppOptions {
  config?: ApiGatewayConfig;
  client?: AgentHttpClient;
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
    const body = ChatBodySchema.parse(request.body);
    return client.invoke(config.masterAgentUrl, body);
  });

  return app;
}
