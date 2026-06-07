import { describe, expect, it } from "vitest";
import type { A2ATransport } from "@agent-portal/shared-a2a";
import { createApp } from "../app.js";
import type { MasterAgentConfig } from "../config/env.js";

const config: MasterAgentConfig = {
  a2aUrls: {
    newBusiness: "http://new-business-agent:8110/a2a/tasks",
    inforce: "http://inforce-agent:8120/a2a/tasks",
    commission: "http://commission-agent:8130/a2a/tasks",
    forms: "http://forms-agent:8140/a2a/tasks"
  },
  localLlm: {
    baseUrl: undefined,
    defaultModel: "ai/gpt-oss:latest",
    availableModels: [
      "ai/gpt-oss:latest",
      "docker.io/ai/ministral3:14B",
      "docker.io/ai/qwen3-vl:latest",
      "docker.io/ai/gemma4:latest"
    ],
    tcpPort: "12345",
    timeoutMs: 15000
  }
};

describe("master agent", () => {
  const transport: A2ATransport = async (_url, task) => {
      if (task.intent === "getPolicyStatus") {
        return {
          taskId: task.taskId,
          status: "completed",
          result: {
            answer: "NB1001 is In Review.",
            data: {
              policyNumber: "NB1001",
              status: "In Review",
              pendingRequirements: ["Attending physician statement"],
              sourceSystem: "MongoDB"
            },
            sources: [{ system: "MongoDB", collection: "submitted_policies", recordId: "NB1001" }]
          },
          sources: [{ system: "MongoDB", collection: "submitted_policies", recordId: "NB1001" }]
        };
      }

      return {
        taskId: task.taskId,
        status: "completed",
        result: {
          answer: "Commission is Pending.",
          data: {
            commissionId: "COM3001",
            policyNumber: "NB1001",
            status: "Pending",
            amount: 842.5,
            currency: "USD",
            expectedPaymentDate: "2026-06-20",
            sourceSystem: "MySQL"
          },
          sources: [{ system: "MySQL", table: "commission_records", recordId: "COM3001" }]
        },
        sources: [{ system: "MySQL", table: "commission_records", recordId: "COM3001" }]
      };
    };

  it("uses A2A orchestration to answer the required demo query", async () => {
    const app = await createApp({
      transport,
      config
    });

    const response = await app.inject({
      method: "POST",
      url: "/api/invoke",
      payload: {
        message: "What is the status of policy NB1001 and when will I receive commission? Give me well formatted output.",
        context: { agentId: "A100" }
      }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().data.plan.map((item: { agent: string }) => item.agent)).not.toContain("forms");
    expect(response.json().answer).toContain("Policy: NB1001");
    expect(response.json().answer).toContain("Status: In Review");
    expect(response.json().answer).toContain("Expected Payment Date: 2026-06-20");
  });

  it("uses the requested local LLM model when an LLM client is configured", async () => {
    const app = await createApp({
      transport,
      config: {
        ...config,
        localLlm: {
          ...config.localLlm,
          baseUrl: "http://localhost:12434/engines/v1"
        }
      },
      llmClient: {
        complete: async (request) => ({
          answer: `LLM ${request.model} saw: ${request.groundedAnswer}`,
          model: request.model ?? "missing-model"
        })
      }
    });

    const response = await app.inject({
      method: "POST",
      url: "/api/invoke",
      payload: {
        message: "What is the status of policy NB1001 and when will I receive commission?",
        model: "docker.io/ai/qwen3-vl:latest",
        context: { agentId: "A100" }
      }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().answer).toContain("LLM docker.io/ai/qwen3-vl:latest");
    expect(response.json().data.localLlm.modelUsed).toBe("docker.io/ai/qwen3-vl:latest");
  });

  it("answers aggregate new business policy count questions without a policy number", async () => {
    const app = await createApp({
      config,
      transport: async (_url, task) => ({
        taskId: task.taskId,
        status: "completed",
        result: {
          answer: "Found 5 submitted policies.",
          data: [
            { policyNumber: "NB1001", status: "In Review", pendingRequirements: ["APS", "Draft auth"] },
            { policyNumber: "NB1002", status: "Approved", pendingRequirements: [] },
            { policyNumber: "NB1003", status: "Submitted", pendingRequirements: ["Paramed"] },
            { policyNumber: "NB1004", status: "Declined", pendingRequirements: [] },
            { policyNumber: "NB1005", status: "Issued", pendingRequirements: [] }
          ],
          sources: [{ system: "MongoDB", collection: "submitted_policies" }]
        },
        sources: [{ system: "MongoDB", collection: "submitted_policies" }]
      })
    });

    const response = await app.inject({
      method: "POST",
      url: "/api/invoke",
      payload: {
        message: "how many policies I have been working on from new business perspective ?",
        context: { agentId: "A100" }
      }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().data.plan[0].intent).toBe("listSubmittedPolicies");
    expect(response.json().answer).toContain("Submitted Policies: 5");
    expect(response.json().answer).toContain("Pending Requirements: 3");
  });

  it("answers pending commission total questions with a misspelled commission word", async () => {
    const app = await createApp({
      config,
      transport: async (_url, task) => ({
        taskId: task.taskId,
        status: "completed",
        result: {
          answer: "You have 2 pending commission records totaling $1053.75 USD.",
          data: {
            status: "Pending",
            count: 2,
            totalAmount: 1053.75,
            currency: "USD",
            records: []
          },
          sources: [{ system: "MySQL", table: "commission_records" }]
        },
        sources: [{ system: "MySQL", table: "commission_records" }]
      })
    });

    const response = await app.inject({
      method: "POST",
      url: "/api/invoke",
      payload: {
        message: "what would be my total commisions pending",
        context: { agentId: "A100" }
      }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().data.plan[0].intent).toBe("getPendingCommissionTotal");
    expect(response.json().answer).toContain("Pending Total: $1053.75 USD");
  });

  it("routes imported life policy numbers to the inforce agent", async () => {
    const app = await createApp({
      config,
      transport: async (_url, task) => ({
        taskId: task.taskId,
        status: "completed",
        result: {
          answer: "L123456701 is Active. Next premium due date is 2026-03-02.",
          data: {
            policyNumber: "L123456701",
            status: "Active",
            product: "Whole Life Insurance",
            premiumAmount: 48.75,
            nextPremiumDueDate: "2026-03-02",
            sourceSystem: "MongoDB"
          },
          sources: [{ system: "MongoDB", collection: "inforce_policies", recordId: "L123456701" }]
        },
        sources: [{ system: "MongoDB", collection: "inforce_policies", recordId: "L123456701" }]
      })
    });

    const response = await app.inject({
      method: "POST",
      url: "/api/invoke",
      payload: {
        message: "What is the status of policy L123456701?",
        context: { agentId: "A100" }
      }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().data.plan[0].agent).toBe("inforce");
    expect(response.json().data.plan[0].input.policyNumber).toBe("L123456701");
    expect(response.json().answer).toContain("Policy: L123456701");
    expect(response.json().answer).toContain("Status: Active");
  });
});
