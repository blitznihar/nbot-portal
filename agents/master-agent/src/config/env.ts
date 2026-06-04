import { requireEnv } from "@agent-portal/shared-utils";
import type { LocalLlmConfig } from "../llm/client.js";

const defaultLocalModel = "ai/gpt-oss:latest";
const defaultLocalModels = [
  defaultLocalModel,
  "docker.io/ai/ministral3:14B",
  "docker.io/ai/qwen3-vl:latest",
  "docker.io/ai/gemma4:latest"
] as const;

export interface MasterAgentConfig {
  a2aUrls: {
    newBusiness: string;
    inforce: string;
    commission: string;
    forms: string;
  };
  localLlm: LocalLlmConfig;
}

export function getMasterAgentConfig(): MasterAgentConfig {
  const defaultModel = process.env.LOCAL_LLM_MODEL ?? defaultLocalModel;
  const availableModels = (process.env.LOCAL_LLM_MODELS ?? defaultLocalModels.join(","))
    .split(",")
    .map((model) => model.trim())
    .filter(Boolean);
  const timeoutMs = Number.parseInt(process.env.LOCAL_LLM_TIMEOUT_MS ?? "15000", 10);

  return {
    a2aUrls: {
      newBusiness: requireEnv("NEW_BUSINESS_AGENT_A2A_URL"),
      inforce: requireEnv("INFORCE_AGENT_A2A_URL"),
      commission: requireEnv("COMMISSION_AGENT_A2A_URL"),
      forms: requireEnv("FORMS_AGENT_A2A_URL")
    },
    localLlm: {
      baseUrl: process.env.LOCAL_LLM_BASE_URL,
      defaultModel,
      availableModels: availableModels.length ? availableModels : [...defaultLocalModels],
      tcpPort: process.env.DOCKER_AI_TCP_PORT,
      timeoutMs: Number.isNaN(timeoutMs) ? 15000 : timeoutMs
    }
  };
}
