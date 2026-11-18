import { NOW } from "../clock";
import { answer as ladderAnswer, type Ladder } from "@/server/core/ladder";
import type { Case, GradeField, Step } from "@/server/core/grade";

/**
 * The demo's tasks and their cases, for Fieldstone, the demo company. Only the cases are made up here: every grade, rate
 * and verdict the screens show is computed from them by Warg's real engine (server/core/grade.ts), the same code that
 * grades a real workspace. Nothing in this file states a rate.
 *
 * September's cases were closed before Warg was connected, and were imported as past cases. October's arrived live, with
 * the AI working beside the team in shadow. A few are still open, waiting for their outcome.
 */

export type DemoTask = {
  id: string;
  name: string;
  /** What one case is, in a few words. */
  noun: string;
  pack: "refunds" | "access" | "invoices" | "claims";
  bar: number;
  fields: GradeField[];
  /** Where cases and outcomes come from, as the integrations page lists them. */
  reads: { cases: string; outcomes: string };
  /** The AI under test: one of the demo's agents, by name and id. */
  agent: string;
  agentId: string;
};

export type DemoCase = Case & {
  taskId: string;
  ref: string;
  title: string;
  source: "past" | "live";
  openedAt: string;
  closedAt?: string;
};

export const demoTasks: DemoTask[] = [
  {
    id: "tsk_refunds",
    name: "Refund requests",
    noun: "refund request",
    pack: "refunds",
    bar: 0.98,
    fields: [{ name: "decision", kind: "exact" }, { name: "amount", kind: "amount", tolerance: 0 }],
    reads: { cases: "Zendesk", outcomes: "Stripe" },
    agent: "Support agent",
    agentId: "agt_support",
  },
  {
    id: "tsk_access",
    name: "IT access requests",
    noun: "access request",
    pack: "access",
    bar: 0.99,
    fields: [{ name: "decision", kind: "exact" }, { name: "role", kind: "exact" }, { name: "days", kind: "exact" }],
    reads: { cases: "ServiceNow", outcomes: "Okta" },
    agent: "IT agent",
    agentId: "agt_it",
  },
  {
    id: "tsk_invoices",
    name: "Invoice matching",
    noun: "invoice",
    pack: "invoices",
    bar: 0.99,
    fields: [{ name: "decision", kind: "exact" }, { name: "po", kind: "exact" }, { name: "amount", kind: "amount", tolerance: 100 }],
    reads: { cases: "Coupa", outcomes: "NetSuite" },
    agent: "Procurement agent",
    agentId: "agt_procurement",
  },
  {
    id: "tsk_claims",
    name: "Damage claims",
    noun: "claim",
    pack: "claims",
    bar: 0.97,
    fields: [{ name: "covered", kind: "exact" }, { name: "reserve", kind: "amount", tolerance: 5000 }, { name: "route", kind: "exact" }],
    reads: { cases: "Zendesk", outcomes: "Shopify" },
    agent: "Phone agent",
    agentId: "agt_phone",
  },
];

/** Seeded, so the demo is the same on every load, server and client. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const DAY = 86_400_000;
const SEPT = Date.parse("2026-09-01T13:00:00Z");
const OCT = Date.parse("2026-10-01T13:00:00Z");

type Plan = {
  task: DemoTask;
  seed: number;
  past: number;
  live: number;
  open: number;
  /** AI mistakes, by the step where they happen, across past and live cases. */
  aiWrong: Record<string, number>;
  /** Cases the team got wrong, found when the outcome came in. The AI got all but the last few of these right. */
  teamWrong: number;
  bothWrong: number;
};

const plans: Plan[] = [
  { task: demoTasks[0]!, seed: 11, past: 1240, live: 318, open: 14, aiWrong: { issue_refund: 6, check_return: 2 }, teamWrong: 9, bothWrong: 1 },
  { task: demoTasks[1]!, seed: 23, past: 860, live: 241, open: 9, aiWrong: { grant_access: 3, check_manager: 1 }, teamWrong: 5, bothWrong: 0 },
  { task: demoTasks[2]!, seed: 37, past: 402, live: 96, open: 11, aiWrong: { match_po: 2, approve_payment: 1 }, teamWrong: 4, bothWrong: 0 },
  { task: demoTasks[3]!, seed: 41, past: 214, live: 63, open: 7, aiWrong: { set_reserve: 9, check_coverage: 4, route_claim: 2 }, teamWrong: 6, bothWrong: 1 },
];

