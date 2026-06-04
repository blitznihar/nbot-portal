import type { FormRecord } from "@agent-portal/shared-types";
import { readJsonFile } from "@agent-portal/shared-utils";

export interface FormsRepository {
  listForms(): Promise<FormRecord[]>;
  searchForms(query: string): Promise<FormRecord[]>;
}

export function createFormsRepository(): FormsRepository {
  const formsFile = process.env.FORMS_SEED_FILE;

  async function forms() {
    if (!formsFile) {
      return [];
    }
    return readJsonFile<FormRecord[]>(formsFile);
  }

  return {
    async listForms() {
      return forms();
    },
    async searchForms(query: string) {
      const needle = query.trim().toLowerCase();
      const rows = await forms();
      if (!needle) {
        return rows;
      }
      return rows.filter((form) => {
        const haystack = [form.formId, form.title, form.category, ...form.states, ...form.productLines].join(" ").toLowerCase();
        return haystack.includes(needle);
      });
    }
  };
}
