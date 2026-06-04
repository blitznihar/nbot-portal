import type { InvokeRequest } from "@agent-portal/shared-schemas";

export interface AgentHttpClient {
  invoke(baseUrl: string, request: InvokeRequest): Promise<unknown>;
}

export function createAgentHttpClient(): AgentHttpClient {
  return {
    async invoke(baseUrl, request) {
      const response = await fetch(`${baseUrl}/api/invoke`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request)
      });

      if (!response.ok) {
        throw new Error(`Agent call failed: ${response.status} ${response.statusText}`);
      }

      return response.json();
    }
  };
}