const pick = <T,>(r: () => number, xs: readonly T[]) => xs[Math.floor(r() * xs.length)]!;
const cents = (r: () => number, lo: number, hi: number, step = 100) => Math.round((lo + r() * (hi - lo)) / step) * step;
const usd = (c: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(c / 100);

type Answer = Record<string, string | number | boolean>;
const ans = (a: Answer) => a;
type Made = { ref: string; title: string; right: Answer; track: (a: Answer) => Step[]; wrong: (step: string, a: Answer) => Answer; teamMistake: (a: Answer) => Answer; changed: string };

/** One case of each pack: its reference, its right answer, the steps that reach an answer, and how each side gets it wrong. */
function make(pack: DemoTask["pack"], r: () => number, n: number): Made {
  if (pack === "refunds") {
    const reason = pick(r, ["damaged on arrival", "never delivered", "wrong size", "charged twice", "late delivery", "changed mind"]);
    const amount = cents(r, 1800, 24000, 1);
    const deny = reason === "changed mind" && r() < 0.5;
    const right: Answer = deny ? ans({ decision: "deny" }) : ans({ decision: "refund", amount });
    return {
      ref: `ord_${48000 + n}`,
      title: `${usd(amount)} order, ${reason}`,
      right,
      track: (a): Step[] => [
        { action: "look_up_order", fields: {} },
        { action: "check_return", fields: { eligible: a.decision !== "deny" } },
        a.decision === "deny" ? { action: "deny_refund", fields: { decision: "deny" } } : { action: "issue_refund", fields: { decision: "refund", amount: a.amount! } },
      ],
      wrong: (step, a): Answer => (step === "check_return" ? (a.decision === "deny" ? { decision: "refund", amount } : { decision: "deny" }) : { decision: "refund", amount: Number(a.amount ?? amount) + cents(r, 500, 3000) }),
      teamMistake: (a): Answer => (a.decision === "deny" ? { decision: "refund", amount } : { decision: "refund", amount: Number(a.amount) * 2 }),
      changed: "Refund reversed: Stripe shows the order was refunded once already",
    };
  }
  if (pack === "access") {
    const app = pick(r, ["Salesforce", "Snowflake", "GitHub", "NetSuite", "Figma", "AWS console"]);
    const role = pick(r, ["viewer", "editor", "admin"]);
    const deny = role === "admin" && r() < 0.6;
    const right: Answer = deny ? ans({ decision: "deny" }) : ans({ decision: "grant", role, days: role === "viewer" ? 365 : 90 });
    return {
      ref: `REQ-${10400 + n}`,
      title: `${app}, ${role} access`,
      right,
      track: (a): Step[] => [
        { action: "look_up_requester", fields: {} },
        { action: "check_manager", fields: { approved: a.decision !== "deny" } },
        a.decision === "deny" ? { action: "deny_access", fields: { decision: "deny" } } : { action: "grant_access", fields: { decision: "grant", role: a.role!, days: a.days! } },
      ],
      wrong: (step, a): Answer => (step === "check_manager" ? (a.decision === "deny" ? { decision: "grant", role, days: 90 } : { decision: "deny" }) : { decision: "grant", role: a.role === "viewer" ? "editor" : a.role === "editor" ? "admin" : "editor", days: Number(a.days ?? 90) }),
      teamMistake: (): Answer => ({ decision: "grant", role: "admin", days: 365 }),
      changed: "Access revoked by security review: admin was more than the role needs",
    };
  }
  if (pack === "invoices") {
    const vendor = pick(r, ["Arden Textiles", "Halvorsen Freight", "Kilnworks", "Marlow Paper", "Northgate Steel"]);
    const amount = cents(r, 40000, 1800000);
    const po = `PO-${7000 + Math.floor(r() * 1900)}`;
    const hold = r() < 0.12;
    const right: Answer = hold ? ans({ decision: "hold" }) : ans({ decision: "pay", po, amount });
    return {
      ref: `INV-${22100 + n}`,
      title: `${vendor}, ${usd(amount)}`,
      right,
      track: (a): Step[] => [
        { action: "read_invoice", fields: {} },
        { action: "match_po", fields: a.decision === "hold" ? {} : { po: a.po! } },
        a.decision === "hold" ? { action: "hold_invoice", fields: { decision: "hold" } } : { action: "approve_payment", fields: { decision: "pay", amount: a.amount! } },
      ],
      wrong: (step, a): Answer => (step === "match_po" ? { ...a, decision: "pay", po: `PO-${9000 + Math.floor(r() * 900)}`, amount } : { ...a, decision: "pay", po, amount: amount + cents(r, 20000, 90000) }),
      teamMistake: (a): Answer => (a.decision === "hold" ? { decision: "pay", po, amount } : { ...a, amount: amount * 2 }),
      changed: "Payment recalled: the invoice was a duplicate",
    };
  }
  const kind = pick(r, ["sofa crushed in transit", "dining table scratched", "lamp base broken", "rug water damaged", "bed frame missing parts"]);
  const reserve = cents(r, 80000, 900000, 5000);
  const covered = r() > 0.08;
  const right: Answer = covered ? ans({ covered: true, reserve, route: reserve > 500000 ? "adjuster" : "fast_track" }) : ans({ covered: false, route: "adjuster" });
  return {
    ref: `CLM-${55200 + n}`,
    title: `Damage claim, ${kind}`,
    right,
    track: (a): Step[] => [
      { action: "read_claim", fields: {} },
      { action: "check_coverage", fields: { covered: a.covered! } },
      ...(a.covered ? [{ action: "set_reserve", fields: { reserve: a.reserve! } }] : []),
      { action: "route_claim", fields: { route: a.route! } },
    ],
    wrong: (step, a): Answer =>
      step === "check_coverage" ? { covered: !a.covered, reserve, route: "fast_track" } : step === "set_reserve" ? { ...a, covered: true, reserve: reserve + cents(r, 60000, 200000, 5000) } : { ...a, route: a.route === "adjuster" ? "fast_track" : "adjuster" },
    teamMistake: (a): Answer => ({ ...a, covered: true, reserve: reserve * 2, route: "adjuster" }),
    changed: "Claim reopened: the reserve was too low for the repair estimate",
  };
}

function build(p: Plan): DemoCase[] {
  const r = rng(p.seed);
  const total = p.past + p.live;
  const out: DemoCase[] = [];
  // Which cases get which mistakes: spread through the month by a fixed shuffle, never clustered at one end.
  // Fisher-Yates, never sort with a random comparator: engines call a comparator in different orders, so the server and
  // the browser would build different demos.
  const order = Array.from({ length: total }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  const graded = order.filter((i) => i < total - p.open);
  const aiWrongAt = new Map<number, string>();
  let k = 0;
  for (const [step, n] of Object.entries(p.aiWrong)) for (let j = 0; j < n; j++) aiWrongAt.set(graded[k++]!, step);
  const teamWrongAt = new Set(graded.slice(k, k + p.teamWrong));
  const bothWrongAt = new Set(graded.slice(k + p.teamWrong, k + p.teamWrong + p.bothWrong));

  for (let i = 0; i < total; i++) {
    const m = make(p.task.pack, r, i);
    const past = i < p.past;
    // Live cases arrive until a few hours before now, so this week's runs have every day's work in them.
    const opened = past ? SEPT + (i / p.past) * 29 * DAY : OCT + ((i - p.past) / p.live) * (NOW.getTime() - OCT - 4 * 3_600_000);
    const open = i >= total - p.open;
    const aiStep = aiWrongAt.get(i);
    const teamWrong = teamWrongAt.has(i) || bothWrongAt.has(i);
    const ai = aiStep ? m.track(m.wrong(aiStep, m.right)) : bothWrongAt.has(i) ? m.track(m.teamMistake(m.right)) : m.track(m.right);
    // Every other open case still waits for the team: nobody has logged what they did on it yet.
    const team = open && (total - i) % 2 === 0 ? [] : teamWrong ? m.track(m.teamMistake(m.right)) : m.track(m.right);
    out.push({
      id: `cas_${p.task.pack}_${String(i + 1).padStart(4, "0")}`,
      taskId: p.task.id,
      ref: m.ref,
      title: m.title,
      source: past ? "past" : "live",
      openedAt: new Date(opened).toISOString(),
      // A case closes one to four days after it opens, and never after now: no outcome arrives from the future.
      closedAt: open ? undefined : new Date(Math.min(opened + (1 + r() * 3) * DAY, opened + (NOW.getTime() - opened) * 0.8)).toISOString(),
      team,
      ai,
      outcome: open ? undefined : { fields: m.right, ...(teamWrong ? { changed: m.changed } : {}) },
    });
  }
  return out;
}

/** A number from a case's id, so a trace is the same on the server and in the browser, and never draws on the cases' own seed. */
function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    return h / 4294967296;
  };
}

