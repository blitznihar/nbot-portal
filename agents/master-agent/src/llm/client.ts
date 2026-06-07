import type { SourceReference } from "@agent-portal/shared-types";

export interface LocalLlmConfig {
  baseUrl?: string;
  defaultModel: string;
  availableModels: string[];
  tcpPort?: string;
  timeoutMs: number;
}

export interface LocalLlmRequest {
  model?: string;
  question: string;
  groundedAnswer: string;
  sources: SourceReference[];
  limitations: string[];
}

export interface LocalLlmResult {
  answer: string;
  model: string;
}

export interface LocalLlmClient {
  complete(request: LocalLlmRequest): Promise<LocalLlmResult>;
}

interface ChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
    text?: string;
  }>;
}

function completionUrl(baseUrl: string) {
  return `${baseUrl.replace(/\/$/, "")}/chat/completions`;
}

export function createLocalLlmClient(config: LocalLlmConfig): LocalLlmClient | undefined {
  if (!config.baseUrl) {
    return undefined;
  }
  const baseUrl = config.baseUrl;

  return {
    async complete(request) {
      const model = request.model || config.defaultModel;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), config.timeoutMs);

      try {
        const response = await fetch(completionUrl(baseUrl), {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model,
            temperature: 0.1,
            max_tokens: 500,
            messages: [
              {
                role: "system",
                content:
                  [
                    "You are Ask Nbot for an insurance Agent Portal.",
                    "Use only the supplied grounded answer, sources, and limitations.",
                    "Do not add facts, causes, timing, or conditions.",
                    "Return plain text only.",
                    "Do not use Markdown, tables, HTML, code fences, bold markers, pipes, or backticks.",
                    "Preserve readable line breaks and short bullet lists from the grounded answer.",
                    "Include source systems only when they are present in the supplied sources."
                  ].join(" ")
              },
              {
                role: "user",
                content: JSON.stringify({
                  question: request.question,
                  groundedAnswer: request.groundedAnswer,
                  sources: request.sources,
                  limitations: request.limitations
                })
              }
            ]
          })
        });

        if (!response.ok) {
          throw new Error(`Local LLM request failed: ${response.status} ${response.statusText}`);
        }

        const body = (await response.json()) as ChatCompletionResponse;
        const content = body.choices?.[0]?.message?.content ?? body.choices?.[0]?.text;

        if (!content?.trim()) {
          throw new Error("Local LLM response did not include text content");
        }

        return { answer: content.trim(), model };
      } finally {
        clearTimeout(timeout);
      }
    }
  };
}
