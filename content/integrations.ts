/**
 * The integration pages (/integrations/[slug]). Every line describes what the app does today: the connect wizard's
 * steps and vendor lines, the systems each kind of action runs through (lib/mock/registry.ts), the money checks,
 * Slack approvals and the SDK call. DRAFT COPY: awaiting the owner's approval before trywarg.com goes live.
 */
import type { PanelTone } from "@/components/landing/motion/panel";
import type { ProductSlug } from "./product";

export type IntegrationKind = "agent" | "system" | "chat" | "sdk";

export type Integration = {
  slug: string;
  name: string;
  kind: IntegrationKind;
  /** A mark in components/landing/product/kit.tsx (VendorMark); plain wordmark otherwise. */
  mark?: string;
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

export const integrations: Integration[] = [
  {
    slug: "decagon",
    name: "Decagon",
    kind: "agent",
    mark: "decagon",
    seoTitle: "Approvals and audit for Decagon agents",
    description: "Warg approves, checks and records every refund, credit and promise your Decagon agents make, with limits per action and a person above them.",
    sub: "Support agents built on Decagon ask Warg before they act, and every decision lands on one record.",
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
    name: "Sierra",
    kind: "agent",
    mark: "sierra",
    seoTitle: "Approvals and audit for Sierra agents",
    description: "Warg approves, checks and records what your Sierra voice and chat agents do, from refunds to access grants, under one set of policies.",
    sub: "Voice and chat agents built on Sierra ask Warg before they act, and follow the same rules as every other agent.",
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
    name: "Intercom Fin",
    kind: "agent",
    mark: "intercom",
    seoTitle: "Approvals and audit for Intercom Fin agents",
    description: "Warg approves, checks and records the refunds, credits and promises your Intercom Fin agents make, with a person above every limit.",
    sub: "Fin agents in your Intercom workspace ask Warg before they act, with the case attached for whoever decides.",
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
    name: "Zendesk",
    kind: "agent",
    mark: "zendesk",
    seoTitle: "Approvals and audit for Zendesk AI agents",
    description: "Warg approves, checks and records what your Zendesk AI agents do for customers, from refunds to delivery promises, on one record.",
    sub: "Zendesk AI agents ask Warg before they act, and every customer's history stays in one place.",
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
    name: "Salesforce",
    kind: "agent",
    mark: "salesforce",
    seoTitle: "Approvals and audit for Salesforce Agentforce agents",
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
    slug: "shopify",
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
    slug: "netsuite",
    name: "NetSuite",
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
    slug: "slack",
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
    name: "Your own agents (SDK)",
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

export const integrationBySlug = (slug: string) => integrations.find((i) => i.slug === slug);

/** The access Warg asks for, by kind of integration. */
export const accessFor: Record<Integration["kind"], string[]> = {
  agent: ["Read the actions the agent proposes, before it takes them.", "Answer each one: go ahead, wait for a person, or stop.", "Read the conversation an action came from, to show the person deciding."],
  system: ["Read-only access to payments, refunds and orders.", "No permission to move money, change records or contact customers."],
  chat: ["Post approval requests to the channels you choose.", "Read the decision made on Warg's own messages. Nothing else in your workspace."],
  sdk: ["A workspace API key, scoped to checking actions.", "Keys can be rotated or revoked at any time."],
};

/** Questions every page of a kind answers. */
export const faqFor: Record<Integration["kind"], { q: string; a: string }[]> = {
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

export const kindLabel: Record<Integration["kind"], string> = { agent: "Agent platform", system: "System of record", chat: "Where your team decides", sdk: "Agents you build" };
