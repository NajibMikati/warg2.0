/**
 * The integration pages (/integrations/[slug]). Every line describes what the app does today: the connect wizard's
 * steps and vendor lines, the systems each kind of action runs through (lib/mock/registry.ts), the money checks,
 * Slack approvals and the SDK call. DRAFT COPY: awaiting the owner's approval before trywarg.com goes live.
 */
import type { PanelTone } from "@/components/landing/motion/panel";
import type { ProductSlug } from "./product";

export type IntegrationKind = "agent" | "system" | "chat" | "sdk" | "comms" | "it" | "data";

/** How the integrations index and docs group them. */
export const categories = ["Payments", "Commerce and finance", "Agent platforms", "Agents you build", "Notifications", "CRM and messaging", "People and IT", "Data"] as const;
export type IntegrationCategory = (typeof categories)[number];

export type Integration = {
  slug: string;
  name: string;
  kind: IntegrationKind;
  category: IntegrationCategory;
  /** A mark in components/landing/product/kit.tsx (VendorMark). */
  mark?: string;
  /** Otherwise a brand in lib/brands.ts, shown as its app icon; plain wordmark when neither exists. */
  logo?: string;
  seoTitle: string;
  /** Under 155 characters. */
  description: string;
  /** The line under the page title. */
  sub: string;
  reads: string[];
  acts: { heading: string; items: string[] };
  setup: string[];
  /** A real screen: a still in public/landing/screens, Slack's screen, or the SDK call. */
  shot: { still: string; label: string } | { slack: true } | { terminal: true };
  tone: PanelTone;
  products: ProductSlug[];
  templates: string[];
};

const agentSetup = (name: string, what: string) => [
  `In Warg, open Agents, choose Connect agent, then ${name}.`,
  `Authorize Warg in ${name}, so the agent asks Warg before it acts.`,
  `Choose which actions Warg decides for it: ${what}.`,
  "Set a limit for each one. Anything above it goes to a person who may approve it.",
  "Review and connect. Start in Watch only to see what Warg would decide first.",
];

const agentReads = [
  "Every action the agent proposes: what it is, the amount and the customer.",
  "The conversation it came from, so the person deciding sees the whole case.",
  "The model the agent runs on, so a model change tightens its limits until it earns them back.",
];

const systemSetup = (name: string) => [
  `In Warg, open Settings, then Integrations, and connect ${name} with read access.`,
  `From then on, every money action your agents take is matched against what ${name} recorded.`,
  "Exceptions show up the same day, on the month's report, with someone to close each one.",
];

const systemReads = (what: string) => [`What really happened to each ${what}: the amount, the recipient and the reference.`, "When it ran, and whether it ran more than once."];

const checks = { heading: "What Warg checks", items: ["The amount matches what was approved.", "The money went to the approved recipient.", "A valid approval stands behind it.", "It ran once, not twice."] };

const customerActions = "refunds, store credit, goodwill payments and promises";

