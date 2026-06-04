import type { McpToolDefinition } from "@agent-portal/shared-schemas";

export type DomainToolHandler = (input: Record<string, unknown>) => Promise<unknown>;

export interface DomainTool extends McpToolDefinition {
  handler: DomainToolHandler;
}

export function publicToolDefinitions(tools: DomainTool[]): McpToolDefinition[] {
  return tools.map(({ handler: _handler, ...definition }) => definition);
}
