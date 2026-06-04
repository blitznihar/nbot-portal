import type { DomainTool } from "@agent-portal/shared-mcp";
import { getPolicyStatus, listSubmittedPolicies } from "../domain/service.js";
import type { NewBusinessRepository } from "../domain/repository.js";

export function newBusinessTools(repository: NewBusinessRepository): DomainTool[] {
  return [
    {
      name: "getPolicyStatus",
      description: "Get the underwriting status and pending requirements for a submitted policy.",
      inputSchema: {
        type: "object",
        required: ["policyNumber"],
        properties: {
          policyNumber: { type: "string" },
          agentId: { type: "string" }
        }
      },
      handler: async (input) => {
        const policyNumber = String(input.policyNumber ?? "").toUpperCase();
        return getPolicyStatus(repository, policyNumber);
      }
    },
    {
      name: "listSubmittedPolicies",
      description: "List submitted new business policies.",
      inputSchema: {
        type: "object",
        properties: {
          agentId: { type: "string" }
        }
      },
      handler: async () => listSubmittedPolicies(repository)
    }
  ];
}
