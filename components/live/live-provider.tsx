"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Banner, Button, InlineState, toast } from "@/components/ui";
import { actionTypeById } from "@/lib/mock/registry";
import { setNow } from "@/lib/clock";
import { LIVE_COOKIE, setLiveData, type LiveData } from "@/lib/live";
import type { LocalDecision } from "@/lib/store";
import type { DecisionRow } from "@/lib/data";
import type { Action, Agent, DecisionStatus, PolicyNode, TimelineEvent, User } from "@/lib/types";
import { parseChange } from "./parse-change";

/** How often the queue is read again while the page is on screen. */
const POLL_MS = 8000;

type QueueAction = { id: string; status: string; type: string; agent: string; amount: number | null; currency: string | null; customer: string | null; summary: string; reason: string; assigned_to: string | null; timeout_at: string | null; created_at: string; metadata: Record<string, unknown>; why: string[]; policy: string | null; policy_version: number | null; questions: { question: string; asked_by: string; asked_at: string; answer: string | null }[]; next: { id: string; name: string } | null };
type Person = { id: string; name: string; email: string; title: string; team: string };
type QueueAgent = { id: string; name: string; vendor: string; model: string | null; owner: string | null; status: "active" | "paused"; watch_only: boolean; limits: Record<string, number>; connected_at: string };
type QueuePolicy = { id: string; name: string; type: "action" | "customer_check"; action_types: string[]; agent_ids: string[]; version: number; nodes: PolicyNode[]; sentence: string; versions: { version: number; published_by: string; published_at: string; sentence: string }[] };
type Queue = { workspace: { name: string }; me: Person & { delegation: { to: string; until: string } | null }; people: Person[]; agents: QueueAgent[]; policies: QueuePolicy[]; actions: QueueAction[]; track: LiveData["track"]; livemode: boolean };

const words = (k: string) => k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, " ");
const dollars = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
const sentence = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);
const EVIDENCE = ["order", "photo", "conversation", "account", "document", "record"];

const toUser = (p: Person): User => ({ ...p, role: "approver" });
const toAgent = (a: QueueAgent): Agent =>
  ({ id: a.id, name: a.name, vendorId: a.vendor, modelVersion: a.model ?? "", ownerId: a.owner ?? "", status: a.status, watchOnly: a.watch_only, connectedAt: a.connected_at, watching: false, description: "", limits: Object.entries(a.limits).map(([actionTypeId, value]) => ({ actionTypeId, kind: "amount", value: value / 100, currency: "USD", period: "action" })) }) as unknown as Agent;

/** The server's action as the screen's: dollars for cents, and the case built from what the agent sent. */
function toAction(a: QueueAction, people: Person[], agents: QueueAgent[]): Action {
  const type = actionTypeById[a.type];
  const owner = people.find((p) => p.id === agents.find((x) => x.id === a.agent)?.owner);
  const { reasoning, evidence, ...rest } = a.metadata;
  const facts = Object.entries(rest).filter(([, v]) => ["string", "number", "boolean"].includes(typeof v));
  return {
    id: a.id,
    agentId: a.agent,
    customerId: a.customer ?? undefined,
    type: a.type,
    summary: a.summary,
    amount: a.amount === null ? undefined : a.amount / 100,
    currency: a.currency?.toUpperCase(),
    subject: { kind: "customer", id: a.customer ?? "", name: a.customer ?? "This request" },
    fields: [...(a.amount !== null ? [{ key: "amount", label: "Amount", value: dollars(a.amount) }] : []), ...(a.customer ? [{ key: "customer", label: "Customer", value: a.customer }] : []), ...facts.map(([k, v]) => ({ key: k, label: words(k), value: String(v) }))],
    reasoning: typeof reasoning === "string" ? reasoning : "",
    evidence: Array.isArray(evidence) ? evidence.filter((e) => e && EVIDENCE.includes(e.kind) && e.label && e.system && e.ref) : [],
    reversibility: type?.reversibility ?? { reversible: false },
    requestedAt: a.created_at,
    timesOutAt: a.timeout_at ?? undefined,
    assignedTo: a.assigned_to ?? undefined,
    team: owner?.team ?? "",
    policyId: a.policy ?? "",
    policyVersion: a.policy_version ?? 0,
    // The record says which policy each fact came from. The case names the policy on its own, right after this.
    whyNeedsYou: a.why.length ? a.why.map((w) => sentence(a.policy ? w.replace(/^[^:]+: /, "") : w)).join(" ") : a.reason,
  } as Action;
}

