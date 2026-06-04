import type { DomainTool } from "@agent-portal/shared-mcp";
import { listForms, searchForms } from "../domain/service.js";
import type { FormsRepository } from "../domain/repository.js";

export function formsTools(repository: FormsRepository): DomainTool[] {
  return [
    {
      name: "searchForms",
      description: "Search the forms catalog by title, category, state, or product line.",
      inputSchema: {
        type: "object",
        required: ["query"],
        properties: {
          query: { type: "string" }
        }
      },
      handler: async (input) => searchForms(repository, String(input.query ?? input.q ?? ""))
    },
    {
      name: "listForms",
      description: "List all forms in the mock CMS index.",
      inputSchema: {
        type: "object",
        properties: {}
      },
      handler: async () => listForms(repository)
    }
  ];
}
