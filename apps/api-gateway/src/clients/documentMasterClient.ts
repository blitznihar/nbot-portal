import { extractPolicyNumber } from "@agent-portal/shared-utils";

export interface AgentAnswer {
  answer: string;
  data?: unknown;
  sources: Array<{
    system: string;
    collection?: string;
    table?: string;
    recordId?: string;
    url?: string;
  }>;
  limitations?: string[];
}

export interface DocumentMasterConfig {
  url: string;
  dmsUiUrl: string;
  defaultOcrModelName: string;
  defaultAgentModelName: string;
  timeoutMs: number;
}

export interface PortalChatBody {
  message: string;
  model?: string;
  context: {
    agentId?: string;
    userId?: string;
    correlationId?: string;
  };
}

interface DocumentQuestionRequest {
  question: string;
  policyNumber?: string;
  customerId?: string;
  documentType?: string;
  documentScope: "minimum" | "all";
  fetchStrategy: "vector-only" | "delta-only" | "latest";
  selectedOcrModelName: string;
  selectedAgentModelName: string;
}

interface DocumentCitation {
  handleId: string;
  documentType?: string;
  policyNumber?: string;
  excerpt: string;
}

interface DocumentQuestionResponse {
  answer: string;
  citations: DocumentCitation[];
  sourceHandleIds: string[];
  selectedOcrModelName: string;
  ocrModelUsedName: string;
  selectedAgentModelName: string;
  agentModelUsedName: string;
  routeTaken: string[];
  additionalDmsFetchOccurred: boolean;
}

export interface DocumentMasterClient {
  answerQuestion(body: PortalChatBody): Promise<AgentAnswer>;
}

const documentIntentPattern =
  /\b(document|documents|pdf|pdfs|file|files|ocr|scan|scanned|citation|citations|excerpt|dms|handle|handles)\b/i;
const documentTypePattern =
  /\b(policy|beneficiary|rider|amendment|claim|payment|correspondence)\s+(document|documents|pdf|pdfs|file|files)\b/i;
const detailedDocumentPattern = /\b(all|complete|full|detail|details|history|timeline|receipt|receipts)\b/i;
const policyDocumentType: Array<[RegExp, string]> = [
  [/\bbeneficiary\b/i, "BENEFICIARY_DOCUMENT"],
  [/\bpayment\b/i, "PAYMENT_RECEIPT"],
  [/\brider\b/i, "RIDER"],
  [/\bamendment\b/i, "AMENDMENT"],
  [/\bclaim\b/i, "CLAIM"],
  [/\bcorrespondence\b/i, "CORRESPONDENCE"],
  [/\bpolicy\s+(document|pdf|file)\b/i, "POLICY_DOCUMENT"]
];

export function isDocumentQuestion(message: string) {
  return documentIntentPattern.test(message) || documentTypePattern.test(message);
}

export function shouldEnrichPolicyQuestionWithDocuments(message: string) {
  const policyNumber = extractDocumentPolicyNumber(message);
  return policyNumber?.startsWith("L") ?? false;
}

export function isDocumentMasterUnavailableAnswer(answer: AgentAnswer) {
  return answer.limitations?.some((limitation) => limitation.startsWith("Document master unavailable")) ?? false;
}

export function createDocumentMasterClient(config: DocumentMasterConfig): DocumentMasterClient {
  return {
    async answerQuestion(body) {
      const request = toDocumentQuestionRequest(body, config);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), config.timeoutMs);

      try {
        const response = await fetch(`${config.url.replace(/\/+$/, "")}/api/v1/chat/question`, {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(request)
        });

        if (!response.ok) {
          throw new Error(`Document master returned ${response.status} ${response.statusText}`);
        }

        return toAgentAnswer((await response.json()) as DocumentQuestionResponse, config);
      } catch (error) {
        return documentMasterUnavailable(config, error);
      } finally {
        clearTimeout(timeout);
      }
    }
  };
}

