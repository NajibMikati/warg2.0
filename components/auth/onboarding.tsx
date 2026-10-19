"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { WargMark } from "@/components/brand/warg-mark";
import { BrandLogo } from "@/components/brand/brand-logo";
import { Button, Field, Input, Select, TextButton, TokenChip } from "@/components/ui";
import { cn } from "@/lib/cn";
import { demoActions } from "@/lib/store";

const steps = ["Your workspace", "Your first agent", "Your team"];
const sources = [
  { id: "Decagon", desc: "Chat and email support" },
  { id: "Sierra", desc: "Voice and chat support" },
  { id: "Intercom", desc: "Fin agents" },
  { id: "Ada", desc: "Help center agents" },
  { id: "Zendesk", desc: "Zendesk AI agents" },
  { id: "Salesforce", desc: "Agentforce agents" },
];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let lastRaw: string | null = null;
let lastAccount: { name: string; company: string } | null = null;
/** The account saved at sign up. Cached by raw value so the snapshot is stable between renders. */
function readAccount() {
  try {
    const raw = localStorage.getItem("warg-demo-v1");
    if (raw !== lastRaw) {
      lastRaw = raw;
      lastAccount = (JSON.parse(raw ?? "{}") as { account?: { name: string; company: string } }).account ?? null;
    }
    return lastAccount;
  } catch {
    return null;
  }
}