const core: Integration[] = [
  {
    slug: "decagon",
    category: "Agent platforms",
    name: "Decagon",
    kind: "agent",
    mark: "decagon",
    seoTitle: "Refund approvals and audit for Decagon agents",
    description: "Warg approves, checks and records every refund, credit and promise your Decagon agents make, with limits per action and a person above them.",
    sub: "Support agents built on Decagon ask Warg before they refund or credit, and every decision lands on one record.",
    reads: agentReads,
    acts: { heading: "What Warg can approve or block", items: ["Refunds", "Store credit", "Goodwill payments", "Promises to customers"] },
    setup: agentSetup("Decagon", customerActions),
    shot: { still: "w-agent", label: "A Decagon support agent in Warg: its autonomy, its limits and a suggested higher limit." },
    tone: "petrol",
    products: ["agents", "approvals", "customers"],
    templates: ["refund-approval", "promises-and-mass-email"],
  },
  {
    slug: "sierra",
    category: "Agent platforms",
    name: "Sierra",
    kind: "agent",
    mark: "sierra",
    seoTitle: "Refund approvals and audit for Sierra agents",
    description: "Warg approves, checks and records the refunds and credits your Sierra voice and chat agents make, under one set of spending limits.",
    sub: "Voice and chat agents built on Sierra ask Warg before they refund or credit, and follow the same spending limits as every other agent.",
    reads: agentReads,
    acts: { heading: "What Warg can approve or block", items: ["Refunds and store credit", "Goodwill payments", "Promises to customers", "Access grants to internal systems"] },
    setup: agentSetup("Sierra", "refunds, store credit, promises and access grants"),
    shot: { still: "w-agent-phone", label: "A Sierra phone agent's settings in Warg, with Watch only switched on." },
    tone: "sage",
    products: ["agents", "approvals"],
    templates: ["refund-approval", "sensitive-system-access"],
  },
  {
    slug: "intercom-fin",
    category: "Agent platforms",
    name: "Intercom Fin",
    kind: "agent",
    mark: "intercom",
    seoTitle: "Refund approvals and audit for Intercom Fin agents",
    description: "Warg approves, checks and records the refunds, credits and promises your Intercom Fin agents make, with a person above every limit.",
    sub: "Fin agents in your Intercom workspace ask Warg before they refund or credit, with the case attached for whoever approves.",
    reads: agentReads,
    acts: { heading: "What Warg can approve or block", items: ["Refunds", "Store credit", "Goodwill payments", "Promises to customers"] },
    setup: agentSetup("Intercom", customerActions),
    shot: { still: "w-connect", label: "Warg's Connect agent dialog, choosing where the agent runs: Decagon, Sierra, Intercom and more." },
    tone: "mist",
    products: ["agents", "approvals", "customers"],
    templates: ["refund-approval", "return-terms-in-refund-messages"],
  },
  {
    slug: "zendesk",
    category: "Agent platforms",
    name: "Zendesk",
    kind: "agent",
    mark: "zendesk",
    seoTitle: "Refund approvals and audit for Zendesk AI agents",
    description: "Warg approves, checks and records the refunds, credits and delivery promises your Zendesk AI agents make, on one record.",
    sub: "Zendesk AI agents ask Warg before they refund or credit, and every customer's history stays in one place.",
    reads: agentReads,
    acts: { heading: "What Warg can approve or block", items: ["Refunds", "Store credit", "Goodwill payments", "Promises to customers"] },
    setup: agentSetup("Zendesk", customerActions),
    shot: { still: "w-connect", label: "Warg's Connect agent dialog, choosing where the agent runs." },
    tone: "stone",
    products: ["agents", "customers"],
    templates: ["refund-approval", "only-confirmed-delivery-dates"],
  },
  {
    slug: "salesforce",
    category: "Agent platforms",
    name: "Salesforce",
    kind: "agent",
    mark: "salesforce",
    seoTitle: "Discount approvals for Salesforce Agentforce agents",
    description: "Warg approves, checks and records the discounts your Agentforce agents offer, with a sales manager above every limit you set.",
    sub: "Agentforce agents ask Warg before they discount a deal, and a sales manager decides the ones over the line.",
    reads: agentReads,
    acts: { heading: "What Warg can approve or block", items: ["Discounts, by rate and by order value", "Promises to customers"] },
    setup: agentSetup("Salesforce", "discounts and promises"),
    shot: { still: "w-connect", label: "Warg's Connect agent dialog, choosing where the agent runs." },
    tone: "petrol",
    products: ["agents", "policies"],
    templates: ["discount-and-purchase-order-approval"],
  },
  {
    slug: "stripe",
    category: "Payments",
    name: "Stripe",
    kind: "system",
    mark: "stripe",
    seoTitle: "Stripe reconciliation for AI agent refunds",
    description: "Warg matches every refund and goodwill payment your AI agents approve against what Stripe really paid, and flags any difference the same day.",
    sub: "Every refund and goodwill payment your agents issue is matched against what Stripe really paid. Warg never moves money.",
    reads: systemReads("refund and goodwill payment"),
    acts: checks,
    setup: systemSetup("Stripe"),
    shot: { still: "w-audits", label: "Warg's money checks: matched payments, exceptions and what Stripe paid beside what Warg approved." },
    tone: "ink",
    products: ["money", "reports"],
    templates: ["refund-approval"],
  },
  {
    slug: "netsuite",
    category: "Commerce and finance",
    name: "NetSuite",
    logo: "netsuite",
    kind: "system",
    seoTitle: "NetSuite reconciliation for AI agent purchase orders",
    description: "Warg matches every purchase order your AI agents raise against what NetSuite recorded, and keeps each one on the month's audit report.",
    sub: "Purchase orders your agents raise are matched against NetSuite. Warg never moves money.",
    reads: systemReads("purchase order"),
    acts: checks,
    setup: systemSetup("NetSuite"),
    shot: { still: "w-audits", label: "Warg's money checks: matched payments and exceptions." },
    tone: "clay",
    products: ["money", "reports"],
    templates: ["discount-and-purchase-order-approval"],
  },
  {
    slug: "shopify",
    category: "Commerce and finance",
    name: "Shopify",
    kind: "system",
    mark: "shopify",
    seoTitle: "Shopify reconciliation for AI agent store credit",
    description: "Warg matches the store credit and discounts your AI agents approve against what Shopify recorded, and flags any difference the same day.",
    sub: "Store credit your agents issue is matched against what Shopify recorded. Warg never moves money.",
    reads: systemReads("store credit and order"),
    acts: checks,
    setup: systemSetup("Shopify"),
    shot: { still: "w-audits", label: "Warg's money checks: matched payments and exceptions, system by system." },
    tone: "sage",
    products: ["money", "reports"],
    templates: ["refund-approval"],
  },
  {
    slug: "slack",
    category: "Notifications",
    name: "Slack",
    kind: "chat",
    mark: "slack",
    seoTitle: "Approve AI agent actions in Slack",
    description: "Warg sends each action that needs a person to Slack with the whole case, and records the decision made in the thread on the same record.",
    sub: "The request arrives in Slack with the case. One click approves it, and the decision is recorded like any other.",
    reads: ["Nothing from your channels. Warg only posts the approvals you route to Slack, and reads the decision made on them."],
    acts: { heading: "What you can do from Slack", items: ["Approve or reject an action, with the reason", "See the limit it is over and the policy that sent it", "Hear about approvals close to timing out"] },
    setup: ["In Warg, open Settings, then Notifications, and connect Slack.", "Choose what reaches Slack: approvals assigned to you, ones close to timing out, limit suggestions.", "Decide in the thread. Warg replies with what happened and where it is recorded."],
    shot: { slack: true },
    tone: "ink",
    products: ["approvals"],
    templates: ["refund-approval"],
  },
  {
    slug: "sdk",
    category: "Agents you build",
    name: "Your own agents (SDK)",
    logo: "custom api",
    kind: "sdk",
    seoTitle: "Approvals and audit for the AI agents you build",
    description: "One call before the action: your own agents ask Warg first, get a decision back, and follow the same policies and record as every vendor's agent.",
    sub: "For the agents you build: ask Warg before acting, and act on its answer.",
    reads: ["What the agent wants to do: who it is, the action and the amount."],
    acts: { heading: "What Warg answers", items: ["Go ahead", "Wait for a person, with who it went to", "Stop, with the reason"] },
    setup: ["Install the SDK from npm, or call the same HTTP API from any language.", "Before an action, call warg.check with the agent, the action and the amount.", "Act on the outcome. Every check lands on the same record as every other agent's actions."],
    shot: { terminal: true },
    tone: "ink",
    products: ["agents"],
    templates: ["discount-and-purchase-order-approval"],
  },
];



