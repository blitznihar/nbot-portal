import { describe, expect, it } from "vitest";
import { createApp } from "../app.js";

describe("api gateway", () => {
  const config = {
    masterAgentUrl: "http://master-agent:8100",
    documentMaster: {
      url: "http://document-master-agent:3301",
      dmsUiUrl: "http://localhost:3102",
      defaultOcrModelName: "ai/qwen3-vl:latest",
      defaultAgentModelName: "ai/gpt-oss:latest",
      timeoutMs: 100
    },
    agents: {
      newBusiness: "http://new-business-agent:8110",
      inforce: "http://inforce-agent:8120",
      commission: "http://commission-agent:8130",
      forms: "http://forms-agent:8140"
    }
  };

  it("returns health", async () => {
    const app = await createApp({
      config,
      client: {
        invoke: async () => ({ answer: "ok", sources: [] })
      }
    });

    const response = await app.inject("/health");
    expect(response.statusCode).toBe(200);
    expect(response.json().service).toBe("api-gateway");
  });

  it("forwards chat to the master agent", async () => {
    const app = await createApp({
      config,
      client: {
        invoke: async (baseUrl, request) => ({ baseUrl, request, answer: "Policy NB1001 is In Review.", sources: [] })
      }
    });

    const response = await app.inject({
      method: "POST",
      url: "/api/chat",
      payload: {
        message: "What is the status of policy NB1001?",
        model: "docker.io/ai/ministral3:14B",
        context: { agentId: "A100" }
      }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().baseUrl).toBe("http://master-agent:8100");
    expect(response.json().request.model).toBe("docker.io/ai/ministral3:14B");
  });

  it("forwards document questions to the optional document master agent", async () => {
    let portalMasterCalled = false;
    const app = await createApp({
      config,
      client: {
        invoke: async () => {
          portalMasterCalled = true;
          return { answer: "portal master should not answer document questions", sources: [] };
        }
      },
      documentClient: {
        answerQuestion: async (body) => ({
          answer: `Document answer for ${body.message}`,
          data: { selectedModel: body.model },
          sources: [{ system: "DocumentMaster", recordId: "hdl_001" }]
        })
      }
    });

    const response = await app.inject({
      method: "POST",
      url: "/api/chat",
      payload: {
        message: "What does the policy document say for L123456701?",
        model: "docker.io/ai/gemma4:latest",
        context: { agentId: "A100" }
      }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().answer).toContain("Document answer");
    expect(response.json().sources[0].system).toBe("DocumentMaster");
    expect(portalMasterCalled).toBe(false);
  });

  it("enriches inforce policy questions with document master links", async () => {
    let portalMasterCalled = false;
    let documentMasterCalled = false;
    const app = await createApp({
      config,
      client: {
        invoke: async () => {
          portalMasterCalled = true;
          return {
            answer: "Policy L123456800 is Active. No commission record was found.",
            sources: [{ system: "MongoDB", collection: "inforce_policies", recordId: "L123456800" }]
          };
        }
      },
      documentClient: {
        answerQuestion: async () => {
          documentMasterCalled = true;
          return {
            answer: "Document answer",
            data: { document: { sourceHandleIds: ["HDL-1"] } },
            sources: [
              {
                system: "DocumentMaster",
                collection: "POLICY_DOCUMENT",
                recordId: "HDL-1",
                url: "http://localhost:3102/documents/HDL-1"
              }
            ]
          };
        }
      }
    });

    const response = await app.inject({
      method: "POST",
      url: "/api/chat",
      payload: {
        message: "What is the status of policy L123456800 and when will I receive commission?",
        model: "docker.io/ai/gemma4:latest",
        context: { agentId: "A100" }
      }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().answer).toContain("Policy L123456800 is Active");
    expect(response.json().answer).toContain("Document Sources:");
    expect(response.json().answer).toContain("http://localhost:3102/documents/HDL-1");
    expect(response.json().sources).toEqual([
      { system: "MongoDB", collection: "inforce_policies", recordId: "L123456800" },
      {
        system: "DocumentMaster",
        collection: "POLICY_DOCUMENT",
        recordId: "HDL-1",
        url: "http://localhost:3102/documents/HDL-1"
      }
    ]);
    expect(portalMasterCalled).toBe(true);
    expect(documentMasterCalled).toBe(true);
  });

  it("does not ask the portal master to answer document questions when document master is unavailable", async () => {
    let portalMasterCalled = false;
    const app = await createApp({
      config,
      client: {
        invoke: async () => {
          portalMasterCalled = true;
          return { answer: "portal master should not answer document questions", sources: [] };
        }
      },
      documentClient: {
        answerQuestion: async () => ({
          answer: "Document master agent is not available. I did not answer this document question from portal policy data.",
          sources: [],
          limitations: ["Document master unavailable at http://document-master-agent:3301."]
        })
      }
    });

    const response = await app.inject({
      method: "POST",
      url: "/api/chat",
      payload: {
        message: "Summarize the beneficiary document for L123456701.",
        model: "ai/gpt-oss:latest",
        context: { agentId: "A100" }
      }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().answer).toContain("Document master agent is not available");
    expect(response.json().limitations[0]).toContain("Document master unavailable");
    expect(portalMasterCalled).toBe(false);
  });
});
