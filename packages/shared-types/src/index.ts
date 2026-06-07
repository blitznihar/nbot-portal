export type AgentName =
  | "master-agent"
  | "new-business-agent"
  | "inforce-agent"
  | "commission-agent"
  | "forms-agent";

export interface AgentContext {
  agentId?: string;
  userId?: string;
  correlationId?: string;
}

export interface SourceReference {
  system: string;
  collection?: string;
  table?: string;
  recordId?: string;
  url?: string;
}

export interface AgentAnswer<TData = unknown> {
  answer: string;
  data?: TData;
  sources: SourceReference[];
  limitations?: string[];
}

export interface Customer {
  customerId: string;
  name: string;
  state: string;
  dateOfBirth: string;
  primaryAgentId: string;
}

export interface SubmittedPolicy {
  policyNumber: string;
  customerId: string;
  product: string;
  status: "Submitted" | "In Review" | "Approved" | "Issued" | "Declined";
  submittedDate: string;
  expectedIssueDate?: string;
  pendingRequirements: string[];
  sourceSystem: "MongoDB";
}

export interface InforcePolicy {
  policyNumber: string;
  customerId: string;
  product: string;
  status: "Active" | "Grace Period" | "Lapsed" | "Surrendered";
  effectiveDate: string;
  issueDate?: string;
  policyDate?: string;
  premiumAmount: number;
  faceAmount?: number;
  nextPremiumDueDate: string;
  owner?: string;
  insured?: string;
  issueAge?: number;
  riskClass?: string;
  beneficiary?: string;
  rider?: string;
  sourceSystem: "MongoDB";
}

export interface CommissionRecord {
  commissionId: string;
  policyNumber: string;
  agentId: string;
  status: "Pending" | "Approved" | "Paid" | "Held";
  amount: number;
  currency: "USD";
  expectedPaymentDate?: string;
  paidDate?: string;
  holdReason?: string;
  sourceSystem: "MySQL";
}

export interface PendingCommissionSummary {
  status: "Pending";
  count: number;
  totalAmount: number;
  currency: "USD";
  records: CommissionRecord[];
}

export interface FormRecord {
  formId: string;
  title: string;
  category: string;
  states: string[];
  productLines: string[];
  url: string;
  updatedDate: string;
  sourceSystem: "FormsIndex";
}
