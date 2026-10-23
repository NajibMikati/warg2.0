/**
 * The product pages. They share Cursor's opening (the product's name, a title running into a grey line, the real
 * app at work), then each tells its own story with its own centrepiece, drawn from the app's real data
 * (components/landing/product). Every answer below describes something the app does today.
 */
import type { PanelTone } from "@/components/landing/motion/panel";
import type { TourName } from "@/components/landing/tours";
import type { PersonKey } from "@/lib/mock/landing";

export type ProductSlug = "approvals" | "agents" | "policies" | "customers" | "money" | "reports";

export type ProductPage = {
  slug: ProductSlug;
  name: string;
  /** The page's title in search results and share cards, under the "%s | Warg" template. */
  seoTitle: string;
  title: string;
  sub: string;
  /** The live app under the title: which page it opens and which story it plays, unlike any on the landing page. */
  window: { src: string; tour: TourName; poster?: string; sidePoster?: string; tone: PanelTone; label: string; person: PersonKey };
  /**
   * How the page opens, so the pages do not share one shape (as on cursor.com): the window under the title,
   * text beside the window (or the window first), a short centred opening, or one large statement.
   */
  layout: "stacked" | "split" | "split-reverse" | "centered" | "statement";
  /** Questions and answers, where a page has questions worth answering. */
  faq?: { q: string; a: string }[];
  /** The page's last line, above its button. */
  close: string;
};

/** Each live window is driven by the person whose job it is: the controller, a support lead, compliance, and so on. */
export const productPages: ProductPage[] = [
  {
    slug: "approvals",
    seoTitle: "AI agent approvals",
    name: "Approvals",
    title: "Approvals that learn.",
    sub: "Each risky action reaches someone who can decide it, with the whole case. Warg learns which ones are safe to let through.",
    layout: "stacked",
    window: { src: "/approvals", tour: "ask", poster: "p-approvals", tone: "petrol", label: "Priya Raman reading why a $62,400.00 purchase order needs a person, and asking the procurement agent a question before deciding.", person: "priya" },
    faq: [
      { q: "What happens if nobody decides in time?", a: "The action is rejected and the agent is told. You set the timeout for the workspace, from one hour to a day." },
      { q: "How does Warg learn which actions are safe?", a: "It watches how people decide. When a kind of action has been approved unchanged enough times, Warg suggests a higher limit and shows the evidence. A person accepts it; nothing changes on its own." },
      { q: "Can a decision be undone?", a: "Yes, for a few seconds after deciding. After that, reversing it is its own action, with its own approval and record." },
    ],
    close: "Decide less. Decide better.",
  },
  {
    slug: "agents",
    seoTitle: "One set of rules for every AI agent",
    name: "Agents",
    title: "Every agent, one place.",
    sub: "Decagon, Sierra, Intercom Fin and the agents you build report to Warg and follow one set of rules.",
    layout: "split",
    window: { src: "/agents", tour: "agents", poster: "p-agents", sidePoster: "agents", tone: "stone", label: "Tom Becker connecting a new Sierra agent to Warg: authorizing it, mapping its actions, setting its limits, and connecting it.", person: "tom" },
    faq: [
      { q: "Do my own agents need an SDK?", a: "The SDK installs from npm. Any other language can call the same HTTP API." },
      { q: "Can I try Warg on one agent first?", a: "Yes. Watch only is a setting for the whole workspace or for each agent, and nothing about the agent changes while it is on." },
      { q: "What happens when a vendor changes its model?", a: "Warg tightens that agent's limits until enough clean decisions on the new model have been recorded." },
    ],
    close: "Bring every agent under one set of rules.",
  },
  {
    slug: "policies",
    seoTitle: "Plain-English policies for AI agents",
    name: "Policies",
    title: "Rules in plain English.",
    sub: "Write a policy as a sentence. Warg turns it into steps you can check, and shows what it would have done before you publish.",
    layout: "statement",
    window: { src: "/policies/pol_spend", tour: "spend", poster: "p-policies", tone: "clay", label: "Daniel Okafor typing a spend rule as a sentence into Spend over limit, adding the steps Warg drafts from it, and publishing it.", person: "daniel" },
    faq: [
      { q: "Do I need to write code?", a: "No. A policy is a sentence turned into steps anyone can read and change." },
      { q: "What happens to waiting actions when I publish?", a: "They are checked again against the new version. New actions use it immediately." },
      { q: "Can I see what a policy said before?", a: "Yes. Every version is kept, with who published it, when, and what changed." },
    ],
    close: "Write the rule once. Warg keeps it.",
  },
  {
    slug: "customers",
    seoTitle: "Customer history and promises across AI agents",
    name: "Customers",
    title: "Every customer, every promise.",
    sub: "One history for each customer across every agent and system, with every promise tracked until it is kept.",
    layout: "centered",
    window: { src: "/customers/cus_7HX2Q", tour: "dataRequest", poster: "p-customers", tone: "sage", label: "Leah Novak answering a privacy request for Dana Whitfield with one export of everything Warg recorded about her.", person: "leah" },
    close: "Know what every agent did for every customer.",
  },
  {
    slug: "money",
    seoTitle: "Refund and credit reconciliation for AI agents",
    name: "Money checks",
    title: "Money that matches.",
    sub: "Every refund and credit your agents issue is matched against Stripe, Shopify, NetSuite and your bank, so a mistake shows up the same day.",
    layout: "stacked",
    window: { src: "/audits", tour: "evidence", poster: "p-money", tone: "ink", label: "A discount paid with no valid approval behind it, opened in Warg's money checks and its evidence pack downloaded.", person: "leah" },
    faq: [
      { q: "How do I close an exception?", a: "Assign it to a person, or mark it explained with a reason. Either way it stays on the record with the month's report." },
      { q: "Does Warg move money?", a: "No. Your agents and payment systems move money. Warg approves, checks and records it." },
      { q: "When does a mismatch show up?", a: "As soon as the payment system reports it, usually the same day. Not at month end." },
    ],
    close: "Catch the refund that ran twice.",
  },
  {
    slug: "reports",
    seoTitle: "Monthly audit reports for AI agent actions",
    name: "Reports",
    title: "Month-end, already written.",
    sub: "Every month Warg assembles a report of every action, check and decision your agents made, ready for two people to sign.",
    layout: "split-reverse",
    window: { src: "/audits/reports/2026-10", tour: "report", poster: "p-reports", sidePoster: "report", tone: "stone", label: "Priya Raman sharing October's report with an auditor as a read-only link, from Warg's reports.", person: "priya" },
    faq: [
      { q: "Can a signed report change?", a: "No. Any later change is recorded as an amendment." },
      { q: "What comes with each item?", a: "Its evidence: what was approved, what really happened, and who decided. Download it as a pack for any item." },
      { q: "Who prepares and who signs?", a: "Anyone you choose, as long as they are two different people." },
    ],
    close: "Close the month in an afternoon.",
  },
];

export const productCta = { href: "/sign-up?source=product" };
