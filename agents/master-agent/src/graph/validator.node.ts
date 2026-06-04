import type { A2ATaskResponse } from "@agent-portal/shared-schemas";
import type { SourceReference } from "@agent-portal/shared-types";
import type { MasterGraphState } from "./types.js";

function isSource(value: unknown): value is SourceReference {
  return Boolean(value && typeof value === "object" && "system" in value);
}

export async function validatorNode(state: MasterGraphState): Promise<Partial<MasterGraphState>> {
  const sources: SourceReference[] = [];
  const limitations = [...state.limitations];

  for (const [agent, response] of Object.entries(state.results) as [string, A2ATaskResponse][]) {
    if (response.status === "failed") {
      limitations.push(`${agent} returned a failed A2A task: ${response.error ?? "no error detail"}`);
    }

    for (const item of response.sources) {
      if (isSource(item)) {
        sources.push(item);
      }
    }
  }

  if (Object.keys(state.results).length > 0 && sources.length === 0) {
    limitations.push("No source metadata was returned by specialized agents.");
  }

  return { sources, limitations };
}