/** The access Warg asks for, by kind of integration. */
export const accessFor: Record<Integration["kind"], string[]> = {
  comms: ["Read each campaign or message before it sends: audience, content and sender.", "Hold it for a person or let it through. Nothing else in your account."],
  it: ["Read the access requests agents propose, and the roles and managers they depend on.", "Carry out a grant only after it is approved, when you allow it."],
  data: ["Write-only access to the destination you choose.", "Warg sends decisions and checks; it never reads your data back."],
  agent: ["Read the actions the agent proposes, before it takes them.", "Answer each one: go ahead, wait for a person, or stop.", "Read the conversation an action came from, to show the person deciding."],
  system: ["Read-only access to payments, refunds and orders.", "No permission to move money, change records or contact customers."],
  chat: ["Post approval requests to the channels you choose.", "Read the decision made on Warg's own messages. Nothing else in your workspace."],
  sdk: ["A workspace API key, scoped to checking actions.", "Keys can be rotated or revoked at any time."],
};

/** Questions every page of a kind answers. */
export const faqFor: Record<Integration["kind"], { q: string; a: string }[]> = {
  comms: [
    { q: "Does Warg write our campaigns?", a: "No. Your agents and tools write them. Warg checks each one against your policies before it sends." },
    { q: "What happens to a held campaign?", a: "It waits for a person with the authority to approve it, with the audience and content in front of them." },
  ],
  it: [
    { q: "Can an agent grant itself access?", a: "No. Access grants are actions like any other: limits, policies and a person above them." },
    { q: "Is every grant recorded?", a: "Yes, with who approved it, when, and the system it opened." },
  ],
  data: [
    { q: "What does Warg send?", a: "Every decision, money check and customer check, as structured records, as they happen." },
    { q: "Can we stop the export?", a: "Yes. Disconnect the destination at any time; nothing already sent is changed." },
  ],
  agent: [
    { q: "Does connecting Warg change how the agent behaves?", a: "Not until you want it to. Agents start in Watch only: every action runs as before, and Warg records what it would have decided." },
    { q: "What happens if Warg is unreachable?", a: "You choose per agent: hold actions until Warg answers, or let them through and record them for review." },
    { q: "Can different agents on the same platform have different limits?", a: "Yes. Limits, policies and owners are set per agent." },
  ],
  system: [
    { q: "Does Warg move money?", a: "No. Your agents and payment systems move money. Warg reads what happened and compares it with what was approved." },
    { q: "How quickly does a mismatch show up?", a: "As soon as the system reports the payment, usually the same day." },
    { q: "What happens to an exception?", a: "It is assigned to a person or explained with a reason, and stays on the month's report either way." },
  ],
  chat: [
    { q: "Is a decision made in Slack recorded?", a: "Yes, with who decided, when and why, exactly like a decision made in Warg." },
    { q: "Can anyone in the channel approve?", a: "No. Only people whose approval authority covers the action can approve it." },
  ],
  sdk: [
    { q: "Which languages are supported?", a: "TypeScript today, with Python and Go on the way. Any language can call the HTTP API." },
    { q: "Does a check add latency?", a: "A check is one HTTP call before the action. Actions that wait for a person return immediately with that outcome." },
  ],
};

