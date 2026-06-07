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
