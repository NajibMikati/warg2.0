/**
 * The landing page's story, in one place (docs/landing/05-PAGE-SPEC.md). Every figure a landing mockup shows comes
 * from here, so the page tells one consistent story: Fieldstone, reviewer Priya Raman, support lead Marcus Chen,
 * customer Dana Whitfield, and four agents from four sources. The month-end report figures come from the dashboard's
 * own record (lib/data.ts) and are passed in by the page, so the landing page and the product agree.
 */

export const reviewer = { name: "Priya Raman", first: "Priya", title: "Head of Support Operations" };
export const lead = { name: "Marcus Chen", title: "Support lead" };

/** The people at the pointer. Each feature has its own, so the page shows a team at work. Tones are CSS colors. */
export const people = {
  priya: { name: "Priya Raman", first: "Priya", title: "Head of Support Operations", tone: "var(--cursor-priya)" },
  marcus: { name: "Marcus Chen", first: "Marcus", title: "Support lead", tone: "var(--cursor-marcus)" },
  daniel: { name: "Daniel Okafor", first: "Daniel", title: "Finance", tone: "var(--cursor-daniel)" },
  maya: { name: "Maya Chen", first: "Maya", title: "Support lead, EMEA", tone: "var(--cursor-maya)" },
  leah: { name: "Leah Novak", first: "Leah", title: "Controller", tone: "var(--cursor-leah)" },
} as const;
export type PersonKey = keyof typeof people;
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
  { label: "Reports" },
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
  scanRunning: "Reading 38 decisions like this one",
  scanVerb: "Read",
  scanObject: "38 decisions like this one",
  evidenceLines: [
    { verb: "38 of 38", object: "approved by people, none changed" },
    { verb: "6 minutes", object: "median review" },
    { verb: "0", object: "reversed or disputed" },
  ],
  /** Approvals a person reviewed per month, and the forecast at the new limit. */
  months: [
    { label: "Jul", value: 196 },
    { label: "Aug", value: 214 },
    { label: "Sep", value: 228 },
    { label: "Oct", value: 210 },
  ],
  forecast: { label: "Nov", before: 220, after: 80 },
  diffTitle: "refund-limit · delivered orders",
  oldLine: "auto-approve up to $150",
  newLine: "auto-approve up to $300",
  effective: "Effective now · Changed by Marcus Chen",
  impact: "About 140 fewer approvals a month for your team.",
};

/* ---------------------------------------------------------------------------------- Feature 2: Agents */

export const agentsFeed = [
  { cue: "feed1", text: "Refund $32.00", agent: "Chat agent", outcome: "Approved automatically" },
  { cue: "feed2", text: "Address change", agent: "Support agent", outcome: "Approved automatically" },
  { cue: "feed3", text: "Store credit $25.00", agent: "Phone agent", outcome: "Approved automatically" },
  { cue: "feed4", text: "Credit $500.00", agent: "Support agent", outcome: "Sent to Priya", waiting: true, decided: "Approved by Priya Raman", reason: "Long-term customer, damage confirmed" },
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

export const moneyCase = {
  title: "Refunded twice · Dana Whitfield",
  charges: [
    { id: "re_3Q8x", time: "2:14 PM", amount: 84, by: "Returns agent", note: "Approved under refund-limit" },
    { id: "re_3Q9a", time: "2:18 PM", amount: 84, by: "Returns agent", note: "Same order #FS-20511" },
  ],
  reverse: "Reverse re_3Q9a",
  timeline: [
    { time: "2:14 PM", text: "Returns agent refunded $84.00, re_3Q8x" },
    { time: "2:18 PM", text: "Returns agent refunded $84.00 again, re_3Q9a, same order" },
    { time: "2:19 PM", text: "Warg matched both against Stripe and opened this case" },
  ],
  timelineDone: { time: "2:31 PM", text: "Daniel Okafor reversed re_3Q9a" },
  reversed: "Reversal sent to Stripe. $84.00 is back.",
  recorded: "Recorded as dec_9T2LM. The Returns agent was told why.",
};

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

export const CUSTOMER_REPLY = "Your replacement ships tomorrow by express. Sorry for the wait.";
export const customerSent = { date: "Oct 20", channel: "Email", by: "Marcus Chen", text: "Sent Dana an update" };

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
  approved: "Approved by Maya Chen",
  threadReply: "Refund sent through Stripe. Recorded as dec_8KfQ2.",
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
  signed: "Signed by Leah Novak, Controller · Nov 1, 2026, 9:02 AM",
  locked: "Report locked. Any later change creates a new version.",
};

