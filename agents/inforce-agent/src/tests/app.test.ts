import { describe, expect, it } from "vitest";
import type { InforcePolicy } from "@agent-portal/shared-types";
import { createApp } from "../app.js";

const policy: InforcePolicy = {
  policyNumber: "L123456701",
  customerId: "CSV1001",
  product: "Whole Life Insurance",
  status: "Active",
  effectiveDate: "2026-02-02",
  issueDate: "2026-02-02",
  policyDate: "2026-02-02",
  premiumAmount: 48.75,
  faceAmount: 300000,
  nextPremiumDueDate: "2026-03-02",
  owner: "Ava Carter",
  insured: "Mason Parker",
  issueAge: 31,
  riskClass: "Standard Non-Tobacco",
  beneficiary: "Harper Bennett spouse 100%",
  rider: "Waiver of Premium Rider",
  sourceSystem: "MongoDB"
};

describe("inforce agent", () => {
  it("handles direct invoke for imported life policy numbers", async () => {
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
        query: "status for L123456701",
        context: { agentId: "A100" }
      }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().answer).toContain("L123456701 is Active");
  });

  it("exposes A2A task execution for imported life policy numbers", async () => {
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
        intent: "getInforcePolicy",
        input: { policyNumber: "L123456701" },
        context: { agentId: "A100" }
      }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().status).toBe("completed");
  });
});
