import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Bot,
  ClipboardList,
  Cpu,
  ExternalLink,
  FileSearch,
  Landmark,
  LifeBuoy,
  MessageSquareText,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  WalletCards
} from "lucide-react";
import { portalApi } from "../api-client/client";
import type {
  AgentAnswer,
  CommissionRecord,
  FormRecord,
  InforcePolicy,
  SourceReference,
  SubmittedPolicy
} from "../api-client/types";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { cn } from "../lib/utils";

interface ChatMessage {
  role: "agent" | "user";
  text: string;
  sources?: ChatSource[];
  model?: string;
}

interface ChatSource {
  key: string;
  label: string;
  url?: string;
}

const demoQuestion = "What is the status of policy NB1001 and when will I receive commission?";

function answerData<T>(answer: AgentAnswer<T> | undefined): T | undefined {
  return answer?.data;
}

function statusTone(status: string) {
  const normalized = status.toLowerCase();
  if (normalized.includes("active") || normalized.includes("approved") || normalized.includes("issued") || normalized.includes("paid")) {
    return "teal";
  }
  if (normalized.includes("pending") || normalized.includes("review") || normalized.includes("grace") || normalized.includes("submitted")) {
    return "amber";
  }
  if (normalized.includes("declined") || normalized.includes("lapsed") || normalized.includes("held")) {
    return "rose";
  }
  return "neutral";
}

function toChatSource(source: SourceReference, index: number): ChatSource {
  const label = source.url
    ? source.recordId ?? source.collection ?? source.table ?? source.system
    : source.collection ?? source.table ?? source.recordId ?? source.system;

  return {
    key: [source.system, source.collection, source.table, source.recordId, source.url, index].filter(Boolean).join("|"),
    label,
    url: source.url
  };
}

function DataPanel({ title, icon: Icon, children }: { title: string; icon: typeof ClipboardList; children: React.ReactNode }) {
  return (
    <section className="min-w-0 border-t border-portal-line bg-white">
      <div className="flex h-12 items-center gap-2 border-b border-portal-line px-4">
        <Icon className="h-4 w-4 text-portal-teal" aria-hidden="true" />
        <h2 className="text-sm font-semibold text-portal-ink">{title}</h2>
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

function Metric({ label, value, icon: Icon, accent }: { label: string; value: string; icon: typeof ShieldCheck; accent: string }) {
  return (
    <div className="border border-portal-line bg-white p-4 shadow-soft">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-normal text-neutral-500">{label}</span>
        <Icon className={cn("h-4 w-4", accent)} aria-hidden="true" />
      </div>
      <div className="mt-3 text-2xl font-semibold text-portal-ink">{value}</div>
    </div>
  );
}

function PolicyRows({ rows }: { rows: SubmittedPolicy[] | InforcePolicy[] }) {
  return (
    <div className="overflow-hidden">
      <table className="w-full table-fixed text-left text-sm">
        <colgroup>
          <col className="w-24" />
          <col />
          <col className="w-28" />
        </colgroup>
        <thead className="text-xs uppercase text-neutral-500">
          <tr className="border-b border-portal-line">
            <th className="py-2 pr-3 font-medium">Policy</th>
            <th className="py-2 pr-3 font-medium">Product</th>
            <th className="py-2 pr-3 font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((policy) => (
            <tr className="border-b border-portal-line last:border-0" key={policy.policyNumber}>
              <td className="py-3 pr-3 font-medium text-portal-ink">{policy.policyNumber}</td>
              <td className="py-3 pr-3 text-neutral-700">
                <div className="break-words">{policy.product}</div>
                <div className="mt-1 text-xs text-neutral-500">
                  {"submittedDate" in policy ? policy.submittedDate : policy.nextPremiumDueDate}
                </div>
              </td>
              <td className="py-3 pr-3">
                <Badge tone={statusTone(policy.status)}>{policy.status}</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CommissionRows({ rows }: { rows: CommissionRecord[] }) {
  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <div className="border border-portal-line bg-white p-3" key={row.commissionId}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-medium text-portal-ink">{row.policyNumber}</div>
              <div className="mt-1 text-sm text-neutral-600">
                ${row.amount.toFixed(2)} {row.currency}
              </div>
            </div>
            <Badge tone={statusTone(row.status)}>{row.status}</Badge>
          </div>
          <div className="mt-3 text-xs text-neutral-500">{row.paidDate ?? row.expectedPaymentDate ?? row.holdReason ?? "No payment date"}</div>
        </div>
      ))}
    </div>
  );
}