/* ------------------------------------------------------------------------------ Built for how you buy */

export const readOnlySetup = {
  readCount: 4212,
  days: "Reading 90 days of refunds",
  systems: [
    { name: "Stripe", kind: "Payments" },
    { name: "Intercom", kind: "Helpdesk" },
    { name: "Shopify", kind: "Orders" },
    { name: "Zendesk", kind: "Helpdesk" },
  ],
  report: [
    { label: "Actions read", value: "4,212" },
    { label: "Would need a person", value: "318" },
    { label: "Mistakes found", value: "3" },
  ],
};
export const VENDORS = ["Decagon", "Sierra", "Intercom Fin", "Zendesk AI", "Your own agent (SDK)"] as const;

/** The Connect agent wizard's first step, as the app shows it. */
export const agentSources = [
  { name: "Decagon", line: "Support agents built on Decagon." },
  { name: "Sierra", line: "Voice and chat agents built on Sierra." },
  { name: "Intercom", line: "Fin agents in your Intercom workspace." },
  { name: "Zendesk", line: "Zendesk AI agents." },
  { name: "Salesforce", line: "Agentforce agents." },
  { name: "Custom API", line: "Any in-house agent, through the Warg API." },
] as const;
export const wizardSteps = ["Choose source", "Authorize", "Choose actions", "Set limits", "Review"] as const;

/** The Integrations screen, as the app shows it, for starting in shadow. */
export const shadowSetup = {
  title: "Integrations",
  line: "Connect where your agents run and where money moves.",
  rows: [
    { name: "Decagon", line: "Route Decagon support agents through Warg." },
    { name: "Intercom", line: "Route Intercom Fin agents through Warg." },
    { name: "Stripe", line: "Match every refund and credit against Stripe." },
  ],
  running: "Replaying 90 days without acting",
  verb: "Replayed",
  object: "4,212 agent actions",
  results: [
    { value: "3,894", label: "Decided on its own" },
    { value: "318", label: "Would need a person" },
    { value: "3", label: "Mistakes caught" },
  ],
};
export const CODE_CARD_TEXT = "const d = await warg.check(action);";
export const CODE_CARD_RESULT = ['{ outcome: "send_to_person",', '  to: "Support leads",', '  decision_id: "dec_8KfQ2" }'] as const;
export const CODE_CARD_BADGE = "Sent to Support leads";

/* -------------------------------------------------------------------------------------- Integrations */

export const integrationsRow = ["Decagon", "Sierra", "Intercom", "Zendesk", "Salesforce", "Stripe", "Shopify", "Slack"] as const;

/* ------------------------------------------------------------------------------ Rules in plain English */

export const POLICY_RULE = "Refunds over $250.00 to new customers go to Support leads.";
export const policyFeature = {
  name: "Refunds over limit",
  version: 4,
  nextVersion: 5,
  base: [
    { label: "When", text: "a support agent proposes a refund" },
    { label: "If", text: "amount is over $500.00" },
    { label: "Then", text: "send to Support leads" },
  ],
  publish: "Publish version 5",
  published: "Version 5 is live",
  forecastTitle: "Last 30 days with this policy",
};

/* ----------------------------------------------------------------------------------------- Shadow mode */

export const shadowRows = [
  { cue: "r1", action: "Refund $32.00", agent: "Chat agent", happened: "Refunded", warg: "Approved automatically", same: true },
  { cue: "r2", action: "Refund $1,200.00", agent: "Returns agent", happened: "Refunded twice", warg: "Blocked", same: false },
  { cue: "r3", action: "Store credit $60.00", agent: "Phone agent", happened: "Issued", warg: "Approved automatically", same: true },
  { cue: "r4", action: "Credit $500.00", agent: "Support agent", happened: "Issued", warg: "Sent to a person", same: false },
  { cue: "r5", action: "Discount 35%", agent: "Sales agent", happened: "Offered", warg: "Changed to 20%", same: false },
  { cue: "r6", action: "Refund $18.40", agent: "Chat agent", happened: "Refunded", warg: "Approved automatically", same: true },
] as const;

export type ShadowFigures = { actions: number; automatic: number; people: number; hours: number };

