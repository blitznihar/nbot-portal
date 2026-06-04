import type { InvokeRequest } from "@agent-portal/shared-schemas";
import type { AgentAnswer, FormRecord } from "@agent-portal/shared-types";
import { source } from "@agent-portal/shared-utils";
import type { FormsRepository } from "./repository.js";

export async function listForms(repository: FormsRepository): Promise<AgentAnswer<FormRecord[]>> {
  const forms = await repository.listForms();
  return {
    answer: `Found ${forms.length} forms.`,
    data: forms,
    sources: [source("FormsIndex", { recordId: "forms.json" })]
  };
}

export async function searchForms(repository: FormsRepository, query: string): Promise<AgentAnswer<FormRecord[]>> {
  const forms = await repository.searchForms(query);
  return {
    answer: `Found ${forms.length} forms matching "${query}".`,
    data: forms,
    sources: [source("FormsIndex", { recordId: "forms.json" })]
  };
}

export async function handleInvoke(repository: FormsRepository, request: InvokeRequest) {
  const query =
    typeof request.input?.q === "string"
      ? request.input.q
      : typeof request.input?.query === "string"
        ? request.input.query
        : request.query ?? request.message ?? "";

  if (request.intent === "listForms") {
    return listForms(repository);
  }

  return searchForms(repository, query);
}