function FormsList({ rows }: { rows: FormRecord[] }) {
  return (
    <div className="space-y-3">
      {rows.slice(0, 5).map((form) => (
        <a
          className="group block border border-portal-line bg-white p-3 transition-colors hover:border-portal-teal"
          href={form.url}
          key={form.formId}
          rel="noreferrer"
          target="_blank"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-medium text-portal-ink">{form.title}</div>
              <div className="mt-1 text-sm text-neutral-600">{form.category}</div>
            </div>
            <ArrowRight className="h-4 w-4 text-neutral-400 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </div>
        </a>
      ))}
    </div>
  );
}

export function PortalDashboard() {
  const [formQuery, setFormQuery] = useState("beneficiary");
  const [message, setMessage] = useState(demoQuestion);
  const [selectedModel, setSelectedModel] = useState(portalApi.defaultLocalLlmModel);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "agent",
      text: "Ask Nbot is ready for A100."
    }
  ]);

  const newBusiness = useQuery<AgentAnswer<SubmittedPolicy[]>>({ queryKey: ["new-business"], queryFn: portalApi.newBusinessPolicies });
  const inforce = useQuery<AgentAnswer<InforcePolicy[]>>({ queryKey: ["inforce"], queryFn: portalApi.inforcePolicies });
  const commissions = useQuery<AgentAnswer<CommissionRecord[]>>({ queryKey: ["commissions"], queryFn: portalApi.commissions });
  const forms = useQuery<AgentAnswer<FormRecord[]>>({ queryKey: ["forms", formQuery], queryFn: () => portalApi.forms(formQuery) });

  const submittedPolicies = answerData(newBusiness.data) ?? [];
  const inforcePolicies = answerData(inforce.data) ?? [];
  const commissionRows = answerData(commissions.data) ?? [];
  const formRows = answerData(forms.data) ?? [];

  const requirements = useMemo(
    () => submittedPolicies.reduce((count, policy) => count + policy.pendingRequirements.length, 0),
    [submittedPolicies]
  );

  const chat = useMutation({
    mutationFn: ({ prompt, model }: { prompt: string; model: string }) => portalApi.chat(prompt, model),
    onSuccess: (answer, variables) => {
      setMessages((current) => [
        ...current,
        {
          role: "agent",
          text: answer.answer,
          sources: answer.sources?.map(toChatSource),
          model: variables.model
        }
      ]);
    },
    onError: (error) => {
      setMessages((current) => [
        ...current,
        {
          role: "agent",
          text: error instanceof Error ? error.message : "Ask Nbot could not complete the request."
        }
      ]);
    }
  });

  function submitChat(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) {
      return;
    }
    setMessages((current) => [...current, { role: "user", text: trimmed }]);
    setMessage("");
    chat.mutate({ prompt: trimmed, model: selectedModel });
  }

  return (
    <div className="min-h-screen bg-[#f7f8f5] text-portal-ink">
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)_390px]">
        <aside className="border-b border-portal-line bg-portal-ink text-white lg:border-b-0 lg:border-r">
          <div className="flex h-16 items-center gap-3 px-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-white text-portal-ink">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-sm font-semibold">Ask Nbot</div>
              <div className="text-xs text-neutral-300">Agent Portal</div>
            </div>
          </div>
          <nav className="grid grid-cols-2 gap-1 px-3 pb-3 text-sm lg:grid-cols-1">
            {[
              { Icon: ShieldCheck, label: "Overview" },
              { Icon: ClipboardList, label: "Policies" },
              { Icon: WalletCards, label: "Commissions" },
              { Icon: FileSearch, label: "Forms" }
            ].map(({ Icon, label }) => (
              <button
                className="flex h-10 items-center gap-2 rounded-md px-3 text-left text-neutral-200 hover:bg-white/10"
                key={label}
                type="button"
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <main className="min-w-0">
          <header className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-portal-line bg-white px-5 py-3">
            <div>
              <h1 className="text-lg font-semibold text-portal-ink">Agent Workspace</h1>
              <p className="text-sm text-neutral-600">A100 · Local PoC</p>
            </div>
            <Button
              onClick={() => {
                newBusiness.refetch();
                inforce.refetch();
                commissions.refetch();
                forms.refetch();
              }}
              title="Refresh portal data"
              type="button"
              variant="secondary"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Refresh
            </Button>
          </header>

          <div className="grid gap-4 p-4 xl:grid-cols-4">
            <Metric accent="text-portal-teal" icon={ShieldCheck} label="Submitted" value={String(submittedPolicies.length)} />
            <Metric accent="text-portal-violet" icon={Landmark} label="Inforce" value={String(inforcePolicies.length)} />
            <Metric accent="text-portal-amber" icon={LifeBuoy} label="Requirements" value={String(requirements)} />
            <Metric accent="text-portal-rose" icon={WalletCards} label="Commissions" value={String(commissionRows.length)} />
          </div>

          <div className="grid gap-4 px-4 pb-4 xl:grid-cols-2">
            <DataPanel icon={ClipboardList} title="New Business">
              <PolicyRows rows={submittedPolicies} />
            </DataPanel>

            <DataPanel icon={ShieldCheck} title="Inforce Policies">
              <PolicyRows rows={inforcePolicies} />
            </DataPanel>

            <DataPanel icon={WalletCards} title="Commission Activity">
              <CommissionRows rows={commissionRows} />
            </DataPanel>

            <DataPanel icon={FileSearch} title="Forms">
              <div className="mb-3 flex gap-2">
                <div className="relative min-w-0 flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" aria-hidden="true" />
                  <input
                    className="h-9 w-full border border-portal-line bg-white pl-9 pr-3 text-sm outline-none focus:border-portal-teal"
                    onChange={(event) => setFormQuery(event.target.value)}
                    value={formQuery}
                  />
                </div>
              </div>
              <FormsList rows={formRows} />
            </DataPanel>
          </div>
        </main>

        <aside className="flex min-h-[620px] flex-col border-t border-portal-line bg-white lg:border-l lg:border-t-0">
          <div className="border-b border-portal-line px-4 py-4">
            <div className="flex items-center gap-2">
              <MessageSquareText className="h-5 w-5 text-portal-teal" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold">Ask Nbot</div>
                <div className="text-xs text-neutral-500">Master Agent · A2A · Docker AI</div>
              </div>
            </div>
            <label className="mt-3 flex items-center gap-2 text-xs font-medium text-neutral-600" htmlFor="local-llm-model">
              <Cpu className="h-4 w-4 text-portal-violet" aria-hidden="true" />
              Model
            </label>
            <select
              className="mt-1 h-10 w-full border border-portal-line bg-white px-3 text-sm text-portal-ink outline-none focus:border-portal-teal"
              id="local-llm-model"
              onChange={(event) => setSelectedModel(event.target.value)}
              value={selectedModel}
            >
              {portalApi.localLlmModels.map((model) => (
                <option key={model} value={model}>
                  {model}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((item, index) => (
              <div
                className={cn(
                  "max-w-[92%] border p-3 text-sm",
                  item.role === "user"
                    ? "ml-auto border-portal-ink bg-portal-ink text-white"
                    : "border-portal-line bg-portal-field text-portal-ink"
                )}
                key={`${item.role}-${index}`}
              >
                <div className="whitespace-pre-line break-words leading-6">{item.text}</div>
                {item.sources?.length ? (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {item.sources.map((source) => (
                      source.url ? (
                        <a href={source.url} key={source.key} rel="noreferrer" target="_blank" title={`Open ${source.label}`}>
                          <Badge className="gap-1 hover:border-portal-teal hover:bg-white" tone="teal">
                            <span>{source.label}</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </Badge>
                        </a>
                      ) : (
                        <Badge key={source.key} tone="teal">
                          {source.label}
                        </Badge>
                      )
                    ))}
                  </div>
                ) : null}
                {item.model ? (
                  <div className="mt-2">
                    <Badge tone="violet">{item.model}</Badge>
                  </div>
                ) : null}
              </div>
            ))}
            {chat.isPending ? (
              <div className="max-w-[92%] border border-portal-line bg-portal-field p-3 text-sm text-neutral-600">
                Working through A2A agents with {selectedModel}...
              </div>
            ) : null}
          </div>

          <form className="border-t border-portal-line p-3" onSubmit={submitChat}>
            <div className="flex gap-2">
              <textarea
                className="min-h-20 flex-1 resize-none border border-portal-line bg-white p-3 text-sm outline-none focus:border-portal-teal"
                onChange={(event) => setMessage(event.target.value)}
                value={message}
              />
              <Button disabled={chat.isPending} size="icon" title="Send message" type="submit">
                <Send className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </form>
        </aside>
      </div>
    </div>
  );
}
