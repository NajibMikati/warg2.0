"use client";

import { Check, Clock, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { WargMark } from "@/components/brand/warg-mark";
import { BrandLogo } from "@/components/brand/brand-logo";
import { Avatar, Button, Field, Input, Select, TextButton, TokenChip } from "@/components/ui";
import { cn } from "@/lib/cn";
import { demoActions, type Account } from "@/lib/store";
import { Showcase } from "./auth-layout";

const steps = ["Your profile", "Your first agent", "Your team"];
const roles = ["Finance or controller", "Support operations", "Sales leadership", "IT or security", "Compliance", "Founder or executive"];
const ranges = ["None yet", "1 to 2", "3 to 10", "More than 10"];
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
let lastAccount: Account = null;
/** The account saved at sign up. Cached by raw value so the snapshot is stable between renders. */
function readAccount() {
  try {
    const raw = localStorage.getItem("warg-demo-v1");
    if (raw !== lastRaw) {
      lastRaw = raw;
      lastAccount = (JSON.parse(raw ?? "{}") as { account?: Account }).account ?? null;
    }
    return lastAccount;
  } catch {
    return null;
  }
}

/** A small window of the workspace being built, redrawn as each field changes. Decorative; the form is the source of truth. */
function WorkspacePreview({ name, role, company, source, connected, invites }: { name: string; role: string; company: string; source: string | null; connected: boolean; invites: string[] }) {
  const shown = invites.slice(0, 3);
  return (
    <div aria-hidden className="flex w-full max-w-125 min-h-80 overflow-hidden rounded-dialog border border-border bg-panel">
      <div className="flex w-44 shrink-0 flex-col gap-1 border-r border-border bg-section p-3">
        <div className="mb-3 flex items-center gap-2 px-1">
          <span className="flex size-6 items-center justify-center rounded-control bg-primary text-primary-ink">
            <WargMark size={14} />
          </span>
          <span className="truncate text-small font-medium text-ink">{company || "Your company"}</span>
        </div>
        {["Approvals", "Decisions", "Customers", "Agents", "Policies", "Audits"].map((n, i) => (
          <span key={n} className={cn("rounded-control px-2 py-1 text-label", i === 0 ? "bg-selected text-ink" : "text-ink-secondary")}>
            {n}
          </span>
        ))}
        <div className="mt-auto flex items-center gap-2 border-t border-border px-1 pt-3">
          {name.trim() ? <Avatar name={name} size={24} /> : <Avatar name="" size={24} pending />}
          <span className="min-w-0">
            <span className="block truncate text-label font-medium text-ink">{name.trim() || "Your name"}</span>
            <span className="block truncate text-micro text-ink-secondary">{role || "Your role"}</span>
          </span>
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-4 p-4">
        <div>
          <p className="text-label text-ink-secondary">Agents</p>
          <div className="mt-2 flex items-center gap-2.5 rounded-card border border-border p-2.5">
            {source ? <BrandLogo name={source} size={24} /> : <span className="size-6 rounded-tiny border border-dashed border-border-control" />}
            <span className="min-w-0 flex-1 truncate text-small text-ink">{source ? `${source} agent` : "No agent yet"}</span>
            {source && connected && <span className="size-2 rounded-full bg-approved-solid" />}
            {source && !connected && <Clock className="size-3.5 text-ink-tertiary" />}
          </div>
        </div>
        <div>
          <p className="text-label text-ink-secondary">Approvers</p>
          <div className="mt-2 flex flex-col gap-1.5">
            {name.trim() && (
              <div className="flex items-center gap-2">
                <Avatar name={name} size={20} />
                <span className="truncate text-small text-ink">{name.trim()}</span>
                <span className="ml-auto text-micro text-ink-secondary">Owner</span>
              </div>
            )}
            {shown.map((e) => (
              <div key={e} className="flex items-center gap-2">
                <Avatar name={e} size={20} />
                <span className="truncate text-small text-ink">{e}</span>
                <span className="ml-auto text-micro text-ink-secondary">Invited</span>
              </div>
            ))}
            {invites.length > 3 && <span className="text-micro text-ink-secondary">and {invites.length - 3} more</span>}
            {!name.trim() && !invites.length && <span className="text-small text-ink-tertiary">Nobody yet</span>}
          </div>
        </div>
        <div className="mt-auto flex items-center gap-1.5 text-label text-approved">
          <ShieldCheck className="size-3.5" />
          {connected ? "Checking every action" : "Ready when your agent is"}
        </div>
      </div>
    </div>
  );
}

/** Three steps that build a real workspace, with a live preview beside them. Unify 13, made into a profile builder. */
export function Onboarding() {
  const router = useRouter();
  const account = useSyncExternalStore(() => () => {}, readAccount, () => null);
  const [step, setStep] = useState(0);
  const [f, setF] = useState<{ name?: string; company?: string; role: string; agents: string }>({ role: "", agents: "" });
  const [source, setSource] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [tokens, setTokens] = useState<string[]>([]);
  const [draft, setDraft] = useState("");

  const name = f.name ?? account?.name ?? "";
  const company = f.company ?? account?.company ?? "";
  const slug = company.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const ready0 = name.trim() && company.trim() && f.role && f.agents;
  const valid = tokens.filter((t) => EMAIL.test(t));

  const finish = () => {
    demoActions.setAccount({ name: name.trim(), email: account?.email ?? "", company: company.trim(), role: f.role, agentCount: f.agents });
    if (connected) demoActions.completeSetup("agent");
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

  const titles = [
    { title: "Create your profile", sub: "Approvers see your name and role on every decision you make." },
    { title: "Where do your agents run?", sub: "Connect one now. You can add every other vendor and your in-house agents later." },
    { title: "Who approves with you?", sub: "Invite the people who decide refunds, discounts, and access. They join as approvers." },
  ][step]!;

  return (
    <div className="flex min-h-dvh bg-panel text-ink">
      <div className="flex w-1/2 flex-col max-lg:w-full">
        <header className="flex h-18 items-center gap-2 px-10 max-sm:px-5">
          <WargMark size={22} className="text-ink" />
          <span className="text-title font-semibold tracking-tight">Warg</span>
          <TextButton tone="secondary" className="ml-auto" onClick={() => router.push("/sign-in")}>
            Log out
          </TextButton>
        </header>
        <main className="flex flex-1 flex-col items-center justify-center px-5 pb-10">
          <div className="w-100 max-w-full">
            <ol aria-label="Setup progress" className="mb-8 flex gap-2">
              {steps.map((s, i) => (
                <li key={s} aria-current={i === step ? "step" : undefined} className="flex flex-1 flex-col gap-2">
                  <span className={cn("h-1 rounded-full", i <= step ? "bg-ink" : "bg-border")} />
                  <span className={cn("flex items-center gap-1 text-label", i === step ? "font-medium text-ink" : "text-ink-secondary")}>
                    {i < step && <Check className="size-3" aria-hidden />}
                    {s}
                    {i < step && <span className="sr-only">, done</span>}
                  </span>
                </li>
              ))}
            </ol>
            <h1 className="font-serif text-auth font-medium">{titles.title}</h1>
            <p className="mt-3 text-body text-ink-secondary">{titles.sub}</p>

            {step === 0 && (
              <form
                className="mt-8 flex flex-col gap-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (ready0) setStep(1);
                }}
              >
                <div className="flex items-end gap-4">
                  {name.trim() ? <Avatar name={name} size={56} /> : <Avatar name="" size={56} pending />}
                  <Field label="Full name" className="flex-1">
                    {(x) => <Input id={x.id} size="lg" autoComplete="name" placeholder="Maya Chen" value={name} onChange={(e) => setF({ ...f, name: e.target.value })} />}
                  </Field>
                </div>
                <Field label="Your role">
                  {(x) => <Select id={x.id} placeholder="Choose your role" value={f.role || undefined} onValueChange={(v) => setF({ ...f, role: v })} options={roles.map((v) => ({ value: v, label: v }))} />}
                </Field>
                <Field label="Company" help={slug ? `Your workspace: warg.app/${slug}` : "This names your workspace."}>
                  {(x) => <Input id={x.id} size="lg" autoComplete="organization" placeholder="Northwind" value={company} aria-describedby={x.describedBy} onChange={(e) => setF({ ...f, company: e.target.value })} />}
                </Field>
                <fieldset>
                  <legend className="mb-2 text-small font-medium">How many AI agents do you run today?</legend>
                  <div role="radiogroup" aria-label="How many AI agents do you run today?" className="grid grid-cols-4 gap-2 max-sm:grid-cols-2">
                    {ranges.map((r) => (
                      <button
                        key={r}
                        type="button"
                        role="radio"
                        aria-checked={f.agents === r}
                        onClick={() => setF({ ...f, agents: r })}
                        className={cn("focus-ring pressable h-10 rounded-control border text-small", f.agents === r ? "border-ink bg-selected font-medium text-ink" : "border-border text-ink-secondary hover:border-border-strong hover:text-ink")}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <Button type="submit" variant="primary" size="lg" block className="mt-3" disabled={!ready0}>
                  Continue
                </Button>
              </form>
            )}

            {step === 1 && (
              <>
                <div role="radiogroup" aria-label="Agent source" className="mt-8 grid grid-cols-2 gap-2.5">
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
                      className={cn("focus-ring pressable flex items-center gap-3 rounded-card border p-3 text-left", source === s.id ? "border-ink bg-selected" : "border-border hover:border-border-strong")}
                    >
                      <BrandLogo name={s.id} size={32} />
                      <span className="min-w-0">
                        <span className="block text-body font-medium">{s.id}</span>
                        <span className="block text-small text-ink-secondary">{s.desc}</span>
                      </span>
                    </button>
                  ))}
                </div>
                {source && (
                  <div className="mt-4 flex items-center gap-3 rounded-card border border-border bg-section p-4">
                    <span className="flex-1 text-small text-ink">{connected ? `${source} is connected. Its actions now check with Warg first.` : `Warg will ask ${source} for read access to agent actions.`}</span>
                    {connected ? (
                      <span className="flex items-center gap-1 text-small font-medium text-approved">
                        <Check className="size-4" aria-hidden />
                        Connected
                      </span>
                    ) : (
                      <Button size="sm" variant="primary" onClick={() => setConnected(true)}>
                        Connect {source}
                      </Button>
                    )}
                  </div>
                )}
                <div className="mt-8 flex items-center gap-3">
                  <Button variant="ghost" size="lg" onClick={() => setStep(0)}>
                    Back
                  </Button>
                  <span className="flex-1" />
                  {!connected && (
                    <TextButton tone="secondary" onClick={() => setStep(2)}>
                      Skip for now
                    </TextButton>
                  )}
                  <Button variant="primary" size="lg" disabled={!connected} onClick={() => setStep(2)}>
                    Continue
                  </Button>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="mt-8">
                  <label htmlFor="invite-emails" className="mb-2 block text-small font-medium">
                    Work emails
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
                      placeholder={tokens.length ? "" : slug ? `maya@${slug}.com` : "maya@company.com"}
                      className="h-7 min-w-40 flex-1 bg-transparent px-1.5 text-body outline-none placeholder:text-ink-tertiary"
                    />
                  </div>
                  <p className="mt-2 text-label text-ink-secondary">Press Enter or comma after each address. You can change roles later in Settings.</p>
                </div>
                <div className="mt-8 flex items-center gap-3">
                  <Button variant="ghost" size="lg" onClick={() => setStep(1)}>
                    Back
                  </Button>
                  <span className="flex-1" />
                  {!valid.length && (
                    <TextButton tone="secondary" onClick={finish}>
                      Skip for now
                    </TextButton>
                  )}
                  <Button variant="primary" size="lg" disabled={!valid.length} onClick={finish}>
                    {valid.length ? `Invite ${valid.length} and finish` : "Finish"}
                  </Button>
                </div>
              </>
            )}
          </div>
        </main>
        <p className="px-10 pb-6 text-micro text-ink-secondary max-sm:px-5">By continuing you agree to the Warg terms and privacy policy on behalf of your organization.</p>
      </div>
      <Showcase
        title={company.trim() ? `${company.trim()} on Warg` : "Your workspace, taking shape."}
        footer={<p className="text-small text-ink-secondary">This preview updates as you go. Nothing reaches your agents until you connect one.</p>}
      >
        <WorkspacePreview name={name} role={f.role} company={company.trim()} source={source} connected={connected} invites={valid} />
      </Showcase>
    </div>
  );
}