export const kindLabel: Record<Integration["kind"], string> = { agent: "Agent platform", system: "System of record", chat: "Where your team decides", sdk: "Agents you build", comms: "Messages and campaigns", it: "People and IT", data: "Data destination" };

/* ---------------------------------------------------------------- The wider catalog, as the app's Settings lists it */

type Entry = { slug: string; name: string; kind: IntegrationKind; category: IntegrationCategory; line: string; mark?: string; logo?: string; acts?: Integration["acts"]; reads?: string[] };

const catalog: Entry[] = [
  { slug: "ada", name: "Ada", kind: "agent", category: "Agent platforms", mark: "ada", line: "Ada help center agents ask Warg before they refund, credit or promise." },
  { slug: "kustomer", name: "Kustomer", kind: "agent", category: "Agent platforms", mark: "kustomer", line: "Kustomer AI agents ask Warg before they act for a customer." },
  { slug: "gorgias", name: "Gorgias", kind: "agent", category: "Agent platforms", mark: "gorgias", line: "Gorgias automations for commerce support run under one set of rules." },
  { slug: "freshdesk", name: "Freshdesk", kind: "agent", category: "Agent platforms", logo: "freshdesk", line: "Freddy AI agents ask Warg before they act, and their tickets feed customer audits." },
  { slug: "adyen", name: "Adyen", kind: "system", category: "Payments", logo: "adyen", line: "Refunds and payouts across regions are matched against what was approved." },
  { slug: "paypal", name: "PayPal", kind: "system", category: "Payments", logo: "paypal", line: "PayPal refunds and disputes are matched against what was approved." },
  { slug: "square", name: "Square", kind: "system", category: "Payments", logo: "square", line: "In-store refunds and credits are matched against what was approved." },
  { slug: "klarna", name: "Klarna", kind: "system", category: "Payments", logo: "klarna", line: "Buy-now-pay-later refunds are matched against what was approved." },
  { slug: "afterpay", name: "Afterpay", kind: "system", category: "Payments", logo: "afterpay", line: "Buy-now-pay-later refunds are matched against what was approved." },
  { slug: "plaid", name: "Plaid", kind: "system", category: "Payments", logo: "plaid", line: "Payouts are matched against your bank feed, through Plaid." },
  { slug: "brex", name: "Brex", kind: "system", category: "Payments", logo: "brex", line: "Card spend is matched to the purchase orders it pays for." },
  { slug: "ramp", name: "Ramp", kind: "system", category: "Payments", logo: "ramp", line: "Card spend is matched to the purchase orders it pays for." },
  { slug: "quickbooks", name: "QuickBooks", kind: "system", category: "Commerce and finance", logo: "quickbooks", line: "Approved refunds and credits are posted to the ledger.", acts: { heading: "What Warg posts", items: ["Approved refunds", "Approved store credit", "Goodwill payments", "Explained exceptions, with their reasons"] } },
  { slug: "xero", name: "Xero", kind: "system", category: "Commerce and finance", logo: "xero", line: "Approved refunds and credits are posted to the ledger.", acts: { heading: "What Warg posts", items: ["Approved refunds", "Approved store credit", "Goodwill payments", "Explained exceptions, with their reasons"] } },
  { slug: "microsoft-teams", name: "Microsoft Teams", kind: "chat", category: "Notifications", logo: "microsoftteams", line: "Approvals and alerts reach the right Teams channel, and are decided there." },
  { slug: "pagerduty", name: "PagerDuty", kind: "chat", category: "Notifications", logo: "pagerduty", line: "The on-call approver is paged when an action is about to time out." },
  { slug: "hubspot", name: "HubSpot", kind: "comms", category: "CRM and messaging", logo: "hubspot", line: "Sales agents' discounts and emails are checked, with the contact and deal in front of the approver." },
  { slug: "klaviyo", name: "Klaviyo", kind: "comms", category: "CRM and messaging", logo: "klaviyo", line: "Email campaigns are checked before they send." },
  { slug: "braze", name: "Braze", kind: "comms", category: "CRM and messaging", logo: "braze", line: "Campaigns and journeys are checked before they send." },
  { slug: "mailchimp", name: "Mailchimp", kind: "comms", category: "CRM and messaging", logo: "mailchimp", line: "Campaigns are checked before they send." },
  { slug: "twilio", name: "Twilio", kind: "comms", category: "CRM and messaging", logo: "twilio", line: "Texts and calls agents send to customers are checked and recorded." },
  { slug: "aircall", name: "Aircall", kind: "comms", category: "CRM and messaging", logo: "aircall", line: "Call records feed customer audits: what a voice agent promised, and to whom." },
  { slug: "okta", name: "Okta", kind: "it", category: "People and IT", logo: "okta", line: "Access the IT agent proposes is approved before Okta grants it." },
  { slug: "rippling", name: "Rippling", kind: "it", category: "People and IT", logo: "rippling", line: "Roles and managers come from Rippling, so access requests reach the right approver." },
  { slug: "gusto", name: "Gusto", kind: "it", category: "People and IT", logo: "gusto", line: "Payroll access and changes always go to a person." },
  { slug: "jira", name: "Jira", kind: "it", category: "People and IT", logo: "jira", line: "Access requests and incidents link to the Jira issue they came from." },
  { slug: "snowflake", name: "Snowflake", kind: "data", category: "Data", logo: "snowflake", line: "The full decision record lands in your warehouse." },
  { slug: "segment", name: "Segment", kind: "data", category: "Data", logo: "segment", line: "Decisions stream as events to every tool you already send to." },
  { slug: "datadog", name: "Datadog", kind: "data", category: "Data", logo: "datadog", line: "Warg's health and latency, next to the rest of your monitoring." },
];

