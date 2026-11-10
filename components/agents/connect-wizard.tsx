"use client";

import { Dialog as D } from "radix-ui";
import { ArrowRight, Check, Link2, Radio as RadioIcon, X } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { useEffect, useMemo, useState } from "react";
import {
  Badge,
  Button,
  ChoiceCard,
  ConnectedChip,
  Dialog,
  DialogContent,
  Field,
  IconButton,
  Input,
  RadioGroup,
  Select,
  Spinner,
  StatusChip,
  Toggle,
  toast,
} from "@/components/ui";
import { CodeBlock } from "@/components/landing/code-block";
import { useLive, type AgentActivity } from "@/components/live/live-provider";
import { cn } from "@/lib/cn";
import { listActionTypes, listCustomers } from "@/lib/data";
import { formatMoney } from "@/lib/format";
import { NOW } from "@/lib/clock";
import { useAppState } from "@/lib/store";
import { useRouter } from "next/navigation";
import type { Agent } from "@/lib/types";

const steps = ["Choose source", "Authorize", "Detect actions", "Set limits", "Review", "First action"] as const;
const FIRST_ACTION = steps.length - 1;

const sources = [
  { id: "decagon", name: "Decagon", description: "Support agents built on Decagon.", icon: <BrandLogo name="Decagon" size={32} /> },
  { id: "sierra", name: "Sierra", description: "Voice and chat agents built on Sierra.", icon: <BrandLogo name="Sierra" size={32} /> },
  { id: "intercom", name: "Intercom", description: "Fin agents in your Intercom workspace.", icon: <BrandLogo name="Intercom" size={32} /> },
  { id: "ada", name: "Ada", description: "Ada agents in your help center.", icon: <BrandLogo name="Ada" size={32} /> },
  { id: "zendesk", name: "Zendesk", description: "Zendesk AI agents.", icon: <BrandLogo name="Zendesk" size={32} /> },
  { id: "salesforce", name: "Salesforce", description: "Agentforce agents.", icon: <BrandLogo name="Salesforce" size={32} /> },
  { id: "kustomer", name: "Kustomer", description: "Kustomer AI agents.", icon: <BrandLogo name="Kustomer" size={32} /> },
  { id: "custom", name: "Custom API", description: "Any in-house agent, through the Warg API.", icon: <BrandLogo name="Custom API" size={32} /> },
];

/**
 * The tools each vendor's agents expose, as Warg finds them when it reads the agent's configuration: each matched to the
 * Warg action type it is, or null for one that moves no money and changes nothing, which is only recorded.
 */
const DETECTED: Record<string, [tool: string, warg: string | null][]> = {
  decagon: [["issue_refund", "refund"], ["create_store_credit", "store_credit"], ["send_goodwill_payment", "goodwill_payment"], ["commit_to_customer", "customer_promise"], ["lookup_order", null]],
  sierra: [["refund_order", "refund"], ["apply_account_credit", "store_credit"], ["offer_goodwill", "goodwill_payment"], ["schedule_callback", "customer_promise"], ["get_order_status", null]],
  intercom: [["fin_issue_refund", "refund"], ["fin_apply_credit", "store_credit"], ["fin_promise_follow_up", "customer_promise"], ["fin_search_help_center", null]],
  ada: [["process_refund", "refund"], ["issue_voucher", "store_credit"], ["handoff_to_human", null]],
  zendesk: [["zd_refund", "refund"], ["zd_store_credit", "store_credit"], ["zd_commitment", "customer_promise"], ["zd_read_ticket", null]],
  salesforce: [["apply_discount", "discount"], ["create_purchase_order", "purchase_order"], ["send_quote_email", "email_send"], ["read_opportunity", null]],
  kustomer: [["kustomer_refund", "refund"], ["kustomer_credit", "store_credit"], ["kustomer_promise", "customer_promise"], ["kustomer_lookup", null]],
  custom: [],
};

const NO_TOOLS: [string, string | null][] = [];

/** Where a new agent's limits start: low, so most of its first actions go to a person until the record supports more. */
const START: Record<string, string> = { refund: "250", store_credit: "300", goodwill_payment: "50", discount: "500", purchase_order: "1000", customer_promise: "20", email_send: "1000", access_grant: "0" };

/** How long the wizard shows Warg reading the vendor's tools, and, in the demo, before the first action arrives. */
const DETECT_MS = 900;
const DEMO_FIRST_MS = 2200;

