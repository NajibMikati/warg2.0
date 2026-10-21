/**
 * The product pages. They share Cursor's opening (the product's name, a title running into a grey line, the real
 * app at work), then each tells its own story with its own centrepiece, drawn from the app's real data
 * (components/landing/product). Every answer below describes something the app does today.
 */
import type { PanelTone } from "@/components/landing/motion/panel";
import type { TourName } from "@/components/landing/tours";

export type ProductSlug = "approvals" | "agents" | "policies" | "customers" | "money" | "reports" | "shadow" | "slack";

export type ProductPage = {
  slug: ProductSlug;
  name: string;
  title: string;
  sub: string;
  /** The live app under the title: which page it opens and which story it plays, unlike any on the landing page. */
  window: { src: string; tour: TourName; poster?: string; sidePoster?: string; tone: PanelTone; label: string };
  /**
   * How the page opens, so the eight pages do not share one shape (as on cursor.com): the window under the title,
   * text beside the window (or the window first), a short centred opening, or one large statement.
   */
  layout: "stacked" | "split" | "split-reverse" | "centered" | "statement";
  /** Something real between the title and the window: this month's figures, or the steps to start. */
  lead?: "figures" | "steps";
  /** Show the vendors and systems Warg works with; only where the page is about them. */
  integrations?: boolean;
  /** Questions and answers, where a page has questions worth answering. */
  faq?: { q: string; a: string }[];
  /** The page's last line, above its button. */
  close: string;
};

