import type {
  AgentAnswer,
  CommissionRecord,
  FormRecord,
  InforcePolicy,
  SubmittedPolicy
} from "./types";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
const defaultLocalLlmModel = (import.meta.env.VITE_LOCAL_LLM_MODEL as string | undefined) ?? "ai/gpt-oss:latest";
const localLlmModels = (
  (import.meta.env.VITE_LOCAL_LLM_MODELS as string | undefined) ??
  "ai/gpt-oss:latest,docker.io/ai/ministral3:14B,docker.io/ai/qwen3-vl:latest,docker.io/ai/gemma4:latest"
)
  .split(",")
  .map((model) => model.trim())
  .filter(Boolean);

function requireApiBaseUrl() {
  if (!apiBaseUrl) {
    throw new Error("VITE_API_BASE_URL is not configured");
  }
  return apiBaseUrl;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${requireApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers
    }
  });

  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<T>;
}

export const portalApi = {
  defaultLocalLlmModel,
  localLlmModels: localLlmModels.length ? localLlmModels : [defaultLocalLlmModel],
  newBusinessPolicies: () => requestJson<AgentAnswer<SubmittedPolicy[]>>("/api/new-business/policies"),
  inforcePolicies: () => requestJson<AgentAnswer<InforcePolicy[]>>("/api/inforce/policies"),
  commissions: () => requestJson<AgentAnswer<CommissionRecord[]>>("/api/commissions?agentId=A100"),
  forms: (query: string) => requestJson<AgentAnswer<FormRecord[]>>(`/api/forms/search?q=${encodeURIComponent(query)}`),
  chat: (message: string, model: string) =>
    requestJson<AgentAnswer>("/api/chat", {
      method: "POST",
      body: JSON.stringify({
        message,
        model,
        context: { agentId: "A100" }
      })
    })
};
