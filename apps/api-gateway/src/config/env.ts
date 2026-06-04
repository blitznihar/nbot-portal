import { requireEnv } from "@agent-portal/shared-utils";

export interface ApiGatewayConfig {
  masterAgentUrl: string;
  agents: {
    newBusiness: string;
    inforce: string;
    commission: string;
    forms: string;
  };
}

export function getApiGatewayConfig(): ApiGatewayConfig {
  return {
    masterAgentUrl: requireEnv("MASTER_AGENT_INTERNAL_URL"),
    agents: {
      newBusiness: requireEnv("NEW_BUSINESS_AGENT_INTERNAL_URL"),
      inforce: requireEnv("INFORCE_AGENT_INTERNAL_URL"),
      commission: requireEnv("COMMISSION_AGENT_INTERNAL_URL"),
      forms: requireEnv("FORMS_AGENT_INTERNAL_URL")
    }
  };
}
