import { describe, expect, it } from "vitest";
import type { SubmittedPolicy } from "@agent-portal/shared-types";
import { createApp } from "../app.js";

const policy: SubmittedPolicy = {
  policyNumber: "NB1001",
  customerId: "C1001",
  product: "Premier Term Life 20",
  status: "In Review",
  submittedDate: "2026-05-28",
  expectedIssueDate: "2026-06-12",
  pendingRequirements: ["Attending physician statement"],
  sourceSystem: "MongoDB"
};

describe("new business agent", () => {
  it("handles direct invoke for policy status", async () => {
    const app = await createApp({
      repository: {
        listPolicies: async () => [policy],
        findPolicy: async () => policy
      }
    });

    const response = await app.inject({
      method: "POST",
      url: "/api/invoke",
      payload: {
        query: "status for NB1001",
        context: { agentId: "A100" }
      }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().answer).toContain("NB1001 is In Review");
  });

  it("exposes A2A task execution", async () => {
    const app = await createApp({
      repository: {
        listPolicies: async () => [policy],
        findPolicy: async () => policy
      }
    });

    const response = await app.inject({
      method: "POST",
      url: "/a2a/tasks",
      payload: {
        taskId: "task-001",
        intent: "getPolicyStatus",
        input: { policyNumber: "NB1001" },
        context: { agentId: "A100" }
      }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().status).toBe("completed");
  });
});
