import type { A2ATaskResponse } from "@agent-portal/shared-schemas";
import type { AgentAnswer, CommissionRecord, PendingCommissionSummary, SubmittedPolicy } from "@agent-portal/shared-types";
import type { MasterGraphState } from "./types.js";

function resultAnswer<T>(response: A2ATaskResponse | undefined): AgentAnswer<T> | undefined {
  if (!response || response.status !== "completed" || !response.result || typeof response.result !== "object") {
    return undefined;
  }
  return response.result as AgentAnswer<T>;
}

function isPendingCommissionSummary(value: unknown): value is PendingCommissionSummary {
  return Boolean(value && typeof value === "object" && "totalAmount" in value && "count" in value);
}

function isCommissionRecord(value: unknown): value is CommissionRecord {
  return Boolean(value && typeof value === "object" && "commissionId" in value && "amount" in value);
}

export async function responderNode(state: MasterGraphState): Promise<Partial<MasterGraphState>> {
  const policyAnswer = resultAnswer<SubmittedPolicy | SubmittedPolicy[] | undefined>(state.results.newBusiness);
  const inforceAnswer = resultAnswer(state.results.inforce);
  const commissionAnswer = resultAnswer<CommissionRecord | CommissionRecord[] | PendingCommissionSummary | undefined>(state.results.commission);
  const formsAnswer = resultAnswer(state.results.forms);
  const lines: string[] = [];

  if (Array.isArray(policyAnswer?.data)) {
    const policies = policyAnswer.data;
    const pendingRequirementCount = policies.reduce((count, policy) => count + policy.pendingRequirements.length, 0);
    lines.push(`You have ${policies.length} submitted new business policies.`);
    lines.push(`Pending requirements across those policies: ${pendingRequirementCount}.`);
  } else if (policyAnswer?.data) {
    const policy = policyAnswer.data;
    lines.push(`Policy ${policy.policyNumber} is ${policy.status}.`);
    lines.push(
      policy.pendingRequirements.length
        ? `Pending requirements: ${policy.pendingRequirements.join(", ")}.`
        : "There are no pending requirements."
    );
  } else if (policyAnswer) {
    lines.push(policyAnswer.answer);
  }

  if (inforceAnswer) {
    lines.push(inforceAnswer.answer);
  }

  if (isPendingCommissionSummary(commissionAnswer?.data)) {
    const summary = commissionAnswer.data;
    lines.push(`Your pending commissions total $${summary.totalAmount.toFixed(2)} ${summary.currency} across ${summary.count} records.`);
  } else if (Array.isArray(commissionAnswer?.data)) {
    const commissions = commissionAnswer.data;
    const pending = commissions.filter((commission) => commission.status === "Pending");
    const total = pending.reduce((sum, commission) => sum + commission.amount, 0);
    lines.push(`You have ${commissions.length} commission records. Pending commissions total $${total.toFixed(2)} USD across ${pending.length} records.`);
  } else if (isCommissionRecord(commissionAnswer?.data)) {
    const commission = commissionAnswer.data;
    lines.push(`Commission status is ${commission.status} for $${commission.amount.toFixed(2)}.`);
    if (commission.paidDate) {
      lines.push(`Payment was made on ${commission.paidDate}.`);
    } else if (commission.expectedPaymentDate) {
      lines.push(`Expected payment date is ${commission.expectedPaymentDate}.`);
    } else {
      lines.push("No commission payment date is available.");
    }
    if (commission.holdReason) {
      lines.push(`Commission note: ${commission.holdReason}.`);
    }
  } else if (commissionAnswer) {
    lines.push(commissionAnswer.answer);
  }

  if (formsAnswer) {
    lines.push(formsAnswer.answer);
  }

  if (state.sources.length) {
    const sourceSummary = state.sources
      .map((source) => {
        const detail = source.collection ?? source.table ?? source.recordId;
        return detail ? `${source.system} ${detail}` : source.system;
      })
      .filter((value, index, values) => values.indexOf(value) === index)
      .join(", ");
    lines.push(`Source systems used: ${sourceSummary}.`);
  }

  if (state.limitations.length) {
    lines.push(`Limitations: ${state.limitations.join(" ")}`);
  }

  return {
    answer: lines.length ? lines.join(" ") : "Ask Nbot could not determine an answer from the available agents."
  };
}
