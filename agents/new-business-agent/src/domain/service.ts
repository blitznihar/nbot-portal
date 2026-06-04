import type { InvokeRequest } from "@agent-portal/shared-schemas";
import type { AgentAnswer, SubmittedPolicy } from "@agent-portal/shared-types";
import { extractPolicyNumber, source } from "@agent-portal/shared-utils";
import type { NewBusinessRepository } from "./repository.js";

export async function listSubmittedPolicies(repository: NewBusinessRepository): Promise<AgentAnswer<SubmittedPolicy[]>> {
  const policies = await repository.listPolicies();
  return {
    answer: `Found ${policies.length} submitted policies.`,
    data: policies,
    sources: [source("MongoDB", { collection: "submitted_policies" })]
  };
}

export async function getPolicyStatus(
  repository: NewBusinessRepository,
  policyNumber: string
): Promise<AgentAnswer<SubmittedPolicy | undefined>> {
  const policy = await repository.findPolicy(policyNumber);

  if (!policy) {
    return {
      answer: `No submitted policy was found for ${policyNumber}.`,
      data: undefined,
      sources: [source("MongoDB", { collection: "submitted_policies" })],
      limitations: [`Policy ${policyNumber} was not present in the new business source.`]
    };
  }

  const requirements = policy.pendingRequirements.length
    ? `Pending requirements: ${policy.pendingRequirements.join(", ")}.`
    : "There are no pending requirements.";

  return {
    answer: `${policy.policyNumber} is ${policy.status}. ${requirements}`,
    data: policy,
    sources: [source("MongoDB", { collection: "submitted_policies", recordId: policy.policyNumber })]
  };
}

export async function handleInvoke(repository: NewBusinessRepository, request: InvokeRequest) {
  const policyNumber =
    typeof request.input?.policyNumber === "string"
      ? request.input.policyNumber.toUpperCase()
      : extractPolicyNumber(request.query ?? request.message ?? "");

  if (request.intent === "listPolicies" || request.intent === "listSubmittedPolicies") {
    return listSubmittedPolicies(repository);
  }

  if (!policyNumber) {
    return {
      answer: "Please provide a submitted policy number such as NB1001.",
      sources: [source("MongoDB", { collection: "submitted_policies" })],
      limitations: ["No policy number was provided."]
    };
  }

  return getPolicyStatus(repository, policyNumber);
}
