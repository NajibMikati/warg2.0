/**
 * The product pages, in the plain voice of Cursor's: a title that says what it does, one sentence, then the real app at
 * work (components/landing/product). No slogans, and no sentence longer than it needs to be.
 */
import type { PanelTone } from "@/components/landing/motion/panel";
import type { TourName } from "@/components/landing/tours";
import { SPEND_RULE, type PersonKey } from "@/lib/mock/landing";

export type ProductSlug = "approvals" | "agents" | "policies" | "customers" | "money" | "reports";

export type ProductPage = {
  slug: ProductSlug;
  name: string;
  /** The page's title in search results and share cards, under the "%s | Warg" template. */
  seoTitle: string;
  title: string;
  sub: string;
  /** The page's own next step, under the title and again at the end. Left out, the title goes straight into the product. */
  cta?: { label: string; href: string };
  /** Opens beside the window instead of above it: what the story shows, in a panel of its own. */
  beside?: { title: string; line: string; example?: string };
  /** Says plainly what is not running on a real workspace yet. */
  earlyAccess?: string;
  /** Docs pages that go deeper, by slug. */
  learn: string[];
  /** The live app under the title: which page it opens and which story it plays, unlike any on the landing page. */
  window: { src: string; tour: TourName; poster?: string; tone: PanelTone; label: string; person: PersonKey };
  /** Questions and answers, where a page has questions worth answering. */
  faq?: { q: string; a: string }[];
  /** The page's last line, above its button. */
  close: string;
};