/**
 * Connect agent: a dialog with a step rail on the left (Unify 186, 190). Warg reads the vendor's tools and maps them,
 * the person sets limits, and once it is connected the wizard listens until the agent's first action arrives, so the
 * person sees with their own eyes that the agent now routes through Warg.
 */
export function ConnectWizard({ open, onOpenChange, initialSource }: { open: boolean; onOpenChange: (o: boolean) => void; initialSource?: string | null }) {
  /** Chosen during onboarding, so that choice is not asked again. */
  const chosen = sources.find((s) => s.id === initialSource)?.id;
  const { connectAgent, completeSetup, toggleWatching, shadow, setShadow } = useAppState();
  const live = useLive();
  const router = useRouter();
  const [step, setStep] = useState(chosen ? 1 : 0);
  const [source, setSource] = useState(chosen ?? "decagon");
  const [authorized, setAuthorized] = useState(false);
  const [name, setName] = useState("Returns agent");
  const [mapping, setMapping] = useState<Record<string, string | null>>({});
  const [detected, setDetected] = useState(false);
  const [limits, setLimits] = useState<Record<string, string>>({});
  const [watchOnly, setWatchOnly] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [agentId, setAgentId] = useState<string | null>(null);
  const [first, setFirst] = useState<AgentActivity["first_action"]>(null);
  /** The demo's agent as connected, so its first action can be kept on it. */
  const [demoAgent, setDemoAgent] = useState<Agent | null>(null);

  const reset = () => {
    setStep(0);
    setAuthorized(false);
    setDetected(false);
    setAgentId(null);
    setFirst(null);
    setDemoAgent(null);
    setConnecting(false);
  };
  const src = sources.find((s) => s.id === source)!;
  const types = listActionTypes();
  const tools = DETECTED[source] ?? NO_TOOLS;
  // For your own agents, every check says its action type: start with the money and customer ones.
  const limited = useMemo(() => (source === "custom" ? ["refund", "store_credit", "goodwill_payment", "customer_promise"] : [...new Set(Object.values(mapping).filter((t): t is string => !!t))]), [source, mapping]);
  const canNext = step === 1 ? authorized && name.trim().length > 0 : step === 2 ? detected : true;

  // Warg reads the vendor's tools when the person reaches the step, and maps each one.
  useEffect(() => {
    if (step !== 2 || detected) return;
    const t = window.setTimeout(() => {
      setMapping(Object.fromEntries(tools.map(([tool, warg]) => [tool, warg])));
      setLimits((l) => ({ ...Object.fromEntries(tools.flatMap(([, w]) => (w ? [[w, START[w] ?? "0"]] : []))), ...l }));
      setDetected(true);
    }, DETECT_MS);
    return () => window.clearTimeout(t);
  }, [step, detected, tools]);

  // Listening for the first action: on a real workspace, by asking the server; in the demo, the agent's first refund.
  useEffect(() => {
    if (step !== FIRST_ACTION || !agentId || first) return;
    if (live) {
      let stop = false;
      const poll = async () => {
        try {
          const a = await live.agentActivity(agentId);
          if (!stop && a.first_action) {
            setFirst(a.first_action);
            return;
          }
        } catch {
          // A missed poll is retried on the next one.
        }
        if (!stop) window.setTimeout(() => void poll(), 2000);
      };
      void poll();
      return () => {
        stop = true;
      };
    }
    const t = window.setTimeout(() => {
      const type = limited[0] ?? "refund";
      const max = Number(limits[type] ?? 0);
      const amount = Math.max(12, Math.min(48, Math.round(max * 0.2)));
      const customer = listCustomers()[3]?.name ?? "a customer";
      const label = types.find((x) => x.id === type)?.label ?? "Refund";
      const within = amount <= max;
      const seen = {
        id: `act_first_${agentId}`,
        type,
        amount: amount * 100,
        summary: `${label} ${formatMoney(amount)} to ${customer}`,
        status: watchOnly ? "approved" : within ? "approved" : "waiting",
        reason: watchOnly ? `Watch only: Warg would ${within ? "approve it, within the limit" : "send it to a person"}. Nothing was held.` : within ? `Within ${name}'s ${label.toLowerCase()} limit of ${formatMoney(max)}.` : "Over the limit, so a person decides.",
        created_at: NOW.toISOString(),
      };
      setFirst(seen);
      if (demoAgent) connectAgent({ ...demoAgent, firstAction: { summary: seen.summary, reason: seen.reason, at: seen.created_at } });
    }, DEMO_FIRST_MS);
    return () => window.clearTimeout(t);
  }, [step, agentId, first, live, limited, limits, types, watchOnly, name, demoAgent, connectAgent]);

  const finish = async () => {
    const cents = Object.fromEntries(limited.map((t) => [t, Math.round(Number(limits[t] ?? START[t] ?? 0) * 100)]));
    setConnecting(true);
    try {
      if (live) {
        const { id } = await live.connectAgent({ name: name.trim(), vendor: source === "custom" ? "in_house" : source, limits: cents, watchOnly });
        setAgentId(id);
      } else {
        const id = `agt_${name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_${Object.keys(limits).length}`;
        const made: Agent = {
          id,
          name: name.trim(),
          vendorId: source === "custom" ? "in_house" : source,
          modelVersion: "2026-10-18",
          ownerId: "usr_priya",
          status: "active",
          connectedAt: NOW.toISOString(),
          watching: true,
          watchOnly,
          description: `Connected from ${src.name} on Oct 18.`,
          limits: limited.map((t) => {
            const def = types.find((x) => x.id === t);
            return { actionTypeId: t, kind: def?.limitKind === "count" ? ("count" as const) : ("amount" as const), value: Number(limits[t] ?? START[t] ?? 0), currency: "USD", period: def?.limitKind === "count" ? ("day" as const) : ("action" as const) };
          }),
        };
        connectAgent(made);
        setDemoAgent(made);
        toggleWatching(id);
        if (watchOnly && !shadow.workspace) setShadow({ ...shadow, agents: [...shadow.agents.filter((x) => x !== id), id] });
        completeSetup("agent");
        setAgentId(id);
      }
      setStep(FIRST_ACTION);
    } catch (e) {
      toast("The agent was not connected.", { tone: "neutral", body: e instanceof Error ? e.message : "Warg could not be reached." });
    } finally {
      setConnecting(false);
    }
  };

  const close = () => {
    onOpenChange(false);
    reset();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) reset();
      }}
    >
      <DialogContent width={880} height={600} className="flex-row max-md:flex-col" aria-describedby={undefined}>
        <aside className="flex w-50 shrink-0 flex-col border-r border-border bg-section p-6 max-md:w-full max-md:border-b max-md:border-r-0 max-md:px-4 max-md:py-3">
          <D.Title className="text-title font-semibold text-ink">Connect agent</D.Title>
          <ol className="mt-6 flex flex-col gap-1 max-md:hidden">
            {steps.map((s, i) => (
              <li
                key={s}
                aria-current={i === step ? "step" : undefined}
                className={cn("flex h-9 items-center gap-2.5 rounded-control px-2 text-body", i === step ? "bg-selected text-ink" : i < step ? "text-ink" : "text-ink-secondary")}
              >
                <span
                  className={cn(
                    "flex size-4 items-center justify-center rounded-full [&_svg]:size-2.5",
                    i < step || (i === FIRST_ACTION && first) ? "bg-approved-solid text-on-solid" : i === step ? "border border-ink" : "border border-border-control",
                  )}
                >
                  {(i < step || (i === FIRST_ACTION && first)) && <Check strokeWidth={3} aria-hidden />}
                </span>
                {s}
              </li>
            ))}
          </ol>
        </aside>
        <section className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="flex h-13 shrink-0 items-center border-b border-border pl-6 pr-3">
            <h3 className="flex-1 text-body font-medium">{steps[step]}</h3>
            <D.Close asChild>
              <IconButton label="Close">
                <X />
              </IconButton>
            </D.Close>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto p-6">
            {step === 0 && (
              <>
                <p className="text-body font-medium">Where does this agent run?</p>
                <p className="mb-4 text-body text-ink-secondary">Warg works the same way for every vendor and for agents you build.</p>
                <RadioGroup
                  value={source}
                  onValueChange={(v) => {
                    setSource(v);
                    setDetected(false);
                  }}
                  className="grid grid-cols-2 gap-4 max-md:grid-cols-1"
                  aria-label="Agent source"
                >
                  {sources.map((s) => (
                    <ChoiceCard key={s.id} value={s.id} icon={s.icon} title={s.name} description={s.description} className="min-h-24" />
                  ))}
                </RadioGroup>
              </>
            )}
            {step === 1 && (
              <div className="flex max-w-120 flex-col gap-5">
                <p className="text-body text-ink-secondary">
                  {source === "custom"
                    ? "Your agent asks Warg before each action with one call. Warg never sees the agent's prompts."
                    : `Warg asks ${src.name} to route every action through it before it runs. Warg never sees the agent's prompts.`}
                </p>
                <div className="flex items-center gap-3 rounded-card border border-border p-4">
                  {src.icon}
                  <span className="flex-1">
                    <span className="block text-body font-medium">{src.name}</span>
                    <span className="block text-small text-ink-secondary">{authorized ? (source === "custom" ? "Ready for its first call" : "Connected as fieldstone-support") : "Not connected"}</span>
                  </span>
                  {authorized ? (
                    <ConnectedChip />
                  ) : (
                    <Button icon={<Link2 />} onClick={() => setAuthorized(true)}>
                      {source === "custom" ? "Use the Warg API" : `Connect ${src.name}`}
                    </Button>
                  )}
                </div>
                <Field label="Agent name" help="How this agent appears in Approvals and the record.">
                  {(f) => <Input id={f.id} aria-describedby={f.describedBy} value={name} onChange={(e) => setName(e.target.value)} />}
                </Field>
              </div>
            )}
            {step === 2 &&
              (source === "custom" ? (
                <div className="flex max-w-130 flex-col gap-3">
                  <p className="text-body text-ink">Your agent names the action type on every check, so there is nothing to map.</p>
                  <p className="text-body text-ink-secondary">
                    Next, set limits for the kinds of action it takes. Any other kind it sends goes to a person until you give it a limit.
                  </p>
                </div>
              ) : !detected ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-center" role="status">
                  <Spinner label={`Reading ${src.name}'s actions`} />
                  <p className="text-body text-ink">Reading {name}&apos;s actions in {src.name}</p>
                  <p className="max-w-90 text-small text-ink-secondary">Warg looks at what the agent can do, and matches each action to a kind Warg decides on.</p>
                </div>
              ) : (
                <>
                  <p className="mb-4 flex items-center gap-2 text-body text-ink">
                    <Check className="size-4 text-approved" aria-hidden />
                    Warg found {tools.length} actions in {src.name} and matched {tools.filter(([, w]) => w).length}. Check them before you continue.
                  </p>
                  <div className="overflow-hidden rounded-card border border-border">
                    <div className="grid h-11 grid-cols-[1fr_2rem_1fr] items-center gap-4 border-b border-border px-4 text-label text-ink-secondary">
                      <span>Action in {src.name}</span>
                      <span />
                      <span>Warg action type</span>
                    </div>
                    {tools.map(([tool]) => (
                      <div key={tool} className="detect-row grid min-h-14 grid-cols-[1fr_2rem_1fr] items-center gap-4 border-b border-border bg-section px-4 last:border-b-0">
                        <span className="font-mono text-label text-ink">{tool}</span>
                        <ArrowRight className="size-4 text-ink-secondary" aria-hidden />
                        {mapping[tool] ? (
                          <Select
                            aria-label={`Warg action type for ${tool}`}
                            size="sm"
                            value={mapping[tool]!}
                            onValueChange={(v) => setMapping({ ...mapping, [tool]: v })}
                            options={types.map((t) => ({ value: t.id, label: t.label }))}
                          />
                        ) : (
                          <span className="flex items-center gap-2 text-small text-ink-secondary">
                            <Badge tone="neutral">Recorded only</Badge>
                            Reads, never moves money
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              ))}
            {step === 3 && (
              <div className="flex max-w-120 flex-col gap-4">
                <p className="text-body text-ink-secondary">Actions inside these limits run without a person. Anything above goes to Approvals. Start low; Warg suggests raising limits once the record supports it.</p>
                {limited.map((t) => {
                  const def = types.find((x) => x.id === t);
                  if (!def) return null;
                  return (
                    <Field key={t} label={def.label} help={def.limitKind === "amount" ? "Per action. Enter 0 to send every one to a person." : "Per day."}>
                      {(f) => (
                        <Input
                          id={f.id}
                          aria-describedby={f.describedBy}
                          inputMode="decimal"
                          value={limits[t] ?? START[t] ?? "0"}
                          onChange={(e) => setLimits({ ...limits, [t]: e.target.value.replace(/[^\d.]/g, "") })}
                          icon={def.limitKind === "amount" ? <span className="text-body">$</span> : undefined}
                        />
                      )}
                    </Field>
                  );
                })}
                <label className="mt-1 flex items-start justify-between gap-4 rounded-card border border-border p-4">
                  <span>
                    <span className="block text-body font-medium text-ink">Start in Watch only</span>
                    <span className="block text-small text-ink-secondary">Warg decides and records every action, and holds nothing. Turn it off once its decisions look right.</span>
                  </span>
                  <Toggle checked={watchOnly} onCheckedChange={setWatchOnly} aria-label="Start in Watch only" />
                </label>
              </div>
            )}
            {step === 4 && (
              <dl className="divide-y divide-border rounded-card border border-border">
                {[
                  ["Source", src.name],
                  ["Name", name],
                  ["Actions", source === "custom" ? "Named on each check" : `${tools.filter(([t]) => mapping[t]).length} matched, ${tools.filter(([t]) => !mapping[t]).length} recorded only`],
                  ...limited.map((t) => {
                    const def = types.find((x) => x.id === t);
                    const v = Number(limits[t] ?? START[t] ?? 0);
                    return [`${def?.label} limit`, def?.limitKind === "amount" ? (v ? `${formatMoney(v)} per action` : "Every one goes to a person") : `${v} per day`];
                  }),
                  ["Starts", watchOnly ? "In Watch only: decided and recorded, nothing held" : "Live: actions over a limit wait for a person"],
                ].map(([k, v]) => (
                  <div key={k} className="flex min-h-11 items-center gap-4 px-4 text-body">
                    <dt className="w-40 text-ink-secondary">{k}</dt>
                    <dd className="text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            {step === FIRST_ACTION && (
              <div className="flex max-w-130 flex-col gap-5">
                {!first ? (
                  <>
                    <div className="flex items-center gap-3" role="status">
                      <span className="listen-dot" aria-hidden />
                      <span className="text-body text-ink">Listening for {name}&apos;s first action</span>
                    </div>
                    <p className="text-body text-ink-secondary">
                      {source === "custom"
                        ? "Make your agent's first check with this call. It shows up here the moment it arrives."
                        : `Warg is now in ${src.name}'s path. The next time ${name} proposes an action, it shows up here.`}
                    </p>
                    {source === "custom" && (
                      <CodeBlock
                        samples={[
                          { label: "TypeScript", lang: "ts", code: `const result = await warg.check({\n  agent: "${agentId}",\n  action: "refund",\n  amount: 4800, // in cents\n  customer: "cus_123",\n});` },
                          { label: "cURL", lang: "bash", code: `curl -X POST https://trywarg.com/v1/checks \\\n  -H "Authorization: Bearer $WARG_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"agent":"${agentId}","action":"refund","amount":4800,"customer":"cus_123"}'` },
                        ]}
                      />
                    )}
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2 text-body text-ink">
                      <RadioIcon className="size-4 text-approved" aria-hidden />
                      {name} routes through Warg. Its first action arrived.
                    </div>
                    <div data-first-action className="first-action flex items-center gap-3 rounded-card border border-border p-4">
                      <span className="min-w-0 flex-1">
                        <span className="block text-body font-medium text-ink">{first.summary}</span>
                        <span className="block text-small text-ink-secondary">{first.reason}</span>
                      </span>
                      {/* In Watch only nothing was decided for real: it says so, rather than show an approval. */}
                      {watchOnly ? <Badge tone="neutral">Watch only</Badge> : (["approved", "waiting", "rejected"] as const).includes(first.status as "approved") && <StatusChip status={first.status as "approved"} />}
                    </div>
                    <p className="text-small text-ink-secondary">It is on the record, with the rest of its actions to come, in Decisions and on the agent&apos;s page.</p>
                  </>
                )}
              </div>
            )}
          </div>
          <footer className="flex h-17 shrink-0 items-center justify-between border-t border-border px-6">
            {step === 0 ? (
              <D.Close asChild>
                <Button>Cancel</Button>
              </D.Close>
            ) : step === FIRST_ACTION ? (
              <Button onClick={close}>Done</Button>
            ) : (
              <Button onClick={() => setStep(step - 1)}>Back</Button>
            )}
            {step < FIRST_ACTION - 1 ? (
              <Button variant="primary" disabled={!canNext} onClick={() => setStep(step + 1)}>
                Next
              </Button>
            ) : step === FIRST_ACTION - 1 ? (
              <Button variant="primary" disabled={connecting} onClick={() => void finish()}>
                Connect agent
              </Button>
            ) : (
              <Button
                variant="primary"
                disabled={!agentId}
                onClick={() => {
                  const id = agentId;
                  close();
                  if (id) router.push(`/agents/${id}`);
                }}
              >
                Open agent
              </Button>
            )}
          </footer>
        </section>
      </DialogContent>
    </Dialog>
  );
}
