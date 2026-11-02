"use client";

import { Dialog as D } from "radix-ui";
import { ArrowRight, Check, Link2, X } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { useState } from "react";
import {
  Banner,
  Button,
  ChoiceCard,
  Dialog,
  DialogContent,
  Field,
  IconButton,
  Input,
  RadioGroup,
  Select,
  toast,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { listActionTypes } from "@/lib/data";
import { formatMoney } from "@/lib/format";
import { NOW } from "@/lib/clock";
import { useAppState } from "@/lib/store";
import { useRouter } from "next/navigation";

const steps = ["Choose source", "Authorize", "Choose actions", "Set limits", "Review"] as const;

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

const vendorActions = [
  { vendor: "issue_refund", warg: "refund" },
  { vendor: "create_store_credit", warg: "store_credit" },
  { vendor: "send_goodwill_payment", warg: "goodwill_payment" },
  { vendor: "commit_to_customer", warg: "customer_promise" },
];

/** Connect agent: 880 by 600 dialog with a step rail on the left (Unify 186, 190). */
export function ConnectWizard({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { connectAgent, completeSetup, toggleWatching } = useAppState();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [source, setSource] = useState("decagon");
  const [authorized, setAuthorized] = useState(false);
  const [name, setName] = useState("Returns agent");
  const [mapping, setMapping] = useState<Record<string, string>>(Object.fromEntries(vendorActions.map((a) => [a.vendor, a.warg])));
  const [limits, setLimits] = useState<Record<string, string>>({ refund: "250", store_credit: "300", goodwill_payment: "0", customer_promise: "20" });

  const reset = () => {
    setStep(0);
    setAuthorized(false);
  };
  const canNext = step === 1 ? authorized && name.trim().length > 0 : true;
  const src = sources.find((s) => s.id === source)!;
  const types = listActionTypes();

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
                    i < step ? "bg-approved-solid text-on-solid" : i === step ? "border border-ink" : "border border-border-control",
                  )}
                >
                  {i < step && <Check strokeWidth={3} aria-hidden />}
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
                <RadioGroup value={source} onValueChange={setSource} className="grid grid-cols-2 gap-4 max-md:grid-cols-1" aria-label="Agent source">
                  {sources.map((s) => (
                    <ChoiceCard key={s.id} value={s.id} icon={s.icon} title={s.name} description={s.description} className="min-h-24" />
                  ))}
                </RadioGroup>
              </>
            )}
            {step === 1 && (
              <div className="flex max-w-120 flex-col gap-5">
                <p className="text-body text-ink-secondary">
                  Warg asks {src.name} to route every action through it before it runs. Warg never sees the agent&apos;s prompts.
                </p>
                <div className="flex items-center gap-3 rounded-card border border-border p-4">
                  {src.icon}
                  <span className="flex-1">
                    <span className="block text-body font-medium">{src.name}</span>
                    <span className="block text-small text-ink-secondary">{authorized ? "Connected as fieldstone-support" : "Not connected"}</span>
                  </span>
                  {authorized ? (
                    <span className="flex items-center gap-1.5 text-body text-approved">
                      <span className="size-1.5 rounded-full bg-approved-solid" />
                      Connected
                    </span>
                  ) : (
                    <Button icon={<Link2 />} onClick={() => setAuthorized(true)}>
                      Connect {src.name}
                    </Button>
                  )}
                </div>
                <Field label="Agent name" help="How this agent appears in Approvals and the record.">
                  {(f) => <Input id={f.id} aria-describedby={f.describedBy} value={name} onChange={(e) => setName(e.target.value)} />}
                </Field>
              </div>
            )}
            {step === 2 && (
              <>
                <Banner tone="neutral" className="mb-5">
                  Warg matched 4 of 4 actions from {src.name} to Warg action types. Check them before you continue.
                </Banner>
                <div className="overflow-hidden rounded-card border border-border">
                  <div className="grid h-11 grid-cols-[1fr_2rem_1fr] items-center gap-4 border-b border-border px-4 text-label text-ink-secondary">
                    <span>Action from {src.name}</span>
                    <span />
                    <span>Warg action type</span>
                  </div>
                  {vendorActions.map((a) => (
                    <div key={a.vendor} className="grid h-15 grid-cols-[1fr_2rem_1fr] items-center gap-4 border-b border-border bg-section px-4 last:border-b-0">
                      <span className="font-mono text-label text-ink">{a.vendor}</span>
                      <ArrowRight className="size-4 text-ink-secondary" aria-hidden />
                      <Select
                        aria-label={`Warg action type for ${a.vendor}`}
                        size="sm"
                        value={mapping[a.vendor]}
                        onValueChange={(v) => setMapping({ ...mapping, [a.vendor]: v })}
                        options={types.map((t) => ({ value: t.id, label: t.label }))}
                      />
                    </div>
                  ))}
                </div>
              </>
            )}
            {step === 3 && (
              <div className="flex max-w-120 flex-col gap-4">
                <p className="text-body text-ink-secondary">Actions inside these limits run without a person. Anything above goes to Approvals. Start low; Warg suggests raising limits once the record supports it.</p>
                {Object.values(mapping).map((t) => {
                  const def = types.find((x) => x.id === t);
                  if (!def) return null;
                  return (
                    <Field key={t} label={def.label} help={def.limitKind === "amount" ? "Per action. Enter 0 to send every one to a person." : "Per day."}>
                      {(f) => (
                        <Input
                          id={f.id}
                          aria-describedby={f.describedBy}
                          inputMode="decimal"
                          value={limits[t] ?? "0"}
                          onChange={(e) => setLimits({ ...limits, [t]: e.target.value.replace(/[^\d.]/g, "") })}
                          icon={def.limitKind === "amount" ? <span className="text-body">$</span> : undefined}
                        />
                      )}
                    </Field>
                  );
                })}
              </div>
            )}
            {step === 4 && (
              <dl className="divide-y divide-border rounded-card border border-border">
                {[
                  ["Source", src.name],
                  ["Name", name],
                  ["Actions", `${Object.keys(mapping).length} actions mapped`],
                  ...Object.values(mapping).map((t) => {
                    const def = types.find((x) => x.id === t);
                    const v = Number(limits[t] ?? 0);
                    return [`${def?.label} limit`, def?.limitKind === "amount" ? (v ? `${formatMoney(v)} per action` : "Every one goes to a person") : `${v} per day`];
                  }),
                ].map(([k, v]) => (
                  <div key={k} className="flex min-h-11 items-center gap-4 px-4 text-body">
                    <dt className="w-40 text-ink-secondary">{k}</dt>
                    <dd className="text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          <footer className="flex h-17 shrink-0 items-center justify-between border-t border-border px-6">
            {step === 0 ? (
              <D.Close asChild>
                <Button>Cancel</Button>
              </D.Close>
            ) : (
              <Button onClick={() => setStep(step - 1)}>
                Back
              </Button>
            )}
            {step < steps.length - 1 ? (
              <Button variant="primary" disabled={!canNext} onClick={() => setStep(step + 1)}>
                Next
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => {
                  const id = `agt_${name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_${step}${Object.keys(limits).length}`;
                  connectAgent({
                    id,
                    name: name.trim(),
                    vendorId: source === "custom" ? "in_house" : source,
                    modelVersion: "2026-10-18",
                    ownerId: "usr_priya",
                    status: "active",
                    connectedAt: NOW.toISOString(),
                    watching: true,
                    description: `Connected from ${src.name} on Oct 18.`,
                    limits: [...new Set(Object.values(mapping))].map((t) => {
                      const def = types.find((x) => x.id === t);
                      return { actionTypeId: t, kind: def?.limitKind === "count" ? ("count" as const) : ("amount" as const), value: Number(limits[t] ?? 0), currency: "USD", period: def?.limitKind === "count" ? ("day" as const) : ("action" as const) };
                    }),
                  });
                  toggleWatching(id);
                  completeSetup("agent");
                  onOpenChange(false);
                  reset();
                  toast("Agent connected.", { body: `${name} from ${src.name} now routes every action through Warg.`, action: { label: "Open agent", onClick: () => router.push(`/agents/${id}`) } });
                }}
              >
                Connect agent
              </Button>
            )}
          </footer>
        </section>
      </DialogContent>
    </Dialog>
  );
}
