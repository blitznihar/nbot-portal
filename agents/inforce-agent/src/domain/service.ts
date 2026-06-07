import type { InvokeRequest } from "@agent-portal/shared-schemas";
import type { AgentAnswer, InforcePolicy } from "@agent-portal/shared-types";
import { extractPolicyNumber, source } from "@agent-portal/shared-utils";
import type { InforceRepository } from "./repository.js";

export async function listInforcePolicies(repository: InforceRepository): Promise<AgentAnswer<InforcePolicy[]>> {
  const policies = await repository.listPolicies();
  return {
    answer: `Found ${policies.length} inforce policies.`,
    data: policies,
    sources: [source("MongoDB", { collection: "inforce_policies" })]
  };
}

export async function getInforcePolicy(
  repository: InforceRepository,
  policyNumber: string
): Promise<AgentAnswer<InforcePolicy | undefined>> {
  const policy = await repository.findPolicy(policyNumber);

  if (!policy) {
    return {
      answer: `No inforce policy was found for ${policyNumber}.`,
      data: undefined,
      sources: [source("MongoDB", { collection: "inforce_policies" })],
      limitations: [`Policy ${policyNumber} was not present in the inforce source.`]
    };
  }

  return {
    answer: `${policy.policyNumber} is ${policy.status}. Next premium due date is ${policy.nextPremiumDueDate}.`,
    data: policy,
    sources: [source("MongoDB", { collection: "inforce_policies", recordId: policy.policyNumber })]
  };
}

export async function handleInvoke(repository: InforceRepository, request: InvokeRequest) {
  const policyNumber =
    typeof request.input?.policyNumber === "string"
      ? request.input.policyNumber.toUpperCase()
      : extractPolicyNumber(request.query ?? request.message ?? "");

  if (request.intent === "listPolicies" || request.intent === "listInforcePolicies") {
    return listInforcePolicies(repository);
  }

  if (!policyNumber) {
    return {
      answer: "Please provide an inforce policy number such as IF2001 or L123456701.",
      sources: [source("MongoDB", { collection: "inforce_policies" })],
      limitations: ["No policy number was provided."]
    };
  }

  return getInforcePolicy(repository, policyNumber);
}
