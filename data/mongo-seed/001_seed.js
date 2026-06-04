const dbName = "agent_portal";
const target = db.getSiblingDB(dbName);

target.customers.deleteMany({});
target.submitted_policies.deleteMany({});
target.inforce_policies.deleteMany({});

target.customers.insertMany([
  { customerId: "C1001", name: "Amelia Hart", state: "IL", dateOfBirth: "1984-04-12", primaryAgentId: "A100" },
  { customerId: "C1002", name: "Marcus Bennett", state: "TX", dateOfBirth: "1978-11-03", primaryAgentId: "A100" },
  { customerId: "C1003", name: "Sofia Reyes", state: "CA", dateOfBirth: "1991-02-21", primaryAgentId: "A200" },
  { customerId: "C1004", name: "David Kim", state: "WA", dateOfBirth: "1969-07-30", primaryAgentId: "A300" },
  { customerId: "C1005", name: "Priya Shah", state: "NY", dateOfBirth: "1988-09-17", primaryAgentId: "A100" }
]);

target.submitted_policies.insertMany([
  { policyNumber: "NB1001", customerId: "C1001", product: "Premier Term Life 20", status: "In Review", submittedDate: "2026-05-28", expectedIssueDate: "2026-06-12", pendingRequirements: ["Attending physician statement", "Premium draft authorization"], sourceSystem: "MongoDB" },
  { policyNumber: "NB1002", customerId: "C1002", product: "Indexed Universal Life", status: "Approved", submittedDate: "2026-05-20", expectedIssueDate: "2026-06-05", pendingRequirements: [], sourceSystem: "MongoDB" },
  { policyNumber: "NB1003", customerId: "C1003", product: "Whole Life 100", status: "Submitted", submittedDate: "2026-06-01", pendingRequirements: ["Paramed exam"], sourceSystem: "MongoDB" },
  { policyNumber: "NB1004", customerId: "C1004", product: "Premier Term Life 30", status: "Declined", submittedDate: "2026-04-30", pendingRequirements: [], sourceSystem: "MongoDB" },
  { policyNumber: "NB1005", customerId: "C1005", product: "Variable Universal Life", status: "Issued", submittedDate: "2026-05-08", expectedIssueDate: "2026-05-29", pendingRequirements: [], sourceSystem: "MongoDB" }
]);

target.inforce_policies.insertMany([
  { policyNumber: "IF2001", customerId: "C1001", product: "Premier Term Life 20", status: "Active", effectiveDate: "2022-03-15", premiumAmount: 96.5, nextPremiumDueDate: "2026-07-15", sourceSystem: "MongoDB" },
  { policyNumber: "IF2002", customerId: "C1002", product: "Indexed Universal Life", status: "Grace Period", effectiveDate: "2020-09-01", premiumAmount: 245, nextPremiumDueDate: "2026-05-25", sourceSystem: "MongoDB" },
  { policyNumber: "IF2003", customerId: "C1003", product: "Whole Life 100", status: "Active", effectiveDate: "2019-11-20", premiumAmount: 310.25, nextPremiumDueDate: "2026-06-20", sourceSystem: "MongoDB" },
  { policyNumber: "IF2004", customerId: "C1004", product: "Premier Term Life 30", status: "Lapsed", effectiveDate: "2018-01-10", premiumAmount: 88, nextPremiumDueDate: "2026-02-10", sourceSystem: "MongoDB" },
  { policyNumber: "IF2005", customerId: "C1005", product: "Variable Universal Life", status: "Active", effectiveDate: "2021-06-05", premiumAmount: 415.75, nextPremiumDueDate: "2026-07-05", sourceSystem: "MongoDB" }
]);

target.submitted_policies.createIndex({ policyNumber: 1 }, { unique: true });
target.inforce_policies.createIndex({ policyNumber: 1 }, { unique: true });
