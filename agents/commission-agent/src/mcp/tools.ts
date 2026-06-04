import type { DomainTool } from "@agent-portal/shared-mcp";
import { getCommissionByPolicy, getPendingCommissionTotal, listCommissions } from "../domain/service.js";
import type { CommissionRepository } from "../domain/repository.js";

export function commissionTools(repository: CommissionRepository): DomainTool[] {
  return [
    {
      name: "getCommissionByPolicy",
      description: "Get commission status and payment timing for a policy.",
      inputSchema: {
        type: "object",
        required: ["policyNumber"],
        properties: {
          policyNumber: { type: "string" },
          agentId: { type: "string" }
        }
      },
      handler: async (input) =>
        getCommissionByPolicy(repository, String(input.policyNumber ?? "").toUpperCase(), String(input.agentId ?? "") || undefined)
    },
    {
      name: "listCommissions",
      description: "List commission records, optionally scoped to an agent.",
      inputSchema: {
        type: "object",
        properties: {
          agentId: { type: "string" }
        }
      },
      handler: async (input) => listCommissions(repository, String(input.agentId ?? "") || undefined)
    },
    {
      name: "getPendingCommissionTotal",
      description: "Calculate total pending commissions, optionally scoped to an agent.",
      inputSchema: {
        type: "object",
        properties: {
          agentId: { type: "string" }
        }
      },
      handler: async (input) => getPendingCommissionTotal(repository, String(input.agentId ?? "") || undefined)
    }
  ];
}
