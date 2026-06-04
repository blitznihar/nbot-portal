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

export interface SubmittedPolicy {
  policyNumber: string;
  customerId: string;
  product: string;
  status: string;
  submittedDate: string;
  expectedIssueDate?: string;
  pendingRequirements: string[];
}

export interface InforcePolicy {
  policyNumber: string;
  customerId: string;
  product: string;
  status: string;
  effectiveDate: string;
  premiumAmount: number;
  nextPremiumDueDate: string;
}

export interface CommissionRecord {
  commissionId: string;
  policyNumber: string;
  agentId: string;
  status: string;
  amount: number;
  currency: string;
  expectedPaymentDate?: string;
  paidDate?: string;
  holdReason?: string;
}

export interface FormRecord {
  formId: string;
  title: string;
  category: string;
  states: string[];
  productLines: string[];
  url: string;
  updatedDate: string;
}