/** Everyone in the live windows acts as Priya Raman, the workspace's controller, so the record names her. */
export const productPages: ProductPage[] = [
  {
    slug: "approvals",
    name: "Approvals",
    title: "Approvals that learn.",
    sub: "Each risky action reaches someone who can decide it, with the whole case. Warg learns which ones are safe to let through.",
    layout: "stacked",
    window: { src: "/approvals", tour: "ask", poster: "p-approvals", tone: "petrol", label: "Priya Raman reading why a $62,400.00 purchase order needs a person, and asking the procurement agent a question before deciding." },
    faq: [
      { q: "What happens if nobody decides in time?", a: "The action is rejected and the agent is told. You set the timeout for the workspace, from one hour to a day." },
      { q: "How does Warg learn which actions are safe?", a: "It watches how people decide. When a kind of action has been approved unchanged enough times, Warg suggests a higher limit and shows the evidence. A person accepts it; nothing changes on its own." },
      { q: "Can a decision be undone?", a: "Yes, for a few seconds after deciding. After that, reversing it is its own action, with its own approval and record." },
    ],
    close: "Decide less. Decide better.",
  },
  {
    slug: "agents",
    name: "Agents",
    title: "Every agent, one place.",
    sub: "Decagon, Sierra, Intercom Fin and the agents you build report to Warg and follow one set of rules.",
    layout: "split",
    integrations: true,
    window: { src: "/agents", tour: "agents", poster: "p-agents", sidePoster: "agents", tone: "stone", label: "Priya Raman connecting a new Sierra agent to Warg: authorizing it, mapping its actions, setting its limits, and connecting it." },
    close: "Bring every agent under one set of rules.",
  },
  {
    slug: "policies",
    name: "Policies",
    title: "Rules in plain English.",
    sub: "Write a policy as a sentence. Warg turns it into steps you can check, and shows what it would have done before you publish.",
    layout: "statement",
    window: { src: "/policies/pol_spend", tour: "spend", poster: "p-policies", tone: "clay", label: "Priya Raman typing a spend rule as a sentence into Spend over limit, adding the steps Warg drafts from it, and publishing it." },
    faq: [
      { q: "Do I need to write code?", a: "No. A policy is a sentence turned into steps anyone can read. Engineers can manage the same policies through the API." },
      { q: "What happens to waiting actions when I publish?", a: "They are checked again against the new version. New actions use it immediately." },
      { q: "Who can publish a policy?", a: "Anyone you allow in settings. Every version records who published it and when." },
    ],
    close: "Write the rule once. Warg keeps it.",
  },
  {
    slug: "customers",
    name: "Customers",
    title: "Every customer, every promise.",
    sub: "One history for each customer across every agent and system, with every promise tracked until it is kept.",
    layout: "centered",
    window: { src: "/customers/cus_7HX2Q", tour: "dataRequest", poster: "p-customers", tone: "sage", label: "Priya Raman answering a privacy request for Dana Whitfield with one export of everything Warg recorded about her." },
    close: "Know what every agent did for every customer.",
  },
  {
    slug: "money",
    name: "Money checks",
    title: "Money that matches.",
    sub: "Every refund and credit your agents issue is matched against Stripe, Shopify, NetSuite and your bank, so a mistake shows up the same day.",
    layout: "stacked",
    lead: "figures",
    integrations: true,
    window: { src: "/audits", tour: "evidence", poster: "p-money", tone: "ink", label: "A discount paid with no valid approval behind it, opened in Warg's money checks and its evidence pack downloaded." },
    faq: [
      { q: "How do I close an exception?", a: "Assign it to a person, or mark it explained with a reason. Either way it stays on the record with the month's report." },
      { q: "Does Warg move money?", a: "No. Your agents and payment systems move money. Warg approves, checks and records it." },
      { q: "When does a mismatch show up?", a: "As soon as the payment system reports it, usually the same day. Not at month end." },
    ],
    close: "Catch the refund that ran twice.",
  },
  {
    slug: "reports",
    name: "Reports",
    title: "Month-end, already written.",
    sub: "Every month Warg assembles a report of every action, check and decision your agents made, ready for two people to sign.",
    layout: "split-reverse",
    window: { src: "/audits/reports/2026-10", tour: "report", poster: "p-reports", sidePoster: "report", tone: "stone", label: "Priya Raman sharing October's report with an auditor as a read-only link, from Warg's reports." },
    faq: [
      { q: "Can a signed report change?", a: "No. Any later change is recorded as an amendment." },
      { q: "What comes with each item?", a: "Its evidence: what was approved, what really happened, and who decided. Download it as a pack for any item." },
      { q: "Who prepares and who signs?", a: "Anyone you choose, as long as they are two different people." },
    ],
    close: "Close the month in an afternoon.",
  },
  {
    slug: "shadow",
    name: "Shadow mode",
    title: "Try it on last month first.",
    sub: "Shadow mode runs Warg's policies over your agents' real actions without acting, so you see every decision before you turn it on.",
    layout: "centered",
    lead: "steps",
    window: { src: "/shadow", tour: "shadowPeriod", poster: "p-shadow", tone: "petrol", label: "Warg's shadow report run again over this month: what it would have decided and the money it would have held, by agent." },
    faq: [
      { q: "Does shadow mode change anything?", a: "No. Every action runs exactly as it does today. Warg records what it would have decided." },
      { q: "Is it free?", a: "Yes. Running Warg in shadow on your own data is free." },
      { q: "Can I turn it on for one agent first?", a: "Yes. Watch only is a setting for the whole workspace or for each agent." },
    ],
    close: "See your own month before you decide.",
  },
  {
    slug: "slack",
    name: "Slack and API",
    title: "In Slack and in your code.",
    sub: "Approve from Slack in one click. Add one call before any action your own agents take.",
    layout: "split",
    window: { src: "/settings/notifications", tour: "slackSettings", poster: "p-slack", sidePoster: "notifications", tone: "ink", label: "Warg's notification settings: Slack connected, and approvals assigned to Priya Raman sent to Slack." },
    faq: [
      { q: "Do I need Warg open to approve?", a: "No. Approve or reject in Slack and the decision lands on the same record." },
      { q: "Is every Slack decision recorded?", a: "Yes, with who decided, when and why, the same as a decision made in Warg." },
      { q: "Which languages can call Warg?", a: "The SDK installs from npm. Any other language can call the same HTTP API." },
    ],
    close: "Decide where the work already is.",
  },
];

export const productCta = { href: "/sign-up?source=product" };