export const shadowCopy = {
  title: "Shadow mode · September",
  running: "Replaying September without acting",
  verb: "Replayed",
  turnOn: "Turn on Warg",
  live: "Live from Nov 1. The shadow report is saved in Reports.",
};

/* ------------------------------------------------------------------------------------------- Changelog */

/** Real product updates, newest first. */
export const changelog = [
  { date: "Oct 20, 2026", title: "Write a rule in plain words" },
  { date: "Oct 19, 2026", title: "Shadow mode and the shadow report" },
  { date: "Oct 17, 2026", title: "Approval authority by amount" },
  { date: "Oct 15, 2026", title: "Admin activity log" },
];

/* ------------------------------------------------------------------------------------ Set it up once */

export const authorityRows = [
  { name: "Priya Raman", role: "Controller", limit: "Any amount" },
  { name: "Marcus Chen", role: "Support lead", limit: "Up to $5,000.00" },
  { name: "Maya Chen", role: "Support lead, EMEA", limit: "Up to $5,000.00" },
  { name: "Daniel Okafor", role: "Finance", limit: "Up to $25,000.00" },
];
export const hubSystems = ["Stripe", "Shopify", "Slack", "Zendesk", "Intercom", "Salesforce", "NetSuite", "Okta"] as const;
export const policyFile = {
  name: "refunds.policy",
  lines: ["---", "name: Refunds over limit", "version: 5", "agents: support, phone", "---", "", "when a support agent proposes a refund", "  if amount is over $500.00", "    send to Support leads", "  if customer is under 1 year", "    approve store credit instead", "  if amount is over $5,000.00", "    block"],
};
export const slashCommands = ["/warg approve", "/warg why", "/warg limits", "/warg pause-agent", "/warg report", "/warg shadow"];

export const SLASH_TYPED = "/warg pause";
export const slashResult = "Support agent paused by Marcus Chen. New actions wait in Approvals until it resumes.";
export const authorityRequest = { text: "Refund $12,400.00 to Harbor & Pine Inns", to: "Daniel Okafor" };
export const reportLines = [
  { label: "Money", text: "1,280 money actions matched" },
  { label: "Customers", text: "3,592 customer actions checked" },
  { label: "Decisions", text: "412 sent to a person, 0 reversed" },
  { label: "Changes", text: "2 policy changes, both approved" },
];
export const ruleSteps = [
  { label: "If", text: "amount is over $250.00" },
  { label: "And", text: "customer is under 1 year" },
  { label: "Then", text: "Send to Support leads" },
];

/* ------------------------------------------------- Set it up once: product pieces, as the app shows them */

export const agentRowsCard = [
  { id: "agt_support", name: "Support agent", vendor: "Decagon", owner: "Maya Chen", actions: "1,859", autonomy: "65%", trend: [0.62, 0.57, 0.6, 0.59, 0.61, 0.56, 0.67, 0.67, 0.68, 0.61, 0.65, 0.69] },
  { id: "agt_phone", name: "Phone agent", vendor: "Sierra", owner: "Maya Chen", actions: "827", autonomy: "71%", trend: [0.6, 0.64, 0.62, 0.66, 0.65, 0.68, 0.67, 0.7, 0.69, 0.71, 0.7, 0.72] },
  { id: "agt_sales", name: "Sales agent", vendor: "In-house", owner: "Daniel Okafor", actions: "118", autonomy: "46%", trend: [0.5, 0.48, 0.44, 0.47, 0.45, 0.43, 0.46, 0.44, 0.47, 0.45, 0.46, 0.46] },
  { id: "agt_it", name: "IT agent", vendor: "Sierra", owner: "Tom Becker", actions: "256", autonomy: "65%", trend: [0.55, 0.58, 0.57, 0.6, 0.62, 0.6, 0.63, 0.64, 0.62, 0.65, 0.64, 0.65] },
];

export const ruleCard = {
  typed: "Refunds over $250 to new customers go to Support leads",
  rows: [
    { label: "If", text: "Amount is over $250.00" },
    { label: "If", text: "Customer tenure is under 1 year" },
    { label: "Then", text: "Send to Support leads" },
  ],
  add: "Add 3 steps",
  hint: "Added at the end. Drag to reorder.",
  added: "3 steps added to Refunds over limit.",
};

