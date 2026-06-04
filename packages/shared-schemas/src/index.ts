import { z } from "zod";

export const AgentContextSchema = z.object({
  agentId: z.string().optional(),
  userId: z.string().optional(),
  correlationId: z.string().optional()
});

export const InvokeRequestSchema = z.object({
  query: z.string().optional(),
  message: z.string().optional(),
  model: z.string().optional(),
  intent: z.string().optional(),
  input: z.record(z.unknown()).optional(),
  context: AgentContextSchema.default({})
});

export const A2ATaskRequestSchema = z.object({
  taskId: z.string(),
  intent: z.string(),
  input: z.record(z.unknown()).default({}),
  context: AgentContextSchema.default({})
});

export const A2ATaskResponseSchema = z.object({
  taskId: z.string(),
  status: z.enum(["completed", "failed"]),
  result: z.unknown().optional(),
  error: z.string().optional(),
  sources: z.array(z.record(z.unknown())).default([])
});

export const McpToolDefinitionSchema = z.object({
  name: z.string(),
  description: z.string(),
  inputSchema: z.record(z.unknown())
});

export const HealthResponseSchema = z.object({
  service: z.string(),
  status: z.literal("ok"),
  version: z.string(),
  timestamp: z.string()
});

export type InvokeRequest = z.infer<typeof InvokeRequestSchema>;
export type A2ATaskRequest = z.infer<typeof A2ATaskRequestSchema>;
export type A2ATaskResponse = z.infer<typeof A2ATaskResponseSchema>;
export type McpToolDefinition = z.infer<typeof McpToolDefinitionSchema>;