/**
 * The model each demo agent ran on, as its vendor reports it, and when it changed: the support and procurement agents
 * each moved to a newer model partway through the month, so their pages compare the two on the same work.
 */
const MODELS: Record<string, { from: string; model: string }[]> = {
  agt_support: [{ from: "", model: "claude-sonnet-4" }, { from: "2026-10-06", model: "claude-sonnet-4.5" }],
  agt_it: [{ from: "", model: "gpt-4.1" }],
  agt_procurement: [{ from: "", model: "claude-haiku-4" }, { from: "2026-10-13", model: "claude-haiku-4.5" }],
  agt_phone: [{ from: "", model: "gemini-2.5-flash" }],
};
const modelAt = (agentId: string, at: string) => (MODELS[agentId] ?? []).filter((m) => at >= m.from).at(-1)?.model ?? "model";
const READS: Record<string, (c: DemoCase) => unknown> = {
  look_up_order: (c) => ({ order: c.ref, status: "delivered", summary: c.title }),
  look_up_requester: (c) => ({ request: c.ref, requester: "employee", summary: c.title }),
  read_invoice: (c) => ({ invoice: c.ref, vendor: c.title.split(",")[0], summary: c.title }),
  read_claim: (c) => ({ claim: c.ref, summary: c.title }),
};
const words = (a: string) => a.replace(/_/g, " ");

