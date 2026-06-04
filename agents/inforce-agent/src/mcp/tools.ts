import type { DomainTool } from "@agent-portal/shared-mcp";
import { getInforcePolicy, listInforcePolicies } from "../domain/service.js";
import type { InforceRepository } from "../domain/repository.js";

export function inforceTools(repository: InforceRepository): DomainTool[] {
  return [
    {
      name: "getInforcePolicy",
      description: "Get current inforce policy status, premium, and next due date.",
      inputSchema: {
        type: "object",
        required: ["policyNumber"],
        properties: {
          policyNumber: { type: "string" },
          agentId: { type: "string" }
        }
      },
      handler: async (input) => getInforcePolicy(repository, String(input.policyNumber ?? "").toUpperCase())
    },
    {
      name: "listInforcePolicies",
      description: "List inforce policies.",
      inputSchema: {
        type: "object",
        properties: {
          agentId: { type: "string" }
        }
      },
      handler: async () => listInforcePolicies(repository)
    }
  ];
}