const tones: PanelTone[] = ["petrol", "sage", "clay", "stone", "mist", "ink"];

const byKind: Record<IntegrationKind, (e: Entry) => Pick<Integration, "seoTitle" | "reads" | "acts" | "setup" | "shot" | "products" | "templates">> = {
  agent: (e) => ({ seoTitle: `Refund approvals and audit for ${e.name} agents`, reads: agentReads, acts: { heading: "What Warg can approve or block", items: ["Refunds", "Store credit", "Goodwill payments", "Promises to customers"] }, setup: agentSetup(e.name, customerActions), shot: { still: "w-connect", label: "Warg's Connect agent dialog, choosing where the agent runs." }, products: ["agents", "approvals", "customers"], templates: ["refund-approval", "return-terms-in-refund-messages"] }),
  system: (e) => ({ seoTitle: `${e.name} reconciliation for AI agent actions`, reads: systemReads("payment"), acts: checks, setup: systemSetup(e.name), shot: { still: "w-audits", label: "Warg's money checks: matched payments and exceptions." }, products: ["money", "reports"], templates: ["refund-approval"] }),
  chat: (e) => ({ seoTitle: `Approve AI agent actions in ${e.name}`, reads: [`Nothing from your ${e.name} workspace beyond Warg's own messages and the decisions made on them.`], acts: { heading: `What reaches ${e.name}`, items: ["Approvals assigned to you", "Approvals close to timing out", "Limit suggestions", "Audit exceptions"] }, setup: [`In Warg, open Settings, then Notifications, and connect ${e.name}.`, "Choose what reaches it, and for whom.", "Decide from the message, or open the case in Warg."], shot: { still: "notifications", label: "Warg's notification settings." }, products: ["approvals"], templates: ["refund-approval"] }),
  sdk: () => ({ seoTitle: "", reads: [], acts: { heading: "", items: [] }, setup: [], shot: { terminal: true }, products: [], templates: [] }),
  comms: (e) => ({ seoTitle: `Check AI agent campaigns and messages in ${e.name}`, reads: e.reads ?? ["Each campaign or message before it sends: the audience, the content and who it is from.", "What the agent promised, so it is tracked as a commitment."], acts: e.acts ?? { heading: "What Warg checks", items: ["Audience size over your limit", "Required wording, such as terms", "Statements an agent must never make", "Promises with a date"] }, setup: [`In Warg, open Settings, then Integrations, and connect ${e.name}.`, "Choose which campaigns and messages Warg checks.", "Start from a template, such as Promises and mass email, and change any step."], shot: { still: "w-policies", label: "Warg's policies, including customer checks." }, products: ["customers", "policies"], templates: ["promises-and-mass-email", "return-terms-in-refund-messages"] }),
  it: (e) => ({ seoTitle: `Approvals for AI agent access requests in ${e.name}`, reads: ["The access an agent proposes: the system, the person and the level.", "The person's role and manager, to find who may approve it."], acts: { heading: "What Warg can approve or block", items: ["Access to sensitive systems", "Changes to payroll and finance tools", "Removals, when someone leaves"] }, setup: [`In Warg, open Settings, then Integrations, and connect ${e.name}.`, "Choose the systems that always need a person.", "Start from the Sensitive system access template."], shot: { still: "w-agents", label: "Warg's agents, including the IT agent." }, products: ["agents", "policies"], templates: ["sensitive-system-access"] }),
  data: (e) => ({ seoTitle: `Send AI agent decisions to ${e.name}`, reads: ["Nothing. Warg only writes to the destination you choose."], acts: { heading: "What Warg sends", items: ["Every decision, with who or what decided and why", "Money checks and their results", "Customer checks and commitments", "Signed monthly reports"] }, setup: [`In Warg, open Settings, then Integrations, and connect ${e.name}.`, "Choose what to send.", "Records arrive as they happen."], shot: { still: "w-audits", label: "The record Warg sends: decisions, checks and reports." }, products: ["reports"], templates: [] }),
};