/** Each live window is driven by the person whose job it is: the controller, a support lead, compliance, and so on. */
export const productPages: ProductPage[] = [
  {
    slug: "approvals",
    cta: { label: "Set up approvals →", href: "/sign-up?source=approvals" },
    learn: ["approvals", "approvals/ask", "approval-authority", "approvals/delegation"],
    seoTitle: "Approvals for AI agent refunds and payments",
    name: "Approvals",
    title: "Approve agent refunds and payments over your limit",
    sub: "Warg sends each one to someone allowed to approve that amount, with the whole case.",
    window: { src: "/approvals", tour: "ask", poster: "p-approvals", tone: "petrol", label: "Priya Raman reading why a $62,400.00 purchase order needs a person, and asking the procurement agent a question before deciding.", person: "priya" },
    faq: [
      { q: "What happens if nobody decides in time?", a: "It goes to the next person who can decide it. If they do not decide either, it is rejected and the agent is told. Silence never approves. You set the timeout, from one hour to a day." },
      { q: "How does Warg learn which actions are safe?", a: "When people keep approving the same kind of action unchanged, Warg suggests a higher limit and shows the evidence. Nothing changes until a person accepts it." },
      { q: "Can a decision be undone?", a: "Yes, for 10 seconds after deciding. After that, reversing it is its own action, with its own approval and record." },
    ],
    close: "Get started with Approvals.",
  },
  {
    slug: "agents",
    cta: { label: "Connect an agent →", href: "/sign-up?source=agents" },
    learn: ["agents/connect", "agents-and-limits", "agents/model-changes", "shadow-mode"],
    seoTitle: "Spending limits for every AI agent",
    name: "Agents",
    title: "One set of spending limits for every AI agent",
    sub: "Decagon, Sierra, Intercom Fin and the agents you build all report to Warg.",
    window: { src: "/agents", tour: "agents", poster: "p-agents", tone: "stone", label: "Tom Becker connecting a new Sierra agent to Warg: authorizing it, mapping its actions, setting its limits, and connecting it.", person: "tom" },
    faq: [
      { q: "Do my own agents need an SDK?", a: "No. There is a TypeScript SDK, and any language can call the same HTTP API." },
      { q: "Can I try Warg on one agent first?", a: "Yes. Watch only is a setting for the whole workspace or for each agent, and nothing about the agent changes while it is on." },
      { q: "What happens when a vendor changes its model?", a: "Warg tightens that agent's limits until enough clean decisions on the new model have been recorded." },
    ],
    close: "Get started with Agents.",
  },
  {
    slug: "policies",
    cta: { label: "Browse policy templates →", href: "/templates" },
    beside: { title: "Write it the way you would say it.", line: "Warg turns the sentence into steps anyone can read.", example: SPEND_RULE },
    learn: ["policies", "policies/steps", "policies/versions", "policies/impact"],
    seoTitle: "Plain-English spending rules for AI agents",
    name: "Policies",
    title: "Spending rules in plain English",
    sub: "Write a rule as a sentence, and see what it would have done before you publish.",
    window: { src: "/policies/pol_spend", tour: "spend", poster: "p-policies", tone: "clay", label: "Daniel Okafor typing a spend rule as a sentence into Spend over limit, adding the steps Warg drafts from it, and publishing it.", person: "daniel" },
    faq: [
      { q: "Do I need to write code?", a: "No. A policy is a sentence turned into steps anyone can read and change." },
      { q: "What happens to waiting actions when I publish?", a: "They are checked again against the new version. New actions use it immediately." },
      { q: "Can I see what a policy said before?", a: "Yes. Every version is kept, with who published it, when, and what changed." },
    ],
    close: "Get started with Policies.",
  },
  {
    slug: "customers",
    beside: { title: "Answer a privacy request in one export.", line: "Everything Warg recorded about a customer, in one place." },
    learn: ["customers", "customers/promises", "customers/privacy"],
    seoTitle: "Refunds, credits and promises per customer across AI agents",
    name: "Customers",
    title: "Every refund, credit and promise a customer got, in one place",
    sub: "The rules that control your money also cover what agents say to each customer and who reads their data.",
    window: { src: "/customers/cus_7HX2Q", tour: "dataRequest", poster: "p-customers", tone: "sage", label: "Leah Novak answering a privacy request for Dana Whitfield with one export of everything Warg recorded about her.", person: "leah" },
    close: "Get started with Customers.",
  },
  {
    slug: "money",
    learn: ["money-checks", "money/evidence-packs", "money/systems"],
    seoTitle: "Refund and credit reconciliation for AI agents",
    name: "Money checks",
    title: "Payment checks for AI agents",
    sub: "Every refund and credit is matched against what really ran, so a mistake shows up the same day.",
    earlyAccess: "Payment system connections are in early access.",
    window: { src: "/audits", tour: "evidence", poster: "p-money", tone: "ink", label: "A discount paid with no valid approval behind it, opened in Warg's money checks and its evidence pack downloaded.", person: "leah" },
    faq: [
      { q: "How do I close an exception?", a: "Assign it to a person, or mark it explained with a reason. Either way it stays on the record with the month's report." },
      { q: "Does Warg move money?", a: "No. Your agents and payment systems move money. Warg approves, checks and records it." },
      { q: "When does a mismatch show up?", a: "As soon as the payment system reports it, usually the same day. Not at month end." },
    ],
    close: "Get started with money checks.",
  },
  {
    slug: "reports",
    cta: { label: "Book a demo →", href: "/contact?source=reports" },
    learn: ["reports", "audits/auditor-links", "audits/controls"],
    seoTitle: "Month-end reports on the money AI agents move",
    name: "Reports",
    title: "A month-end report finance can sign off on",
    sub: "Every refund, credit, check and decision of the month, ready for two people to sign.",
    window: { src: "/audits/reports/2026-10", tour: "report", poster: "p-reports", tone: "stone", label: "Priya Raman sharing October's report with an auditor as a read-only link, from Warg's reports.", person: "priya" },
    faq: [
      { q: "Can a signed report change?", a: "No. Any later change is recorded as an amendment." },
      { q: "What comes with each item?", a: "Its evidence: what was approved, what really happened, and who decided. Download it as a pack for any item." },
      { q: "Who prepares and who signs?", a: "Anyone you choose, as long as they are two different people." },
    ],
    close: "Get started with Reports.",
  },
];

/** Where a page without a button of its own ends. */
export const productCta = { label: "Book a demo →", href: "/contact?source=product" };