export const authorityCard = {
  name: "Maya Chen",
  role: "Support lead",
  limitBefore: "2000",
  limitAfter: "5000",
  actions: [
    { label: "Refund", on: true },
    { label: "Store credit", on: true },
    { label: "Goodwill payment", on: true },
    { label: "Discount", on: false, turnsOn: true },
    { label: "Purchase order", on: false },
    { label: "Promise", on: true },
  ],
};

export const reportCard = {
  title: "Audit report, October 2026",
  rows: [
    { label: "Money moved by agents", value: "$1,528,008.59" },
    { label: "Money actions", value: "1,280" },
    { label: "Customer actions checked", value: "3,592" },
  ],
  open: 7,
  resolved: 16,
  signed: "Signed off by Priya Raman",
};

export const activityCard = {
  arriving: { who: "Marcus Chen", what: "limit changed: Support agent, refund", from: "$500.00", to: "$1,000.00", meta: "Just now, Web app, Austin, TX" },
  rows: [
    { who: "Priya Raman", what: "policy published: Refunds over limit", from: "Version 3", to: "Version 4", meta: "Mon, Oct 12 at 3:10 PM, Web app" },
    { who: "Maya Chen", what: "role changed: Jonah Weiss", from: "Approver", to: "Approver, escalation", meta: "Wed, Oct 7 at 1:20 PM, Web app" },
    { who: "Warg", what: "limit changed: Support agent, refund", from: "$250.00", to: "$500.00 after 50 clean decisions", meta: "Mon, Oct 5 at 3:58 PM, model change protection" },
  ],
};

export const notificationsCard = {
  arriving: { text: "Support agent needs you: Refund $860.00 to Omar Haddad.", tag: "Needs you", tone: "accent", time: "Just now" },
  rows: [
    { text: "7 items block October 2026 sign-off.", tag: "Audit", tone: "rejected", time: "2:30 PM" },
    { text: "Send spring sale email to 1,940,000 customers times out at 2:42 PM.", tag: "Times out soon", tone: "waiting", time: "12:20 PM" },
    { text: "Warg suggests raising Support's refund limit to $1,000.00.", tag: "Update", tone: "neutral", time: "11:20 AM", read: true },
  ],
};

/* ------------------------------------------------------------------- Sign-up panel: the record, live */

export type RecordOutcome = "approved" | "person" | "safer" | "blocked";
/** Agent actions arriving on the record while a visitor signs up. One story with the landing page. */
export const recordStream: { agentId: string; agent: string; text: string; outcome: RecordOutcome; detail: string }[] = [
  { agentId: "agt_chat", agent: "Chat agent", text: "Refund $32.00 to Ines Moreau", outcome: "approved", detail: "Approved automatically" },
  { agentId: "agt_support", agent: "Support agent", text: "Refund $860.00 to Omar Haddad", outcome: "person", detail: "Sent to Maya Chen" },
  { agentId: "agt_phone", agent: "Phone agent", text: "Store credit $60.00 to Omar Haddad", outcome: "approved", detail: "Approved automatically" },
  { agentId: "agt_returns", agent: "Returns agent", text: "Refund $1,200.00 to Lena Park", outcome: "blocked", detail: "Blocked: already refunded Oct 3" },
  { agentId: "agt_sales", agent: "Sales agent", text: "Discount 35% to Brightline Hotels", outcome: "safer", detail: "Changed to 20%" },
  { agentId: "agt_support", agent: "Support agent", text: "Goodwill payment $40.00 to Grace Liu", outcome: "approved", detail: "Approved automatically" },
  { agentId: "agt_procurement", agent: "Procurement agent", text: "Purchase order $62,400.00 with Arden Textiles", outcome: "person", detail: "Sent to Priya Raman" },
  { agentId: "agt_chat", agent: "Chat agent", text: "Refund $18.40 to Caleb Park", outcome: "approved", detail: "Approved automatically" },
  { agentId: "agt_it", agent: "IT agent", text: "Payroll access for Sam Ortiz", outcome: "person", detail: "Sent to Tom Becker" },
  { agentId: "agt_marketing", agent: "Marketing agent", text: "Email to 1,940,000 customers", outcome: "safer", detail: "Held for the 3:00 PM send window" },
];

export const recordCopy = {
  headline: "Every action your agents take, decided and on the record.",
  live: "The record, live",
  whileYou: "Decided while you sign up",
  checking: "Checking policy",
};
