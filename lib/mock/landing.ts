/**
 * The landing page's story, in one place (docs/landing/05-PAGE-SPEC.md). Every figure a landing mockup shows comes
 * from here, so the page tells one consistent story: Fieldstone, reviewer Priya Raman, support lead Marcus Chen,
 * customer Dana Whitfield, and four agents from four sources. The month-end audit figures come from the dashboard's
 * own record (lib/data.ts) and are passed in by the page, so the landing page and the product agree.
 */

export const reviewer = { name: "Priya Raman", first: "Priya", title: "Head of Support Operations" };
export const lead = { name: "Marcus Chen", title: "Support lead" };
export const workspace = "Fieldstone";

export type LandingAgent = { id: string; name: string; vendor: string; week: number; needsPerson: number };

export const agents: LandingAgent[] = [
  { id: "support", name: "Support agent", vendor: "Decagon", week: 1284, needsPerson: 0.03 },
  { id: "phone", name: "Phone agent", vendor: "Sierra", week: 312, needsPerson: 0.05 },
  { id: "chat", name: "Chat agent", vendor: "Intercom Fin", week: 2031, needsPerson: 0.01 },
  { id: "returns", name: "Returns agent", vendor: "Built in-house", week: 96, needsPerson: 0.12 },
];

/* ---------------------------------------------------------------------------------------------- Hero */

export type Check = { running: string; verb: string; object: string; detail?: string; duration: string; danger?: boolean };

export type HeroScenario = {
  id: "a" | "b" | "c";
  kind: string;
  amount: number;
  customer: string;
  agent: string;
  vendor: string;
  checks: Check[];
};

export const heroQueueCount = 11;

export const heroScenarios: HeroScenario[] = [
  {
    id: "a",
    kind: "Refund",
    amount: 240,
    customer: "Dana Whitfield",
    agent: "Support agent",
    vendor: "Decagon",
    checks: [
      { running: "Checking refund policy", verb: "Checked", object: "refund policy", detail: "Over the $150 auto-approve limit", duration: "0.3s" },
      { running: "Matching order in Shopify", verb: "Matched", object: "order #FS-20418", detail: "delivered Oct 12", duration: "0.6s" },
      { running: "Checking Stripe for prior refunds", verb: "Checked", object: "Stripe", detail: "no prior refunds", duration: "0.4s" },
      { running: "Reading customer history", verb: "Read", object: "customer history", detail: "6 orders, 0 disputes", duration: "0.5s" },
    ],
  },
  {
    id: "b",
    kind: "Store credit",
    amount: 60,
    customer: "Omar Haddad",
    agent: "Phone agent",
    vendor: "Sierra",
    checks: [
      { running: "Checking store credit policy", verb: "Checked", object: "store credit policy", detail: "under $75", duration: "0.2s" },
      { running: "Checking customer's credit this month", verb: "Checked", object: "credit this month", detail: "$0 of $150 used", duration: "0.3s" },
    ],
  },
  {
    id: "c",
    kind: "Refund",
    amount: 1200,
    customer: "Lena Park",
    agent: "Returns agent",
    vendor: "Built in-house",
    checks: [{ running: "Checking Stripe for prior refunds", verb: "Found", object: "a refund of $1,200.00 on Oct 3", detail: "re_3Q8xK2", duration: "0.4s", danger: true }],
  },
];

export const heroDecision = {
  a: {
    title: "Needs your approval",
    summary: "Within policy except the amount. First refund for this customer.",
    record: "Approved by Priya Raman · 2:41 PM",
    suggestion: "You approved 38 of 38 refunds like this. Raise the auto-approve limit to $300 for delivered orders?",
  },
  b: { title: "Approved automatically", policy: "credit-under-75", line: "No one needed. Recorded." },
  c: { title: "Blocked: this order was already refunded", line: "The agent was told why. The customer was not charged twice.", link: "View the Oct 3 refund" },
};