/** What Warg does with each kind of integration, said once after its own line, so every page's description is whole. */
const whatWargDoes: Record<IntegrationKind, (name: string) => string> = {
  agent: (n) => `Warg approves, checks and records what ${n} agents do with money.`,
  system: (n) => `Warg checks every refund your AI agents approve against ${n}, the same day.`,
  chat: (n) => `Decide what your AI agents ask from ${n}, on Warg's record.`,
  sdk: () => "",
  comms: (n) => `Warg checks what AI agents send through ${n} before it goes out.`,
  it: (n) => `Warg sends AI agent access requests in ${n} to the right approver.`,
  data: (n) => `Every AI agent decision Warg records, in ${n}.`,
};

/** Under 155 characters, cut at a word. */
const fit = (s: string) => (s.length <= 155 ? s : `${s.slice(0, 154).replace(/\s\S*$/, "")}.`);

const more: Integration[] = catalog.map((e, n) => {
  const k = byKind[e.kind](e);
  return { slug: e.slug, name: e.name, kind: e.kind, category: e.category, mark: e.mark, logo: e.logo, seoTitle: k.seoTitle, description: fit(`${e.line} ${whatWargDoes[e.kind](e.name)}`.trim()), sub: e.line, reads: k.reads, acts: e.acts ?? k.acts, setup: k.setup, shot: k.shot, tone: tones[n % tones.length]!, products: k.products, templates: k.templates };
});

export const integrations: Integration[] = [...core, ...more];
export const integrationBySlug = (slug: string) => integrations.find((i) => i.slug === slug);