type HistoryEvent = { id: string; type: string; at: string; payload: Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
type History = { rows: { action: QueueAction; decision: { id: string; outcome: string; decided_by: { kind: string; id: string | null }; reason: string; watch_only?: boolean; would_have?: { outcome: string } | null; instead?: { amount?: number; description?: string }; policy: string | null; policy_version: number | null; decided_at: string; hash: string } | null; events: HistoryEvent[] }[]; truncated: boolean };

const STATUS: Record<string, DecisionStatus> = { approve: "approved", safer: "approved", change: "approved_with_changes", reject: "rejected", block: "blocked" };

/** The record's events as the screen's timeline. Only what really happened, in the record's own order. */
function toTimeline(row: History["rows"][number], people: Person[]): TimelineEvent[] {
  const name = (id?: string) => people.find((p) => p.id === id)?.name ?? "someone";
  const out: TimelineEvent[] = [];
  for (const e of row.events) {
    const p = e.payload;
    const base = { id: e.id, at: e.at, type: "action" as const };
    if (e.type === "action.proposed") out.push({ ...base, actor: { kind: "agent", agentId: row.action.agent }, subtype: "proposed", text: "" });
    else if (e.type === "action.waiting") out.push({ ...base, actor: { kind: "system", name: "Warg" }, text: `Warg sent it to ${p.to?.name ?? "a person"}. ${sentence(p.reason ?? "")}` });
    else if (e.type === "action.escalated") out.push({ ...base, actor: { kind: "system", name: "Warg" }, text: `No one decided in time, so it went to ${p.to?.name ?? "the next person"}.` });
    else if (e.type === "question.asked") out.push({ ...base, actor: { kind: "user", userId: p.asked_by }, text: `${name(p.asked_by)} asked the agent: ${p.question}` });
    else if (e.type === "question.answered") out.push({ ...base, actor: { kind: "agent", agentId: row.action.agent }, text: `The agent answered: ${p.answer}` });
    else if (e.type === "decision.undone") out.push({ ...base, actor: { kind: "user", userId: p.undone_by }, text: `${name(p.undone_by)} undid a decision.` });
    else if (e.type === "decision.made") {
      const by = p.decided_by?.kind === "user" ? (p.decided_by.on_behalf_of ? `${p.decided_by.name}, for ${name(p.decided_by.on_behalf_of)},` : p.decided_by.name) : p.decided_by?.kind === "timeout" ? "Warg" : "Policy";
      const did = { approve: "approved it", safer: "approved a safer version", change: "approved it with changes", reject: "rejected it", block: "blocked it" }[p.outcome as string] ?? "decided it";
      const actor: TimelineEvent["actor"] = p.decided_by?.kind === "user" ? { kind: "user", userId: p.decided_by.id } : { kind: "system", name: "Warg" };
      out.push({ ...base, type: "decision", actor, text: `${by} ${did}. ${sentence(p.reason ?? "")}` });
    }
  }
  return out;
}

function toRecords(h: History, q: Queue): DecisionRow[] {
  return h.rows.map((row) => {
    const d = row.decision;
    const action = toAction({ ...row.action, questions: [], next: null }, q.people, q.agents);
    const change = d?.instead?.amount != null ? dollars(d.instead.amount) : d?.instead?.description;
    const decidedBy: DecisionRow["decidedBy"] = !d ? undefined : d.decided_by.kind === "user" ? { kind: "user", userId: d.decided_by.id ?? "" } : d.decided_by.kind === "policy" && d.policy ? { kind: "policy", policyId: d.policy, version: d.policy_version ?? 0 } : { kind: "system", name: d.decided_by.kind === "timeout" ? "Timed out" : "Warg" };
    return {
      id: d?.id ?? row.action.id,
      actionId: row.action.id,
      status: d ? (STATUS[d.outcome] ?? "approved") : (row.action.status as DecisionStatus),
      decidedBy,
      policyId: d?.policy ?? row.action.policy ?? "",
      policyVersion: d?.policy_version ?? row.action.policy_version ?? 0,
      reason: d ? (change ? `${d.reason} Changed to: ${change}` : d.reason) : undefined,
      decidedAt: d?.decided_at,
      customerId: row.action.customer ?? undefined,
      timeline: toTimeline(row, q.people),
      hash: d?.hash ?? "",
      wouldHave: d?.watch_only ? d.would_have?.outcome : undefined,
      action,
    } as DecisionRow;
  });
}

type SettingsEvent = { id: string; type: string; subject: string; occurred_at: string; payload: Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
type ServerSettings = { approval_timeout_minutes: number; authority: { person: string; action_type: string; max_amount: number | null }[]; activity: SettingsEvent[] };

const hours = (m: number) => `${m / 60} ${m === 60 ? "hour" : "hours"}`;
const authorityText = (types: string[], max: number | null) => (types.length ? `${types.map(words).join(", ")}, ${max === null ? "no limit" : `up to ${dollars(max)}`}` : "None");

/** An event on the record as a line in the activity log. A limit change is one line per limit, as it reads to a person. */
function toActivity(e: SettingsEvent, q: Queue): NonNullable<LiveData["settings"]>["activity"] {
  const p = e.payload;
  const name = (id: string) => q.people.find((x) => x.id === id)?.name ?? q.agents.find((x) => x.id === id)?.name ?? q.policies.find((x) => x.id === id)?.name ?? id;
  const base = { at: e.occurred_at, from: p.changed_by || p.published_by ? "Web app" : "API key", by: p.changed_by ?? p.published_by ?? "API key" };
  if (e.type === "policy.published") return [{ ...base, id: e.id, kind: "Policy published", target: name(e.subject), before: p.version > 1 ? `Version ${p.version - 1}` : "None", after: `Version ${p.version}` }];
  if (e.type === "authority.changed") {
    const b: { action_type: string; max_amount: number | null }[] = p.before ?? [];
    return [{ ...base, id: e.id, kind: "Authority changed", target: name(e.subject), before: authorityText(b.map((x) => x.action_type), b[0]?.max_amount ?? null), after: authorityText(p.after.types, p.after.max_amount) }];
  }
  if (e.type === "workspace.updated") return [{ ...base, id: e.id, kind: "Approval timeout changed", target: q.workspace.name, before: hours(p.before.approval_timeout_minutes), after: hours(p.after.approval_timeout_minutes) }];
  if (e.type === "delegation.set") return [{ ...base, by: e.subject, from: "Web app", id: e.id, kind: "Delegation set", target: name(e.subject), after: name(p.to) }];
  if (e.type === "delegation.ended") return [{ ...base, by: e.subject, from: "Web app", id: e.id, kind: "Delegation ended", target: name(e.subject) }];
  if (e.type === "key.rotated" || e.type === "key.revoked") return [{ ...base, id: e.id, kind: e.type === "key.rotated" ? "API key rotated" : "API key revoked", target: e.subject }];
  if (e.type !== "agent.updated") return [];
  const out: NonNullable<LiveData["settings"]>["activity"] = [];
  for (const k of new Set([...Object.keys(p.before.limits), ...Object.keys(p.after.limits)])) {
    if (p.before.limits[k] !== p.after.limits[k]) out.push({ ...base, id: `${e.id}-${k}`, kind: "Limit changed", target: `${name(e.subject)}, ${words(k).toLowerCase()}`, before: p.before.limits[k] === undefined ? "None" : dollars(p.before.limits[k]), after: dollars(p.after.limits[k]) });
  }
  if (p.before.status !== p.after.status) out.push({ ...base, id: `${e.id}-status`, kind: p.after.status === "paused" ? "Agent paused" : "Agent resumed", target: name(e.subject) });
  if (p.before.watch_only !== p.after.watch_only) out.push({ ...base, id: `${e.id}-watch`, kind: "Watch only changed", target: name(e.subject), before: p.before.watch_only ? "On" : "Off", after: p.after.watch_only ? "On" : "Off" });
  return out;
}

function toSettings(s: ServerSettings, q: Queue): NonNullable<LiveData["settings"]> {
  const authority: NonNullable<LiveData["settings"]>["authority"] = {};
  for (const a of s.authority) {
    const mine = (authority[a.person] ??= { max: a.max_amount === null ? null : a.max_amount / 100, types: [] });
    mine.types.push(a.action_type);
  }
  return { timeoutMinutes: s.approval_timeout_minutes, authority, activity: s.activity.flatMap((e) => toActivity(e, q)) };
}

function toLive(q: Queue, records: DecisionRow[] = [], settings?: ServerSettings | null): LiveData {
  return {
    me: toUser(q.me),
    workspaceName: q.workspace.name,
    mode: q.livemode ? "live" : "test",
    people: q.people.map(toUser),
    agents: q.agents.map(toAgent),
    policies: q.policies.map((p) => ({
      id: p.id,
      name: p.name,
      type: p.type,
      actionTypeIds: p.action_types,
      // No agents named means every agent.
      appliesTo: p.agent_ids.length ? p.agent_ids : q.agents.map((a) => a.id),
      nodes: p.nodes,
      sentence: p.sentence,
      publishedVersion: p.version,
      version: p.version,
      hasDraft: false,
      waitingAffected: 0,
      versions: p.versions.map((v) => ({ version: v.version, publishedBy: v.published_by, publishedAt: v.published_at, summary: v.sentence, sentence: v.sentence })),
    })),
    actions: q.actions.map((a) => toAction(a, q.people, q.agents)),
    track: q.track,
    next: Object.fromEntries(q.actions.map((a) => [a.id, a.next ?? undefined])),
    answers: Object.fromEntries(q.actions.flatMap((a) => { const last = a.questions.at(-1); return last?.answer ? [[a.id, last.answer]] : []; })),
    records,
    settings: settings ? toSettings(settings, q) : undefined,
  };
}

/** A failed call's own sentence from the server, which is written to be shown. */
async function send(path: string, method: string, body?: unknown) {
  const res = await fetch(path, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const data = (await res.json().catch(() => null)) as { id?: string; error?: { message?: string } } | null;
  if (!res.ok) throw new Error(data?.error?.message ?? "Warg could not be reached.");
  return data;
}

export type LiveApi = {
  mode: "live" | "test";
  records: DecisionRow[];
  recordsCut: boolean;
  offline: boolean;
  actions: Action[];
  decisions: Record<string, LocalDecision>;
  decide: (d: LocalDecision) => void;
  undoDecision: (actionId: string) => void;
  delegation: { userId: string; until: string } | null;
  setDelegation: (v: { userId: string; until: string } | null) => void;
  asks: Record<string, { question: string; by: string; at: string; askedMs: number }>;
  askAgent: (actionId: string, q: { question: string; by: string; at: string }) => void;
  answered: (actionId: string) => boolean;
  updateAgent: (id: string, patch: { limits?: Record<string, number>; status?: "active" | "paused"; watch_only?: boolean }) => void;
  /** What the Settings screens read, once it has loaded. */
  settingsLoaded: boolean;
  setAuthority: (person: string, v: { types: string[]; max: number | null }) => void;
  setApprovalTimeout: (minutes: number) => void;
  /** Publishes a policy's next version, or a new policy when it has no id yet. Answers the policy's id and version. */
  publishPolicy: (p: { id?: string; name: string; nodes: PolicyNode[]; sentence: string; agentIds: string[]; actionTypes: string[] }) => Promise<{ id: string; version: number }>;
  /** Connects an agent on the server. Limits are in cents. Answers its id. */
  connectAgent: (a: { name: string; vendor: string; limits: Record<string, number>; watchOnly: boolean }) => Promise<{ id: string }>;
  /** One agent's activity, read fresh: how the app notices its first action arriving. */
  agentActivity: (id: string) => Promise<AgentActivity>;
  signOut: () => void;
};

/** What GET /v1/agents/:id says an agent has done. */
export type AgentActivity = {
  first_action_at: string | null;
  last_action_at: string | null;
  actions_30d: number;
  first_action: { id: string; type: string; amount: number | null; summary: string; status: string; reason: string; created_at: string } | null;
};

const Ctx = createContext<LiveApi | null>(null);
export const useLive = () => useContext(Ctx);

/** Screens that read real data. The rest say so, rather than show the demo's records beside real ones. */
const WIRED = ["/tasks", "/cases", "/past-cases", "/reports", "/approvals", "/decisions", "/agents", "/policies", "/settings", "/customers", "/shadow"];
// Audits itself is wired: its money checks. A month's report and sign-off are not yet, so its pages below stay out.
export const wiredToLive = (path: string) => path === "/audits" || WIRED.some((p) => path === p || path.startsWith(`${p}/`));

const subscribeNever = () => () => {};
const wantsLive = () => document.documentElement.dataset.live !== undefined;

function clearHint() {
  document.cookie = `${LIVE_COOKIE}=; Path=/; Max-Age=0`;
  delete document.documentElement.dataset.live;
}

export function LiveProvider({ children }: { children: React.ReactNode }) {
  const live = useSyncExternalStore(subscribeNever, wantsLive, () => false);
  return live ? <Live>{children}</Live> : <>{children}</>;
}

function Live({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const showsRecord = path === "/audits" || ["/decisions", "/agents", "/policies", "/customers", "/shadow"].some((p) => path === p || path.startsWith(`${p}/`));
  const showsSettings = path === "/settings" || path.startsWith("/settings/");
  const [queue, setQueue] = useState<Queue | null>(null);
  const [settings, setSettings] = useState<ServerSettings | null>(null);
  const [history, setHistory] = useState<History | null>(null);
  const [failed, setFailed] = useState(false);
  const [offline, setOffline] = useState(false);
  const [decisions, setDecisions] = useState<Record<string, LocalDecision>>({});
  /** Decided actions stay in the list until the person moves on, though the server has stopped returning them. */
  const [kept, setKept] = useState<Record<string, Action>>({});
  /** Each decision's id, once the server gives one, so Undo can wait for it. */
  const [ids] = useState(() => new Map<string, Promise<string>>());

  const load = useCallback(async () => {
    try {
      const res = await fetch("/v1/queue", { cache: "no-store" });
      if (res.status === 401) {
        clearHint();
        window.location.assign("/sign-in");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const q = (await res.json()) as Queue;
      // The record is the larger read, so only a screen showing it pays for it.
      const h = showsRecord ? ((await (await fetch("/v1/history", { cache: "no-store" })).json()) as History) : null;
      setNow(new Date());
      const st = showsSettings ? ((await (await fetch("/v1/settings", { cache: "no-store" })).json()) as ServerSettings) : null;
      setLiveData(toLive(q, h ? toRecords(h, q) : [], st));
      setSettings(st);
      setQueue(q);
      setHistory(h);
      setOffline(false);
      setFailed(false);
      document.documentElement.dataset.live = "on";
    } catch {
      setOffline(true);
      setQueue((had) => {
        if (!had) setFailed(true);
        return had;
      });
    }
  }, [showsRecord, showsSettings]);

  useEffect(() => {
    const first = window.setTimeout(load, 0);
    const t = window.setInterval(() => {
      if (!document.hidden) void load();
    }, POLL_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(t);
    };
  }, [load]);
  // Only on leaving altogether: between screens the real records must stay in place, or the demo's could show through.
  useEffect(() => () => setLiveData(null), []);

  const records = useMemo(() => (queue && history ? toRecords(history, queue) : []), [queue, history]);
  const data = useMemo(() => (queue ? toLive(queue, records, settings) : null), [queue, records, settings]);
  const decide = useCallback(
    (d: LocalDecision) => {
      const action = (data?.actions ?? []).find((a) => a.id === d.actionId);
      if (action) setKept((k) => ({ ...k, [d.actionId]: action }));
      setDecisions((p) => ({ ...p, [d.actionId]: d }));
      const body = d.status === "rejected" ? { outcome: "reject", reason: d.reason } : d.status === "approved" ? { outcome: "approve", reason: d.reason } : { outcome: "change", reason: d.reason, ...parseChange(d.change ?? "") };
      const sent = send(`/v1/actions/${d.actionId}/decide`, "POST", body).then((r) => r!.id!);
      ids.set(d.actionId, sent);
      sent.then(load).catch((e: Error) => {
        // The server said no, so the decision did not happen. It goes back in the queue, with the reason why.
        setDecisions((p) => {
          const n = { ...p };
          delete n[d.actionId];
          return n;
        });
        setKept(({ [d.actionId]: _gone, ...k }) => k);
        ids.delete(d.actionId);
        toast("Not recorded.", { tone: "neutral", body: e.message });
        void load();
      });
    },
    [data?.actions, ids, load],
  );

  const undoDecision = useCallback(
    (actionId: string) => {
      const sent = ids.get(actionId);
      if (!sent) return;
      sent
        .then((id) => send(`/v1/decisions/${id}/undo`, "POST"))
        .then(() => {
          setDecisions((p) => {
            const n = { ...p };
            delete n[actionId];
            return n;
          });
          setKept(({ [actionId]: _gone, ...k }) => k);
          ids.delete(actionId);
          return load();
        })
        .catch((e: Error) => toast("Not undone.", { tone: "neutral", body: e.message }));
    },
    [ids, load],
  );

  const setDelegation = useCallback(
    (v: { userId: string; until: string } | null) => {
      (v ? send("/v1/me/delegation", "PUT", { to: v.userId, until: v.until }) : send("/v1/me/delegation", "DELETE")).then(load).catch((e: Error) => toast("Not changed.", { tone: "neutral", body: e.message }));
    },
    [load],
  );

  const askAgent = useCallback(
    (actionId: string, q: { question: string }) => {
      send(`/v1/actions/${actionId}/questions`, "POST", { question: q.question }).then(load).catch((e: Error) => toast("Not sent.", { tone: "neutral", body: e.message }));
    },
    [load],
  );

  const updateAgent = useCallback<LiveApi["updateAgent"]>(
    (id, patch) => {
      send(`/v1/agents/${id}`, "PATCH", patch).then(load).catch((e: Error) => toast("Not changed.", { tone: "neutral", body: e.message }));
    },
    [load],
  );

  const setAuthority = useCallback<LiveApi["setAuthority"]>(
    (person, v) => {
      send(`/v1/settings/authority/${person}`, "PUT", { types: v.types, max_amount: v.max === null ? null : Math.round(v.max * 100) }).then(load).catch((e: Error) => {
        toast("Not changed.", { tone: "neutral", body: e.message });
        void load();
      });
    },
    [load],
  );

  const setApprovalTimeout = useCallback<LiveApi["setApprovalTimeout"]>(
    (minutes) => {
      send("/v1/settings", "PATCH", { approval_timeout_minutes: minutes }).then(load).catch((e: Error) => toast("Not changed.", { tone: "neutral", body: e.message }));
    },
    [load],
  );

  const publishPolicy = useCallback<LiveApi["publishPolicy"]>(
    async (p) => {
      const body = { name: p.name, nodes: p.nodes, sentence: p.sentence, agent_ids: p.agentIds };
      const res = p.id ? await send(`/v1/policies/${p.id}/versions`, "POST", body) : await send("/v1/policies", "POST", { ...body, action_types: p.actionTypes });
      await load();
      return res as unknown as { id: string; version: number };
    },
    [load],
  );

  const connectAgent = useCallback<LiveApi["connectAgent"]>(
    async (a) => {
      const res = await send("/v1/agents", "POST", { name: a.name, vendor: a.vendor, limits: a.limits, watch_only: a.watchOnly });
      await load();
      return res as unknown as { id: string };
    },
    [load],
  );

  const agentActivity = useCallback<LiveApi["agentActivity"]>(async (id) => {
    const res = await fetch(`/v1/agents/${encodeURIComponent(id)}`, { cache: "no-store" });
    if (!res.ok) throw new Error("Warg could not be reached.");
    return ((await res.json()) as { activity: AgentActivity }).activity;
  }, []);

  const signOut = useCallback(() => {
    void fetch("/auth/signout", { method: "POST" })
      .then((r) => (r.status === 200 ? (r.json() as Promise<{ logout_url?: string }>) : null))
      .catch(() => null)
      .then((out) => {
        clearHint();
        // A WorkOS session ends there too, or the next sign-in would pass straight through.
        window.location.assign(out?.logout_url ?? "/sign-in");
      });
  }, []);

  const api = useMemo<LiveApi | null>(() => {
    if (!queue || !data) return null;
    const waitingIds = new Set(data.actions.map((a) => a.id));
    const actions = [...data.actions, ...Object.values(kept).filter((a) => !waitingIds.has(a.id))].sort((a, b) => (a.timesOutAt ?? "").localeCompare(b.timesOutAt ?? ""));
    const asks = Object.fromEntries(
      queue.actions.flatMap((a) => {
        const last = a.questions.at(-1);
        return last ? [[a.id, { question: last.question, by: last.asked_by, at: last.asked_at, askedMs: 0 }]] : [];
      }),
    );
    return {
      mode: data.mode,
      records,
      recordsCut: !!history?.truncated,
      offline,
      actions,
      decisions,
      decide,
      undoDecision,
      delegation: queue.me.delegation ? { userId: queue.me.delegation.to, until: queue.me.delegation.until } : null,
      setDelegation,
      asks,
      askAgent,
      answered: (id) => !!data.answers[id],
      updateAgent,
      publishPolicy,
      connectAgent,
      agentActivity,
      settingsLoaded: !!settings,
      setAuthority,
      setApprovalTimeout,
      signOut,
    };
  }, [queue, data, records, history, offline, decisions, kept, decide, undoDecision, setDelegation, askAgent, updateAgent, publishPolicy, connectAgent, agentActivity, settings, setAuthority, setApprovalTimeout, signOut]);

  if (failed && !queue) {
    return (
      <div className="flex h-dvh items-center justify-center bg-app">
        <InlineState title="Warg could not be reached." description="Nothing has changed. Check your connection and try again." action={<Button onClick={() => void load()}>Try again</Button>} />
      </div>
    );
  }
  if (!api) return <div role="status" aria-label="Loading your workspace" className="h-dvh bg-app" />;
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

/** Test data must never be mistaken for real, so its banner stays on every screen. */
export function TestDataBanner() {
  const live = useLive();
  if (live?.mode !== "test") return null;
  return <Banner tone="waiting" bleed>Test data. Decisions here affect only test actions.</Banner>;
}

/** A setting with nothing behind it yet. It says so, rather than show the demo's made-up connections. */
export function SettingNotConnected({ name }: { name: string }) {
  return <InlineState title={`${name} is not connected to your workspace yet.`} description="It will show your real settings once it is. Until then it stays empty rather than show sample data." />;
}

export function NotConnected() {
  const name = usePathname().split("/")[1] ?? "";
  return (
    <InlineState
      className="h-full"
      title={`${words(name)} is not connected to your workspace yet.`}
      description="The other screens use your real records. This one follows, and until then it stays empty rather than show sample data."
    />
  );
}