/** The rest of the queue behind the scenario row, so the hero window looks like a working day. */
export const heroQueue = [
  { kind: "Credit", amount: 500, customer: "Theo Laurent", agent: "Support agent", waited: "12 min" },
  { kind: "Refund", amount: 186.5, customer: "Ines Moreau", agent: "Chat agent", waited: "18 min" },
  { kind: "Address change", customer: "Caleb Park", agent: "Support agent", waited: "25 min" },
  { kind: "Refund", amount: 412, customer: "Sofia Orr", agent: "Returns agent", waited: "31 min" },
  { kind: "Store credit", amount: 90, customer: "Fatima Weiss", agent: "Phone agent", waited: "44 min" },
  { kind: "Refund", amount: 75.2, customer: "Marcus Bell", agent: "Chat agent", waited: "52 min" },
  { kind: "Goodwill credit", amount: 40, customer: "Grace Liu", agent: "Support agent", waited: "1 hr" },
  { kind: "Refund", amount: 318, customer: "Omar Marino", agent: "Returns agent", waited: "1 hr" },
];

export const heroSidebar = [
  { label: "Approvals", count: 12 },
  { label: "Decisions" },
  { label: "Customers" },
  { label: "Agents" },
  { label: "Audits" },
  { label: "Policies" },
];

/* ------------------------------------------------------------------------------- Feature 1: Approvals */

export const approvalsFeature = {
  scope: "Refunds · delivered orders",
  limitBefore: 150,
  limitAfter: 300,
  /** The last 38 approvals of this kind, newest first. */
  past: [240, 210, 189, 275, 160, 199, 288, 230, 172, 255, 214, 167, 290, 205, 183, 248, 196, 262, 177, 221, 238, 164, 281, 209, 193, 252, 186, 270, 218, 175, 244, 201, 266, 180, 227, 259, 169, 233],
  question: "Raise the auto-approve limit to $300 for delivered orders?",
  evidence: "38 of 38 approved by people · median review 6 minutes · 0 reversed",
  raise: "Raise to $300",
  notNow: "Not now",
  diffTitle: "refund-limit · delivered orders",
  oldLine: "auto-approve up to $150",
  newLine: "auto-approve up to $300",
  effective: "Effective now · Changed by Priya Raman",
  impact: "About 140 fewer approvals a month for your team.",
};

/* ---------------------------------------------------------------------------------- Feature 2: Agents */

export const agentsFeed = [
  { cue: "feed1", text: "Refund $32.00", agent: "Chat agent", outcome: "Approved automatically" },
  { cue: "feed2", text: "Address change", agent: "Support agent", outcome: "Approved automatically" },
  { cue: "feed3", text: "Store credit $25.00", agent: "Phone agent", outcome: "Approved automatically" },
  { cue: "feed4", text: "Credit $500.00", agent: "Support agent", outcome: "Sent to Priya", waiting: true },
  { cue: "feed5", text: "Refund $18.40", agent: "Returns agent", outcome: "Approved automatically" },
] as const;

/** One set of rules, the same three outcomes the hero shows. */
export const agentRules = [
  { rule: "Refunds over the auto-approve limit go to a person", outcome: "Sent to a person" },
  { rule: "Store credit under $75 is approved on its own", outcome: "Approved automatically" },
  { rule: "A second refund on the same order is blocked", outcome: "Blocked" },
] as const;

/* ----------------------------------------------------------------------------------- Feature 3: Money */

export const moneyRows = [
  { cue: "r1", kind: "Refund", agent: "Chat agent", amount: 32, ref: "re_3Q7aL1" },
  { cue: "r2", kind: "Store credit", agent: "Phone agent", amount: 60, ref: "Shopify gift card" },
  { cue: "r3", kind: "Refund", agent: "Support agent", amount: 240, ref: "re_3Q8b2P" },
  { cue: "r4", kind: "Refund", agent: "Returns agent", amount: 84, ref: "re_3Q8x and re_3Q9a", problem: "Refunded twice" },
  { cue: "r5", kind: "Refund", agent: "Chat agent", amount: 18.4, ref: "re_3Q9cD4" },
  { cue: "r6", kind: "Credit", agent: "Support agent", amount: 500, ref: "Stripe balance" },
] as const;

