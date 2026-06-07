import { afterEach, describe, expect, it, vi } from "vitest";
import { createDocumentMasterClient } from "../clients/documentMasterClient.js";

describe("document master client", () => {
  const config = {
    url: "http://document-master-agent:3301",
    dmsUiUrl: "http://localhost:3102",
    defaultOcrModelName: "ai/qwen3-vl:latest",
    defaultAgentModelName: "ai/gpt-oss:latest",
    timeoutMs: 60000
  };

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("requests all document scope and rich detail fields for broad policy document history questions", async () => {
    let requestBody: Record<string, unknown> | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url, init) => {
        requestBody = JSON.parse(String((init as RequestInit).body));
        return new Response(
          JSON.stringify({
            answer: "Document answer",
            citations: [],
            sourceHandleIds: [],
            selectedOcrModelName: "ai/qwen3-vl:latest",
            ocrModelUsedName: "ai/qwen3-vl:latest",
            selectedAgentModelName: "ai/gemma4:latest",
            agentModelUsedName: "ai/gemma4:latest",
            routeTaken: [],
            additionalDmsFetchOccurred: false
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      })
    );

    await createDocumentMasterClient(config).answerQuestion({
      message:
        "What is the premium for policy L123456799\nGive me all the details along with the history of the policy\nall the details from policy document",
      model: "docker.io/ai/gemma4:latest",
      context: { agentId: "A100" }
    });

    expect(requestBody).toMatchObject({
      policyNumber: "L123456799",
      documentScope: "all",
      fetchStrategy: "latest",
      selectedOcrModelName: "ai/qwen3-vl:latest",
      selectedAgentModelName: "ai/gemma4:latest"
    });
    expect(requestBody?.documentType).toBeUndefined();
    expect(String(requestBody?.question)).toContain("grace period");
    expect(String(requestBody?.question)).toContain("payment receipt history");
  });

  it("uses exact document types for narrow document requests", async () => {
    let requestBody: Record<string, unknown> | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url, init) => {
        requestBody = JSON.parse(String((init as RequestInit).body));
        return new Response(
          JSON.stringify({
            answer: "Document answer",
            citations: [],
            sourceHandleIds: [],
            selectedOcrModelName: "ai/qwen3-vl:latest",
            ocrModelUsedName: "ai/qwen3-vl:latest",
            selectedAgentModelName: "ai/gpt-oss:latest",
            agentModelUsedName: "ai/gpt-oss:latest",
            routeTaken: [],
            additionalDmsFetchOccurred: false
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      })
    );

    await createDocumentMasterClient(config).answerQuestion({
      message: "Show the payment document for policy L123456799.",
      model: "ai/gpt-oss:latest",
      context: { agentId: "A100" }
    });

    expect(requestBody).toMatchObject({
      policyNumber: "L123456799",
      documentType: "PAYMENT_RECEIPT",
      documentScope: "minimum"
    });
  });
});
