import { describe, expect, it } from "vitest";
import { createApp } from "../app.js";

describe("api gateway", () => {
  const config = {
    masterAgentUrl: "http://master-agent:8100",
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
});
