/**
 * The landing page's demo content, in one place. It follows the app's own record (lib/data.ts): workspace
 * Fieldstone, its people and titles, its agents and its waiting actions, so the page and the product agree.
 */

/** The people at the pointer, with their titles in the app. Live windows act as Priya Raman, the signed-in user. */
export const people = {
  priya: { name: "Priya Raman", first: "Priya", title: "Controller", tone: "var(--cursor-priya)" },
  daniel: { name: "Daniel Okafor", first: "Daniel", title: "Sales manager", tone: "var(--cursor-daniel)" },
  maya: { name: "Maya Chen", first: "Maya", title: "Support lead", tone: "var(--cursor-maya)" },
  leah: { name: "Leah Novak", first: "Leah", title: "Compliance", tone: "var(--cursor-leah)" },
  jonah: { name: "Jonah Weiss", first: "Jonah", title: "Operations lead", tone: "var(--cursor-jonah)" },
  tom: { name: "Tom Becker", first: "Tom", title: "IT admin", tone: "var(--cursor-tom)" },
} as const;
export type PersonKey = keyof typeof people;

/* ------------------------------------------------------------------------------------ Slack and API */

export const slackEarlier = { time: "2:02 PM", text: "Store credit $60.00 for Omar Haddad was approved automatically under Refunds over limit, version 4." };

export const slackMessage = {
  channel: "#support-approvals",
  amount: "$860.00",
  lead: "Refund",
  rest: "to Omar Haddad needs approval. Over the support agent's $500.00 limit.",
  approved: "Approved by Maya Chen",
  threadReply: "Refund sent through Stripe. Recorded as act_4OH9C.",
  replies: "1 reply",
};

export const SDK_CALL = 'await warg.check({\n  agent: "agt_sales",\n  action: "discount",\n  amount: 12_000_00,\n  metadata: { rate: 35 },\n})';
export const SDK_RESULT_LINES = ['{ outcome: "send_to_person",', '  to: "Daniel Okafor",', '  reason: "A person needs to review this." }'];
export const terminalTitle = "sales-agent";

/* -------------------------------------------------------------------------------------- Integrations */

export const integrationsRow = ["Stripe", "NetSuite", "Shopify", "Decagon", "Sierra", "Intercom", "Zendesk", "Salesforce", "Slack"] as const;

/* ------------------------------------------------------------------------------ Typed by the live tours */

/** The reason given when the double refund is marked explained. */
export const MONEY_REASON = "Stripe retried after a timeout. The duplicate was returned on Oct 17.";
/** The auditor October is shared with on the reports page. A fictional firm. */
export const AUDITOR_EMAIL = "r.ahmed@harlowpartners.com";
export const POLICY_RULE = "Refunds over $2,000.00 from customers under a year go to the Controller.";
/** The rule typed on the policies page, into Spend over limit. */
export const SPEND_RULE = "Purchase orders over $50,000.00 are blocked.";
/** The question asked of the procurement agent on the approvals page. */
export const ASK_QUESTION = "Can Arden Textiles split this into two orders under $25,000.00?";
/** The new store credit limit set on the approvals page. */
export const STORE_CREDIT_LIMIT = "1000";

/* ------------------------------------------------------------------------------------------- Changelog */

/** Real product updates, newest first. */

/* ------------------------------------------------- Set it up once: product pieces, as the app shows them */

export const agentRowsCard = [
  { id: "agt_support", name: "Support agent", vendor: "Decagon", owner: "Maya Chen", actions: "1,859", autonomy: "65%", trend: [0.62, 0.57, 0.6, 0.59, 0.61, 0.56, 0.67, 0.67, 0.68, 0.61, 0.65, 0.69] },
  { id: "agt_phone", name: "Phone agent", vendor: "Sierra", owner: "Maya Chen", actions: "827", autonomy: "71%", trend: [0.6, 0.64, 0.62, 0.66, 0.65, 0.68, 0.67, 0.7, 0.69, 0.71, 0.7, 0.72] },
  { id: "agt_sales", name: "Sales agent", vendor: "In-house", owner: "Daniel Okafor", actions: "118", autonomy: "46%", trend: [0.5, 0.48, 0.44, 0.47, 0.45, 0.43, 0.46, 0.44, 0.47, 0.45, 0.46, 0.46] },
  { id: "agt_it", name: "IT agent", vendor: "Sierra", owner: "Tom Becker", actions: "256", autonomy: "65%", trend: [0.55, 0.58, 0.57, 0.6, 0.62, 0.6, 0.63, 0.64, 0.62, 0.65, 0.64, 0.65] },
];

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
  /** Jonah Weiss, next in the approval chain, as lib/mock/authority.ts sets him up. */
  next: {
    name: "Jonah Weiss",
    role: "Operations lead",
    limit: "50000",
    actions: [
      { label: "Refund", on: true },
      { label: "Store credit", on: true },
      { label: "Goodwill payment", on: true },
      { label: "Discount", on: false },
      { label: "Purchase order", on: true },
      { label: "Promise", on: true },
    ],
  },
};

/** September 2026 as the app records it: its totals, the last items closing, and Priya Raman's sign-off. */
export const reportCard = {
  title: "Audit report, September 2026",
  rows: [
    { label: "Money moved by agents", value: "$2,847,781.01" },
    { label: "Money actions", value: "2,241" },
    { label: "Customer actions checked", value: "6,086" },
  ],
  open: 3,
  resolved: 19,
  signed: "Signed off by Priya Raman",
};

export const activityCard = {
  arriving: { who: "Maya Chen", what: "limit changed: Support agent, refund", from: "$500.00", to: "$1,000.00", meta: "Just now, Web app, Austin, TX" },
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

/**
 * The policy editor's impact for Refunds over limit (pol_refunds), as its draft shows it: the block threshold raised, and
 * what that would have done to the last 30 days' refunds against today's published version.
 */
export const IMPACT_PREVIEW = {
  refunds: 2168,
  threshold: { published: 2000, draft: 5000 },
  rows: [
    { label: "Decided automatically", published: 1425, draft: 1574 },
    { label: "Sent to people", published: 698, draft: 594 },
    { label: "Blocked", published: 45, draft: 0 },
  ],
} as const;