function toDocumentQuestionRequest(body: PortalChatBody, config: DocumentMasterConfig): DocumentQuestionRequest {
  const shouldRequestAllDocuments = shouldUseAllDocumentScope(body.message);

  return {
    question: shouldRequestAllDocuments ? enrichDetailedDocumentQuestion(body.message) : body.message,
    policyNumber: extractDocumentPolicyNumber(body.message),
    documentType: shouldRequestAllDocuments ? undefined : inferDocumentType(body.message),
    documentScope: shouldRequestAllDocuments ? "all" : "minimum",
    fetchStrategy: "latest",
    selectedOcrModelName: config.defaultOcrModelName,
    selectedAgentModelName: normalizeDockerModelName(body.model) ?? config.defaultAgentModelName
  };
}

export function extractDocumentPolicyNumber(message: string) {
  return extractPolicyNumber(message) ?? message.match(/\bPOL-\d+\b/i)?.[0]?.toUpperCase();
}

function inferDocumentType(message: string) {
  return policyDocumentType.find(([pattern]) => pattern.test(message))?.[1];
}

function shouldUseAllDocumentScope(message: string) {
  return isDocumentQuestion(message) && detailedDocumentPattern.test(message);
}

function enrichDetailedDocumentQuestion(message: string) {
  return [
    message,
    "Include premium amount, policy type, premium due schedule, grace period, lapse rule, death benefit, exclusions, rider information, owner return or free-look terms, beneficiary change rules, and payment receipt history when supported by the documents."
  ].join("\n");
}

function normalizeDockerModelName(modelName?: string) {
  return modelName?.replace(/^docker\.io\//, "");
}

function toAgentAnswer(response: DocumentQuestionResponse, config: DocumentMasterConfig): AgentAnswer {
  const sources = toDocumentSources(response, config);
  const documentLines = sources.map((source) => `- ${source.collection ?? "Document"}: ${source.url ?? source.recordId}`);
  const citationLines = response.citations.map((citation) => {
    const detail = [citation.documentType, citation.policyNumber, citation.handleId].filter(Boolean).join(" | ");
    return `- ${detail}: ${citation.excerpt}`;
  });
  const route = response.routeTaken.length ? [`Route: ${response.routeTaken.join(" -> ")}`] : [];

  return {
    answer: [
      "Document Answer",
      response.answer,
      documentLines.length ? ["Document Sources:", ...documentLines].join("\n") : "",
      citationLines.length ? ["Citations:", ...citationLines].join("\n") : "",
      ...route
    ]
      .filter(Boolean)
      .join("\n\n"),
    data: {
      document: response
    },
    sources,
    limitations: sources.length ? [] : ["The document master response did not include document links."]
  };
}

function toDocumentSources(response: DocumentQuestionResponse, config: DocumentMasterConfig): AgentAnswer["sources"] {
  const citationsByHandle = new Map<string, DocumentCitation>();
  for (const citation of response.citations) {
    if (!citationsByHandle.has(citation.handleId)) {
      citationsByHandle.set(citation.handleId, citation);
    }
  }

  const handleIds = response.sourceHandleIds.length
    ? response.sourceHandleIds
    : [...new Set(response.citations.map((citation) => citation.handleId))];

  return handleIds.map((handleId) => {
    const citation = citationsByHandle.get(handleId);
    return {
      system: "DocumentMaster",
      collection: citation?.documentType ?? "Document",
      recordId: handleId,
      url: documentViewUrl(config.dmsUiUrl, handleId)
    };
  });
}

function documentViewUrl(dmsUiUrl: string, handleId: string) {
  return `${dmsUiUrl.replace(/\/+$/, "")}/documents/${encodeURIComponent(handleId)}`;
}

function documentMasterUnavailable(config: DocumentMasterConfig, error: unknown): AgentAnswer {
  const detail = error instanceof Error ? error.message : "Unknown document master error.";
  return {
    answer: "Document master agent is not available. I did not answer this document question from portal policy data.",
    sources: [],
    limitations: [`Document master unavailable at ${config.url}. ${detail}`]
  };
}