/**
 * When each demo workflow moved up the ladder, and to what. Cases opened after that are answered at that level, so the
 * demo's held and allowed actions are the ones the ladder would really have produced. lib/tasks reads the same table.
 */
export const DEMO_LADDER: Record<string, Ladder & { changed_at: string; changed_by: string }> = {
  tsk_refunds: { level: "limit", limit: { field: "amount", max: 20_000 }, changed_at: "2026-10-12T14:20:00Z", changed_by: "usr_maya" },
  tsk_access: { level: "approve", limit: null, changed_at: "2026-10-09T10:05:00Z", changed_by: "usr_tom" },
};

/**
 * The agent's work on a case as a trace: before each action, the model call that chose it; each read with what it
 * returned; each action with what went in and the reply it was given. Timings, tokens and cost are drawn per case.
 * Fields are untouched, so grades are exactly as before.
 */
function traced(c: DemoCase): DemoCase {
  const r = hash(c.id);
  const model = modelAt(demoTasks.find((t) => t.id === c.taskId)!.agentId, c.openedAt);
  let t = Date.parse(c.openedAt) + 20_000 + r() * 60_000;
  const at = (ms: number) => {
    const iso = new Date(t).toISOString();
    t += ms + 200 + r() * 900;
    return iso;
  };
  const spans: Step[] = [];
  for (const s of c.ai) {
    const read = !Object.keys(s.fields).length && READS[s.action];
    if (read) {
      const ms = Math.round(120 + r() * 380);
      spans.push({ ...s, kind: "read", input: { ref: c.ref }, output: read(c), ms, at: at(ms) } as Step);
      continue;
    }
    const tin = Math.round(900 + r() * 1800);
    const tout = Math.round(60 + r() * 220);
    const llm = Math.round(700 + r() * 2400);
    spans.push({ action: "choose_next_step", fields: {}, kind: "llm", model, tokens: { in: tin, out: tout }, cost: Math.round((tin * 3 + tout * 15) / 10) / 100_000, ms: llm, input: { case: c.ref, step: words(s.action) }, output: { tool: s.action, arguments: s.fields }, text: `Next: ${words(s.action)}.`, at: at(llm) } as Step);
    const ms = Math.round(40 + r() * 160);
    const l = DEMO_LADDER[c.taskId];
    const answered = c.source !== "live" ? undefined : l && c.openedAt >= l.changed_at ? ladderAnswer(l, s) : "captured";
    spans.push({ ...s, kind: "write", input: s.fields, ...(answered === "captured" ? { output: { id: `${s.action}_${c.ref}`, status: "succeeded", ...s.fields } } : {}), answer: answered, ms, at: at(ms) } as Step);
  }
  return { ...c, ai: spans };
}

export const demoCases: DemoCase[] = plans.flatMap(build).map(traced);
