import { extractPolicyNumber } from "@agent-portal/shared-utils";
import type { MasterGraphState, PlannedTask } from "./types.js";

export async function plannerNode(state: MasterGraphState): Promise<Partial<MasterGraphState>> {
  const query = state.query;
  const lower = query.toLowerCase();
  const policyNumber = extractPolicyNumber(query);
  const plan: PlannedTask[] = [];
  const asksAggregate = /\b(how many|count|number of|total|sum)\b/.test(lower);
  const mentionsPolicy = lower.includes("polic");
  const mentionsNewBusiness = lower.includes("new business") || lower.includes("submitted") || lower.includes("underwriting");
  const mentionsCommission = /commis{1,2}ions?/.test(lower) || lower.includes("compensation");
  const mentionsForms = /\bforms?\b/.test(lower) || lower.includes("beneficiary") || lower.includes("application");
  const asksPending = lower.includes("pending");

  if (policyNumber?.startsWith("NB")) {
    plan.push({
      agent: "newBusiness",
      intent: "getPolicyStatus",
      input: { policyNumber }
    });
  } else if (mentionsNewBusiness || (mentionsPolicy && asksAggregate)) {
    plan.push({
      agent: "newBusiness",
      intent: "listSubmittedPolicies",
      input: {}
    });
  }

  if (policyNumber?.startsWith("IF") || policyNumber?.startsWith("L") || lower.includes("inforce") || lower.includes("premium")) {
    plan.push({
      agent: "inforce",
      intent: "getInforcePolicy",
      input: policyNumber ? { policyNumber } : {}
    });
  }

  if (mentionsCommission || lower.includes("payment") || lower.includes("paid")) {
    plan.push({
      agent: "commission",
      intent: policyNumber ? "getCommissionByPolicy" : asksPending || asksAggregate ? "getPendingCommissionTotal" : "listCommissions",
      input: policyNumber ? { policyNumber } : {}
    });
  }

  if (mentionsForms) {
    plan.push({
      agent: "forms",
      intent: "searchForms",
      input: { query }
    });
  }

  if (plan.length === 0 && policyNumber?.startsWith("NB")) {
    plan.push({ agent: "newBusiness", intent: "getPolicyStatus", input: { policyNumber } });
  }

  return {
    policyNumber,
    plan,
    limitations: plan.length ? [] : ["Ask Nbot could not identify a matching specialized agent for this request."]
  };
}