/** Unify 13, made into three real steps: one card, a step indicator, Log out top right. */
export function Onboarding() {
  const router = useRouter();
  const account = useSyncExternalStore(() => () => {}, readAccount, () => null);
  const [step, setStep] = useState(0);
  const [f, setF] = useState<{ first?: string; last?: string; company?: string; role: string; site: string; agents: string }>({ role: "", site: "", agents: "" });
  const [source, setSource] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [tokens, setTokens] = useState<string[]>([]);
  const [draft, setDraft] = useState("");

  const first = f.first ?? account?.name.split(" ")[0] ?? "Priya";
  const last = f.last ?? account?.name.split(" ").slice(1).join(" ") ?? "Raman";
  const company = f.company ?? account?.company ?? "Fieldstone";
  const ready0 = first.trim() && last.trim() && company.trim() && f.role && f.agents;

  const finish = () => {
    demoActions.setAccount({ name: `${first} ${last}`.trim(), email: "", company, role: f.role, agentCount: f.agents });
    if (connected) demoActions.completeSetup("agent");
    const valid = tokens.filter((t) => EMAIL.test(t));
    if (valid.length) {
      demoActions.addInvites(valid.map((email) => ({ email, role: "approver" })));
      demoActions.completeSetup("team");
    }
    demoActions.setSetupOpen(true);
    demoActions.setTourSeen(false);
    router.push("/approvals?tour=1");
  };

  const commit = (raw: string) => {
    const parts = raw.split(/[\s,;]+/).filter(Boolean);
    if (parts.length) setTokens((t) => [...t, ...parts.filter((p) => !t.includes(p))]);
    setDraft("");
  };

  return (
    <div className="flex min-h-dvh flex-col items-center bg-panel px-4 text-ink">
      <div className="flex w-full items-center p-8">
        <WargMark className="text-ink" title="Warg" />
      </div>
      <main className="w-120 max-w-full rounded-dialog border border-border bg-panel px-10 pb-10 pt-8 max-sm:px-5">
        <div className="relative mb-8 flex h-6 items-center justify-center">
          <ol className="flex items-center gap-1.5" aria-label={`Step ${step + 1} of 3, ${steps[step]}`}>
            {[0, 1, 2].map((i) => (
              <li key={i} aria-current={i === step ? "step" : undefined} className={cn("h-1 rounded-full", i === step ? "w-3.5 bg-ink" : i < step ? "w-1 bg-ink" : "w-1 bg-border-strong")} />
            ))}
          </ol>
          <TextButton tone="secondary" className="absolute right-0 no-underline hover:underline" onClick={() => router.push("/sign-in")}>
            Log out
          </TextButton>
        </div>

        {step === 0 && (
          <>
            <h1 className="font-serif text-greeting font-medium">Let&apos;s set up your workspace.</h1>
            <p className="mt-2 text-body text-ink-secondary">A few details so Warg can match your team, your agents, and the systems your money moves through.</p>
            <form
              className="mt-8 flex flex-col gap-6"
              onSubmit={(e) => {
                e.preventDefault();
                if (ready0) setStep(1);
              }}
            >
              <fieldset>
                <legend className="mb-2 text-small font-medium">Your name</legend>
                <div className="grid grid-cols-2 gap-3">
                  <Input aria-label="First name" value={first} onChange={(e) => setF({ ...f, first: e.target.value })} />
                  <Input aria-label="Last name" value={last} onChange={(e) => setF({ ...f, last: e.target.value })} />
                </div>
              </fieldset>
              <Field label="Company">{(x) => <Input id={x.id} value={company} onChange={(e) => setF({ ...f, company: e.target.value })} />}</Field>
              <Field label="Your role">
                {(x) => (
                  <Select
                    id={x.id}
                    placeholder="Choose your role"
                    value={f.role || undefined}
                    onValueChange={(v) => setF({ ...f, role: v })}
                    options={["Finance or controller", "Support operations", "Sales leadership", "IT or security", "Compliance", "Founder or executive"].map((v) => ({ value: v, label: v }))}
                  />
                )}
              </Field>
              <Field label="How many AI agents do you run today?">
                {(x) => (
                  <Select
                    id={x.id}
                    placeholder="Choose a range"
                    value={f.agents || undefined}
                    onValueChange={(v) => setF({ ...f, agents: v })}
                    options={["None yet", "1 to 2", "3 to 10", "More than 10"].map((v) => ({ value: v, label: v }))}
                  />
                )}
              </Field>
              <Button type="submit" variant="primary" size="footer" block disabled={!ready0}>
                Continue
              </Button>
            </form>
          </>
        )}

        {step === 1 && (
          <>
            <h1 className="font-serif text-greeting font-medium">Where do your agents run?</h1>
            <p className="mt-2 text-body text-ink-secondary">Pick one to connect now. You can add every other vendor and your in-house agents later.</p>
            <div role="radiogroup" aria-label="Agent source" className="mt-8 grid grid-cols-2 gap-3">
              {sources.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={source === s.id}
                  onClick={() => {
                    setSource(s.id);
                    setConnected(false);
                  }}
                  className={cn("focus-ring flex flex-col items-start gap-3 rounded-card border p-4 text-left", source === s.id ? "border-ink" : "border-border hover:border-border-strong")}
                >
                  <BrandLogo name={s.id} size={32} />
                  <span>
                    <span className="block text-body font-medium">{s.id}</span>
                    <span className="block text-small text-ink-secondary">{s.desc}</span>
                  </span>
                </button>
              ))}
            </div>
            {source && (
              <div className="mt-4 flex items-center gap-3 rounded-card border border-border p-4">
                <BrandLogo name={source} size={24} />
                <span className="flex-1 text-body">{connected ? `Connected to ${source}` : `Connect ${source} to route its actions through Warg.`}</span>
                {connected ? (
                  <Check className="size-4 text-approved" aria-label="Connected" />
                ) : (
                  <Button size="sm" onClick={() => setConnected(true)}>
                    Connect
                  </Button>
                )}
              </div>
            )}
            <div className="mt-8 flex flex-col gap-3">
              <Button variant="primary" size="footer" block disabled={!connected} onClick={() => setStep(2)}>
                Continue
              </Button>
              <Button variant="ghost" size="footer" block onClick={() => setStep(2)}>
                Skip for now
              </Button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="font-serif text-greeting font-medium">Who approves with you?</h1>
            <p className="mt-2 text-body text-ink-secondary">Invite the people who decide refunds, discounts, and access. They join as approvers; you can change roles later.</p>
            <div className="mt-8">
              <label htmlFor="invite-emails" className="mb-2 block text-small font-medium">
                Emails
              </label>
              <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-control border border-border-strong bg-panel p-1.5 focus-within:border-accent">
                {tokens.map((t) => (
                  <TokenChip key={t} invalid={!EMAIL.test(t)} onRemove={() => setTokens(tokens.filter((x) => x !== t))}>
                    {t}
                  </TokenChip>
                ))}
                <input
                  id="invite-emails"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      commit(draft);
                    } else if (e.key === "Backspace" && !draft && tokens.length) setTokens(tokens.slice(0, -1));
                  }}
                  onBlur={() => draft && commit(draft)}
                  placeholder={tokens.length ? "" : "maya@company.com"}
                  className="h-7 min-w-40 flex-1 bg-transparent px-1.5 text-body outline-none placeholder:text-ink-tertiary"
                />
              </div>
              <p className="mt-2 text-label text-ink-secondary">Press Enter or comma after each address.</p>
            </div>
            <div className="mt-8 flex flex-col gap-3">
              <Button variant="primary" size="footer" block disabled={!tokens.some((t) => EMAIL.test(t))} onClick={finish}>
                Send invites and finish
              </Button>
              <Button variant="ghost" size="footer" block onClick={finish}>
                Skip for now
              </Button>
            </div>
          </>
        )}
      </main>
      <div className="mt-6 flex items-center gap-4 pb-10">
        {step > 0 && (
          <TextButton tone="secondary" onClick={() => setStep(step - 1)}>
            Back
          </TextButton>
        )}
        <p className="max-w-120 text-center text-micro text-ink-secondary">By continuing you agree to the Warg terms and privacy policy on behalf of your organization.</p>
      </div>
    </div>
  );
}
