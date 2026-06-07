import { requireEnv } from "@agent-portal/shared-utils";

export interface ApiGatewayConfig {
  masterAgentUrl: string;
  documentMaster: {
    url: string;
    dmsUiUrl: string;
    defaultOcrModelName: string;
    defaultAgentModelName: string;
    timeoutMs: number;
  };
  agents: {
    newBusiness: string;
    inforce: string;
    commission: string;
    forms: string;
  };
}

export function getApiGatewayConfig(): ApiGatewayConfig {
  const documentTimeoutMs = Number.parseInt(process.env.DOCUMENT_MASTER_AGENT_TIMEOUT_MS ?? "60000", 10);

  return {
    masterAgentUrl: requireEnv("MASTER_AGENT_INTERNAL_URL"),
    documentMaster: {
      url: process.env.DOCUMENT_MASTER_AGENT_URL ?? "http://localhost:3301",
      dmsUiUrl: process.env.DOCUMENT_DMS_UI_URL ?? "http://localhost:3102",
      defaultOcrModelName: process.env.DOCUMENT_MASTER_DEFAULT_OCR_MODEL ?? "ai/qwen3-vl:latest",
      defaultAgentModelName: process.env.DOCUMENT_MASTER_DEFAULT_AGENT_MODEL ?? "ai/gpt-oss:latest",
      timeoutMs: Number.isNaN(documentTimeoutMs) ? 60000 : documentTimeoutMs
    },
    agents: {
      newBusiness: requireEnv("NEW_BUSINESS_AGENT_INTERNAL_URL"),
      inforce: requireEnv("INFORCE_AGENT_INTERNAL_URL"),
      commission: requireEnv("COMMISSION_AGENT_INTERNAL_URL"),
      forms: requireEnv("FORMS_AGENT_INTERNAL_URL")
    }
  };
}
