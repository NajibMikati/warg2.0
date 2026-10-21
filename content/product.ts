/**
 * The product pages, in the shape of Cursor's (cursor.com/bugbot): the product's name, a title over a grey line,
 * the real app at work on a painted panel, three cards that each play one piece, questions and answers, and a
 * last call to action. Every answer describes something the app does today.
 */
import type { PanelTone } from "@/components/landing/motion/panel";
import type { TourName } from "@/components/landing/tours";
import type { PersonKey } from "@/lib/mock/landing";

/** The small playing pictures a card can show (components/landing/mockups). */
export type CardVisual = "agents" | "rule" | "authority" | "report" | "activity" | "notify" | "readOnly" | "vendors" | "code";

export type ProductPage = {
  slug: string;
  name: string;
  title: string;
  sub: string;
  /** The live app window under the title: which page it opens and which story it plays. Slack shows its thread. */
  window: { src: string; tour: TourName; poster?: string; person: PersonKey; tone: PanelTone; label: string } | { slack: true; tone: PanelTone; label: string };
  cards: { visual: CardVisual; title: string; line: string }[];
  faq: { q: string; a: string }[];
};

export const productPages: ProductPage[] = [
  {
    slug: "approvals",
    name: "Approvals",
    title: "Approvals that learn.",
    sub: "Each risky action goes to the right person with the whole case. Warg learns which ones are safe to let through.",
    window: { src: "/approvals", tour: "queue", poster: "hero", person: "priya", tone: "petrol", label: "Priya Raman opening a refund in the Warg approvals queue, reading why it needs her, and approving it with a reason." },
    cards: [
      { visual: "authority", title: "Who can approve what", line: "Decide who approves which actions, and up to how much. Anything above goes to the next person." },
      { visual: "notify", title: "Before it times out", line: "The right person hears the moment an action needs them, in Warg or in Slack." },
      { visual: "agents", title: "Autonomy you can see", line: "Each agent's share of actions decided by policy, week by week, and the limits behind it." },
    ],
    faq: [
      { q: "What happens if nobody decides in time?", a: "The action is rejected and the agent is told. You set the timeout for the workspace, from one hour to a day." },
      { q: "How does Warg learn which actions are safe?", a: "It watches how people decide. When a kind of action has been approved unchanged enough times, Warg suggests a higher limit and shows the evidence. A person accepts it; nothing changes on its own." },
      { q: "Can people approve from Slack?", a: "Yes. Each request arrives with the case and an Approve button, and the decision is recorded the same way as in Warg." },
      { q: "Can a decision be undone?", a: "Yes, for a few seconds after deciding. After that, reversing it is its own action, with its own approval and record." },
    ],
  },
  {
    slug: "agents",
    name: "Agents",
    title: "Every agent, one place.",
    sub: "Decagon, Sierra, Intercom Fin and the agents you build report to Warg and follow one set of rules.",
    window: { src: "/agents", tour: "agents", person: "maya", tone: "stone", label: "Maya Chen connecting a new Sierra agent to Warg: authorizing it, mapping its actions, setting its limits, and connecting it." },
    cards: [
      { visual: "vendors", title: "Any vendor", line: "Connect agents from Decagon, Sierra, Intercom, Zendesk and Salesforce, or your own through the API." },
      { visual: "agents", title: "Side by side", line: "Every agent's actions, autonomy and twelve-week trend in one list." },
      { visual: "activity", title: "Every change recorded", line: "Who changed a limit, when, and from where, kept with the agent." },
    ],
    faq: [
      { q: "Does Warg see my agents' prompts?", a: "No. Warg sees the actions an agent wants to take, such as a refund or a promise, and decides on those. Prompts and conversations stay with the vendor." },
      { q: "How long does connecting an agent take?", a: "A few minutes. Choose the vendor, authorize it, check how its actions map to Warg's, and set starting limits." },
      { q: "What if a vendor changes the agent's model?", a: "Warg notices the new version, tightens limits back to where they started, and suggests loosening them again once the record supports it." },
      { q: "Can I pause every agent at once?", a: "Yes. Pausing holds every action until someone resumes. People can still reject an action or ask the agent while it waits." },
    ],
  },
  {
    slug: "policies",
    name: "Policies",
    title: "Rules in plain English.",
    sub: "Write a policy as a sentence. Warg turns it into steps you can check, and shows what it would have done last month.",
    window: { src: "/policies/pol_refunds", tour: "policies", person: "priya", tone: "clay", label: "Priya Raman typing a refund rule as a sentence, adding the steps Warg drafts from it, and publishing the new version." },
    cards: [
      { visual: "rule", title: "From a sentence to steps", line: "Type the rule the way you would say it. Warg drafts the steps for you to check before adding." },
      { visual: "readOnly", title: "Tested on your history", line: "See what a rule would have decided over the last 90 days before anything runs on it." },
      { visual: "authority", title: "Sent to the right person", line: "A step can send an action to a team or a person, within their approval limits." },
    ],
    faq: [
      { q: "Do I need to write code?", a: "No. A policy is a sentence turned into steps anyone can read. Engineers can manage the same policies through the API." },
      { q: "What can a step do?", a: "Approve, send to a person, approve a safer version, or block." },
      { q: "What happens to waiting actions when I publish?", a: "They are checked again against the new version. New actions use it immediately." },
      { q: "Is every version kept?", a: "Yes, with who published it and when." },
    ],
  },
  {
    slug: "customers",
    name: "Customers",
    title: "Every customer, every promise.",
    sub: "One history for each customer across every agent and channel, with every promise tracked until it is kept.",
    window: { src: "/customers/cus_7HX2Q", tour: "customers", person: "marcus", tone: "sage", label: "Dana Whitfield's history in Warg with an overdue promise, and Marcus Chen approving the goodwill payment waiting for her." },
    cards: [
      { visual: "vendors", title: "Across every vendor", line: "Actions from Decagon, Sierra and your own agents land in one timeline per customer." },
      { visual: "notify", title: "Late promises reach a person", line: "When a promise to a customer runs late, its owner hears before the customer does." },
      { visual: "authority", title: "Goodwill within limits", line: "Credits and goodwill payments run on their own up to your limits. Above them, a person decides." },
    ],
    faq: [
      { q: "What counts as a promise?", a: "Anything an agent commits to a customer: a callback, a replacement, a refund by a date. Warg tracks each one until it is kept." },
      { q: "Which channels does the history cover?", a: "Every action an agent connected to Warg takes for that customer, in chat, email, phone or your own systems." },
      { q: "Can I export a customer's history?", a: "Yes, as PDF or JSON, including to answer a data request." },
      { q: "Is access to customer data recorded?", a: "Yes. Every time an agent or a person reads a customer's personal data, it is listed under Data access." },
    ],
  },
  {
    slug: "money",
    name: "Money checks",
    title: "Money that matches.",
    sub: "Every refund and credit your agents issue is matched against Stripe, Shopify and your bank, so a mistake shows up the same day.",
    window: { src: "/audits", tour: "money", person: "daniel", tone: "ink", label: "Daniel Okafor opening a refund Stripe paid twice and marking it explained with a reason, in Warg's money checks." },
    cards: [
      { visual: "readOnly", title: "Start on your history", line: "Connect Stripe and Warg matches the last 90 days without touching anything." },
      { visual: "code", title: "Checked before it moves", line: "Your own agents ask Warg before sending money, with one call." },
      { visual: "report", title: "Month-end, already done", line: "Matched money rolls into the monthly report. People review only the exceptions." },
    ],
    faq: [
      { q: "What is an exception?", a: "Money that does not match what Warg approved: a refund paid twice, a different amount, or a payment with no approval behind it." },
      { q: "How do I close one?", a: "Assign it to a person, or mark it explained with a reason. Either way it stays on the record with the month's report." },
      { q: "Which systems does Warg match against?", a: "Stripe, Shopify and your bank." },
      { q: "Does Warg move money?", a: "No. Your agents and payment systems move money. Warg approves, checks and records it." },
    ],
  },
  {
    slug: "reports",
    name: "Reports",
    title: "Month-end, already written.",
    sub: "Every month Warg assembles a report of every action, check and decision your agents made, ready to sign.",
    window: { src: "/audits/reports/2026-10", tour: "report", person: "leah", tone: "stone", label: "Leah Novak sharing October's report with an auditor as a read-only link, from Warg's reports." },
    cards: [
      { visual: "report", title: "Signed by two people", line: "One person prepares the month and a different person signs it. Signing locks it." },
      { visual: "activity", title: "A record of every change", line: "Who changed what in Warg, when and from where, kept for the auditors." },
      { visual: "readOnly", title: "Your first report, from history", line: "Connect your systems and Warg writes last month's report from what already happened." },
    ],
    faq: [
      { q: "What does a report cover?", a: "Money moved by agents, customer checks, promises, data access and every decision, with the items still open." },
      { q: "Can an auditor read it?", a: "Yes. Share a read-only link to one month. It stops working on the date you choose, and every view is logged." },
      { q: "Can a signed report change?", a: "No. Any later change is recorded as an amendment." },
      { q: "What comes with each item?", a: "Its evidence: what was approved, what really happened, and who decided. Download it as a pack for any item." },
    ],
  },
  {
    slug: "shadow",
    name: "Shadow mode",
    title: "Try it on last month first.",
    sub: "Shadow mode replays your agents' actions without acting, so you see every decision Warg would make before you turn it on.",
    window: { src: "/shadow", tour: "shadow", person: "maya", tone: "petrol", label: "Warg's shadow report: what it would have decided, the money it would have held, by agent, exported as a PDF." },
    cards: [
      { visual: "readOnly", title: "Read only from day one", line: "Warg watches and records. Every action goes through as it does today." },
      { visual: "rule", title: "Tune before it counts", line: "Change a rule and see how the month would have gone." },
      { visual: "vendors", title: "Every vendor at once", line: "Shadow covers each connected agent, whatever it is built on." },
    ],
    faq: [
      { q: "Does shadow mode change anything?", a: "No. Every action runs exactly as it does today. Warg records what it would have decided." },
      { q: "How much history does it use?", a: "Up to 90 days. A month is usually enough to see the pattern." },
      { q: "How do I turn Warg on?", a: "From settings, for the whole workspace or one agent at a time." },
      { q: "Is shadow mode free?", a: "Yes. Running Warg in shadow on your own data is free." },
    ],
  },
  {
    slug: "slack",
    name: "Slack app and API",
    title: "In Slack and in your code.",
    sub: "Approve from Slack in one click. Add one call before any action your own agents take.",
    window: { slack: true, tone: "ink", label: "A refund approved from Slack in one click by Maya Chen, then an in-house agent checking an action with one call to Warg's API." },
    cards: [
      { visual: "notify", title: "The right person, in time", line: "Requests reach the person who can decide, with the case attached." },
      { visual: "code", title: "One call", line: "Ask Warg before an action. It answers approve, send to a person, or block." },
      { visual: "authority", title: "The same limits everywhere", line: "Approval limits apply whether someone decides in Slack or in Warg." },
    ],
    faq: [
      { q: "Do I need Warg open to approve?", a: "No. Approve or reject in Slack and the decision lands on the same record." },
      { q: "Is every Slack decision recorded?", a: "Yes, with who decided, when and why, the same as a decision made in Warg." },
      { q: "How do I add the API?", a: "Install the SDK from npm and call Warg before the action runs. Any other language can call the HTTP API." },
      { q: "What does the API answer?", a: "A decision, the reason for it, and the policy version that made it." },
    ],
  },
];

export const productOverview = {
  title: "One control layer for every agent action.",
  sub: "Warg approves, checks and records what your AI agents do, across every vendor.",
};

export const productCta = { button: { href: "/sign-up?source=product" } };