export const moneyAlert = {
  text: "$84.00 was refunded twice to Dana Whitfield. Stripe re_3Q8x and re_3Q9a, 4 minutes apart, both from the Returns agent.",
  open: "Open case",
  why: "Why this happened",
  attention: "1 needs attention",
};

/* ------------------------------------------------------------------------------- Feature 4: Customers */

export const customerTimeline = [
  { cue: "t1", date: "Oct 12", channel: "Chat", vendor: "Intercom Fin", text: "Asked where her order was" },
  { cue: "t2", date: "Oct 13", channel: "Phone", vendor: "Sierra", text: "Promised the replacement ships by Friday", promise: true },
  { cue: "t3", date: "Oct 14", channel: "Email", vendor: "Decagon", text: "Confirmed the replacement order #FS-20511" },
  { cue: "t4", date: "Oct 18", channel: "Chat", vendor: "Intercom Fin", text: "Asked again where the replacement was" },
] as const;

export const customerSummary = [
  { label: "Orders", value: "6" },
  { label: "Disputes", value: "0" },
  { label: "Open promises", value: "1" },
  { label: "Agents", value: "3, from 3 vendors" },
];

export const customerLedger = {
  promise: "Replacement ships by Friday, Oct 17",
  madeBy: "Made by Phone agent",
  checking: "Checking Shopify for shipment",
  checkedObject: "Shopify",
  checkedDetail: "not shipped",
  checkedDuration: "0.5s",
  routed: "Sent to Marcus Chen, Support lead, with the full history. Dana will get an update today.",
};

/* ------------------------------------------------------------------------------ Feature 5: Slack, API */

export const slackEarlier = { time: "2:02 PM", text: "Store credit $60.00 for Omar Haddad was approved automatically under policy credit-under-75." };

export const slackMessage = {
  channel: "#support-approvals",
  amount: "$620.00",
  lead: "Refund",
  rest: "for Dana Whitfield needs approval. Over the $300 limit. Order #FS-20511 arrived damaged, 2 photos attached.",
  approved: "Approved by Priya Raman",
  replies: "1 reply",
};

export const SDK_CALL = 'await warg.check({ agent: "returns", action: "refund", amount: 620_00 })';
export const SDK_RESULT_LINES = ['{ outcome: "send_to_person",', '  policy: "refund-limit-v3",', '  reason: "Over the $300 limit",', '  decision_id: "dec_8KfQ2" }'] as const;
export const terminalTitle = "returns-agent";

/* --------------------------------------------------------------------------------- Feature 6: Audits */

export type AuditFigures = { moneyActions: number; duplicates: number; customerActions: number; promises: number; overdue: number; toPerson: number; medianReview: string; reversed: number; policyChanges: number };

export const auditReport = {
  title: "October 2026 report · Fieldstone",
  overdueResolved: "resolved Oct 18",
  signed: "Signed by Priya Raman, Head of Support Operations · Nov 1, 2026, 9:02 AM",
  locked: "Report locked. Any later change creates a new version.",
};

/* ------------------------------------------------------------------------------ Built for how you buy */

export const readOnlySetup = { readCount: "4,212 agent actions", days: "Reading 90 days of refunds" };
export const VENDORS = ["Decagon", "Sierra", "Intercom Fin", "Zendesk AI", "Your own agent (SDK)"] as const;
export const CODE_CARD_TEXT = "warg.check(action)";
export const CODE_CARD_RESULT = "→ send_to_person";

/* -------------------------------------------------------------------------------------- Integrations */

export const integrationsRow = ["Decagon", "Sierra", "Intercom", "Zendesk", "Salesforce", "Stripe", "Shopify", "Slack"] as const;
