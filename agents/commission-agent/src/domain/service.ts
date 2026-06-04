import type { InvokeRequest } from "@agent-portal/shared-schemas";
import type { AgentAnswer, CommissionRecord, PendingCommissionSummary } from "@agent-portal/shared-types";
import { extractPolicyNumber, source } from "@agent-portal/shared-utils";
import type { CommissionRepository } from "./repository.js";

export async function listCommissions(
  repository: CommissionRepository,
  agentId?: string
): Promise<AgentAnswer<CommissionRecord[]>> {
  const commissions = await repository.listCommissions(agentId);
  return {
    answer: `Found ${commissions.length} commission records.`,
    data: commissions,
    sources: [source("MySQL", { table: "commission_records" })]
  };
}

export async function getCommissionByPolicy(
  repository: CommissionRepository,
  policyNumber: string,
  agentId?: string
): Promise<AgentAnswer<CommissionRecord | undefined>> {
  const commission = await repository.findByPolicy(policyNumber, agentId);

  if (!commission) {
    return {
      answer: `No commission record was found for ${policyNumber}.`,
      data: undefined,
      sources: [source("MySQL", { table: "commission_records" })],
      limitations: [`No commission row matched policy ${policyNumber}${agentId ? ` for agent ${agentId}` : ""}.`]
    };
  }

  const payment = commission.paidDate
    ? `Paid on ${commission.paidDate}.`
    : commission.expectedPaymentDate
      ? `Expected payment date is ${commission.expectedPaymentDate}.`
      : "No payment date is available.";
  const hold = commission.holdReason ? ` Hold reason: ${commission.holdReason}.` : "";

  return {
    answer: `Commission for ${commission.policyNumber} is ${commission.status}. ${payment}${hold}`,
    data: commission,
    sources: [source("MySQL", { table: "commission_records", recordId: commission.commissionId })]
  };
}

export async function getPendingCommissionTotal(
  repository: CommissionRepository,
  agentId?: string
): Promise<AgentAnswer<PendingCommissionSummary>> {
  const commissions = await repository.listCommissions(agentId);
  const pending = commissions.filter((commission) => commission.status === "Pending");
  const totalAmount = pending.reduce((total, commission) => total + commission.amount, 0);

  return {
    answer: `You have ${pending.length} pending commission records totaling $${totalAmount.toFixed(2)} USD.`,
    data: {
      status: "Pending",
      count: pending.length,
      totalAmount,
      currency: "USD",
      records: pending
    },
    sources: [source("MySQL", { table: "commission_records" })]
  };
}

export async function handleInvoke(repository: CommissionRepository, request: InvokeRequest) {
  const agentId = request.context.agentId;
  const policyNumber =
    typeof request.input?.policyNumber === "string"
      ? request.input.policyNumber.toUpperCase()
      : extractPolicyNumber(request.query ?? request.message ?? "");

  if (request.intent === "listCommissions") {
    return listCommissions(repository, agentId);
  }

  if (request.intent === "getPendingCommissionTotal") {
    return getPendingCommissionTotal(repository, agentId);
  }

  if (!policyNumber) {
    return {
      answer: "Please provide a policy number for commission lookup.",
      sources: [source("MySQL", { table: "commission_records" })],
      limitations: ["No policy number was provided."]
    };
  }

  return getCommissionByPolicy(repository, policyNumber, agentId);
}
