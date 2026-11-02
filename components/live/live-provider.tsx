"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Banner, Button, InlineState, toast } from "@/components/ui";
import { actionTypeById } from "@/lib/mock/registry";
import { setNow } from "@/lib/clock";
import { LIVE_COOKIE, setLiveData, type LiveData } from "@/lib/live";
import type { LocalDecision } from "@/lib/store";
import type { Action, Agent, User } from "@/lib/types";
import { parseChange } from "./parse-change";

/** How often the queue is read again while the page is on screen. */
const POLL_MS = 8000;

type QueueAction = { id: string; type: string; agent: string; amount: number | null; currency: string | null; customer: string | null; summary: string; reason: string; assigned_to: string | null; timeout_at: string | null; created_at: string; metadata: Record<string, unknown>; why: string[]; policy: string | null; policy_version: number | null; questions: { question: string; asked_by: string; asked_at: string; answer: string | null }[]; next: { id: string; name: string } | null };
type Person = { id: string; name: string; email: string; title: string; team: string };
type QueueAgent = { id: string; name: string; vendor: string; model: string | null; owner: string | null; status: "active" | "paused"; limits: Record<string, number> };
type Queue = { workspace: { name: string }; me: Person & { delegation: { to: string; until: string } | null }; people: Person[]; agents: QueueAgent[]; policies: LiveData["policies"]; actions: QueueAction[]; track: LiveData["track"]; livemode: boolean };

const words = (k: string) => k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, " ");
const dollars = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
const sentence = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);
const EVIDENCE = ["order", "photo", "conversation", "account", "document", "record"];

const toUser = (p: Person): User => ({ ...p, role: "approver" });
const toAgent = (a: QueueAgent): Agent =>
  ({ id: a.id, name: a.name, vendorId: a.vendor, modelVersion: a.model ?? "", ownerId: a.owner ?? "", status: a.status, connectedAt: "", watching: false, description: "", limits: Object.entries(a.limits).map(([actionTypeId, value]) => ({ actionTypeId, kind: "amount", value: value / 100, currency: "USD", period: "action" })) }) as unknown as Agent;

/** The server's action as the screen's: dollars for cents, and the case built from what the agent sent. */
function toAction(a: QueueAction, people: Person[], agents: QueueAgent[]): Action {
  const type = actionTypeById[a.type];
  const owner = people.find((p) => p.id === agents.find((x) => x.id === a.agent)?.owner);
  const { reasoning, evidence, ...rest } = a.metadata;
  const facts = Object.entries(rest).filter(([, v]) => ["string", "number", "boolean"].includes(typeof v));
  return {
    id: a.id,
    agentId: a.agent,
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

function toLive(q: Queue): LiveData {
  return {
    me: toUser(q.me),
    workspaceName: q.workspace.name,
    mode: q.livemode ? "live" : "test",
    people: q.people.map(toUser),
    agents: q.agents.map(toAgent),
    policies: q.policies,
    actions: q.actions.map((a) => toAction(a, q.people, q.agents)),
    track: q.track,
    next: Object.fromEntries(q.actions.map((a) => [a.id, a.next ?? undefined])),
    answers: Object.fromEntries(q.actions.flatMap((a) => { const last = a.questions.at(-1); return last?.answer ? [[a.id, last.answer]] : []; })),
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
  signOut: () => void;
};

const Ctx = createContext<LiveApi | null>(null);
export const useLive = () => useContext(Ctx);

/** Screens that read real data. The rest say so, rather than show the demo's records beside real ones. */
const WIRED = ["/approvals"];
export const wiredToLive = (path: string) => WIRED.some((p) => path === p || path.startsWith(`${p}/`));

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
  const [queue, setQueue] = useState<Queue | null>(null);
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
      setNow(new Date());
      setLiveData(toLive(q));
      setQueue(q);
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
  }, []);

  useEffect(() => {
    const first = window.setTimeout(load, 0);
    const t = window.setInterval(() => {
      if (!document.hidden) void load();
    }, POLL_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(t);
      setLiveData(null);
    };
  }, [load]);

  const data = useMemo(() => (queue ? toLive(queue) : null), [queue]);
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

  const signOut = useCallback(() => {
    void fetch("/auth/signout", { method: "POST" }).finally(() => {
      clearHint();
      window.location.assign("/sign-in");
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
      signOut,
    };
  }, [queue, data, offline, decisions, kept, decide, undoDecision, setDelegation, askAgent, signOut]);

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

export function NotConnected() {
  const name = usePathname().split("/")[1] ?? "";
  return (
    <InlineState
      className="h-full"
      title={`${words(name)} is not connected to your workspace yet.`}
      description="Approvals is using your real records. Other screens follow, and until then they stay empty rather than show sample data."
    />
  );
}
