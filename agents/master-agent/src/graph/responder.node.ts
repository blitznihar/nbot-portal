import type { A2ATaskResponse } from "@agent-portal/shared-schemas";
import type {
  AgentAnswer,
  CommissionRecord,
  FormRecord,
  InforcePolicy,
  PendingCommissionSummary,
  SourceReference,
  SubmittedPolicy
} from "@agent-portal/shared-types";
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

function formatCurrency(amount: number, currency = "USD") {
  return `$${amount.toFixed(2)} ${currency}`;
}

function sourceLabel(source: SourceReference) {
  if (source.collection) {
    return `${source.system} ${source.collection}${source.recordId ? ` (record ${source.recordId})` : ""}`;
  }
  if (source.table) {
    return `${source.system} ${source.table}${source.recordId ? ` (record ${source.recordId})` : ""}`;
  }
  if (source.url) {
    return `${source.system} ${source.url}`;
  }
  if (source.recordId) {
    return `${source.system} ${source.recordId}`;
  }
  return source.system;
}

function sourceBlock(sources: SourceReference[]) {
  const rows = sources.map(sourceLabel).filter((value, index, values) => values.indexOf(value) === index);
  return rows.length ? ["Sources:", ...rows.map((row) => `- ${row}`)].join("\n") : undefined;
}

export async function responderNode(state: MasterGraphState): Promise<Partial<MasterGraphState>> {
  const policyAnswer = resultAnswer<SubmittedPolicy | SubmittedPolicy[] | undefined>(state.results.newBusiness);
  const inforceAnswer = resultAnswer<InforcePolicy | InforcePolicy[] | undefined>(state.results.inforce);
  const commissionAnswer = resultAnswer<CommissionRecord | CommissionRecord[] | PendingCommissionSummary | undefined>(state.results.commission);
  const formsAnswer = resultAnswer<FormRecord | FormRecord[] | undefined>(state.results.forms);
  const blocks: string[] = [];

  if (Array.isArray(policyAnswer?.data)) {
    const policies = policyAnswer.data;
    const pendingRequirementCount = policies.reduce((count, policy) => count + policy.pendingRequirements.length, 0);
    blocks.push(
      [
        "New Business Summary",
        `Submitted Policies: ${policies.length}`,
        `Pending Requirements: ${pendingRequirementCount}`
      ].join("\n")
    );
  } else if (policyAnswer?.data) {
    const policy = policyAnswer.data;
    const policyLines = ["Policy Status", `Policy: ${policy.policyNumber}`, `Status: ${policy.status}`];

    if (policy.pendingRequirements.length) {
      policyLines.push("Pending Requirements:", ...policy.pendingRequirements.map((requirement) => `- ${requirement}`));
    } else {
      policyLines.push("Pending Requirements: None");
    }

    blocks.push(policyLines.join("\n"));
  } else if (policyAnswer) {
    blocks.push(policyAnswer.answer);
  }

  if (Array.isArray(inforceAnswer?.data)) {
    blocks.push(["Inforce Summary", `Policies: ${inforceAnswer.data.length}`].join("\n"));
  } else if (inforceAnswer?.data) {
    const policy = inforceAnswer.data;
    blocks.push(
      [
        "Inforce Policy",
        `Policy: ${policy.policyNumber}`,
        `Status: ${policy.status}`,
        `Product: ${policy.product}`,
        `Premium: ${formatCurrency(policy.premiumAmount)}`,
        `Next Premium Due Date: ${policy.nextPremiumDueDate}`
      ].join("\n")
    );
  } else if (inforceAnswer) {
    blocks.push(inforceAnswer.answer);
  }

  if (isPendingCommissionSummary(commissionAnswer?.data)) {
    const summary = commissionAnswer.data;
    blocks.push(
      [
        "Commission Summary",
        `Pending Records: ${summary.count}`,
        `Pending Total: ${formatCurrency(summary.totalAmount, summary.currency)}`
      ].join("\n")
    );
  } else if (Array.isArray(commissionAnswer?.data)) {
    const commissions = commissionAnswer.data;
    const pending = commissions.filter((commission) => commission.status === "Pending");
    const total = pending.reduce((sum, commission) => sum + commission.amount, 0);
    blocks.push(
      [
        "Commission Summary",
        `Commission Records: ${commissions.length}`,
        `Pending Records: ${pending.length}`,
        `Pending Total: ${formatCurrency(total)}`
      ].join("\n")
    );
  } else if (isCommissionRecord(commissionAnswer?.data)) {
    const commission = commissionAnswer.data;
    const commissionLines = [
      "Commission",
      `Status: ${commission.status}`,
      `Amount: ${formatCurrency(commission.amount, commission.currency)}`
    ];

    if (commission.paidDate) {
      commissionLines.push(`Paid Date: ${commission.paidDate}`);
    } else if (commission.expectedPaymentDate) {
      commissionLines.push(`Expected Payment Date: ${commission.expectedPaymentDate}`);
    } else {
      commissionLines.push("Payment Date: Not available");
    }
    if (commission.holdReason) {
      commissionLines.push(`Note: ${commission.holdReason}`);
    }
    blocks.push(commissionLines.join("\n"));
  } else if (commissionAnswer) {
    blocks.push(commissionAnswer.answer);
  }

  if (Array.isArray(formsAnswer?.data)) {
    const forms = formsAnswer.data.slice(0, 5);
    blocks.push(["Forms", `Matches: ${formsAnswer.data.length}`, ...forms.map((form) => `- ${form.title}`)].join("\n"));
  } else if (formsAnswer) {
    blocks.push(formsAnswer.answer);
  }

  const sources = sourceBlock(state.sources);
  if (sources) {
    blocks.push(sources);
  }

  if (state.limitations.length) {
    blocks.push(["Limitations:", ...state.limitations.map((limitation) => `- ${limitation}`)].join("\n"));
  }

  return {
    answer: blocks.length ? blocks.join("\n\n") : "Ask Nbot could not determine an answer from the available agents."
  };
}
