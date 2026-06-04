import Fastify from "fastify";
import { publicToolDefinitions } from "@agent-portal/shared-mcp";
import { A2ATaskRequestSchema, InvokeRequestSchema } from "@agent-portal/shared-schemas";
import { healthResponse } from "@agent-portal/shared-utils";
import { createCommissionRepository, type CommissionRepository } from "./domain/repository.js";
import { handleInvoke } from "./domain/service.js";
import { commissionTools } from "./mcp/tools.js";

interface AppOptions {
  repository?: CommissionRepository;
}

export async function createApp(options: AppOptions = {}) {
  const repository = options.repository ?? createCommissionRepository();
  const tools = commissionTools(repository);
  const app = Fastify({ logger: process.env.NODE_ENV !== "test" });

  app.get("/health", async () => healthResponse("commission-agent"));

  app.get("/metadata", async () => ({
    service: "commission-agent",
    version: "0.1.0",
    capabilities: ["direct-rest", "a2a", "mcp", "commission-lookup"]
  }));

  app.post("/api/invoke", async (request) => {
    const body = InvokeRequestSchema.parse(request.body);
    return handleInvoke(repository, body);
  });

  app.post("/a2a/tasks", async (request) => {
    const task = A2ATaskRequestSchema.parse(request.body);
    try {
      const result = await handleInvoke(repository, {
        intent: task.intent,
        input: task.input,
        context: task.context
      });
      return {
        taskId: task.taskId,
        status: "completed",
        result,
        sources: result.sources
      };
    } catch (error) {
      return {
        taskId: task.taskId,
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown commission error",
        sources: []
      };
    }
  });

  app.get("/mcp/tools", async () => publicToolDefinitions(tools));

  app.post("/mcp/tools/:toolName", async (request, reply) => {
    const { toolName } = request.params as { toolName: string };
    const tool = tools.find((item) => item.name === toolName);
    if (!tool) {
      return reply.code(404).send({ error: `Unknown MCP tool: ${toolName}` });
    }
    return tool.handler((request.body ?? {}) as Record<string, unknown>);
  });

  return app;
}
