import type { A2ATaskRequest, A2ATaskResponse } from "@agent-portal/shared-schemas";

export type A2ATransport = (url: string, task: A2ATaskRequest) => Promise<A2ATaskResponse>;

export async function postA2ATask(url: string, task: A2ATaskRequest): Promise<A2ATaskResponse> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(task)
  });

  if (!response.ok) {
    throw new Error(`A2A call failed for ${url}: ${response.status} ${response.statusText}`);
  }

  return (await response.json()) as A2ATaskResponse;
}
