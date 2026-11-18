/**
 * The changelog (/changelog). Each entry is a release that shipped, dated by when it landed in this repository.
 * DRAFT COPY: awaiting the owner's approval before trywarg.com goes live.
 */
import type { Block } from "@/components/landing/prose";
import type { PanelTone } from "@/components/landing/motion/panel";

export type ChangelogEntry = {
  slug: string;
  /** ISO date the release shipped. */
  date: string;
  title: string;
  summary: string;
  tone: PanelTone;
  /** The share-card crop (public/og) and the screen shown on the entry. */
  crop: string;
  still: string;
  blocks: Block[];
  /** A release of Warg 2.0, the control product: kept as history, listed under the archive, off the landing page. */
  era?: "2.0";
  /** Shown as a still of the app (public/landing/screens) instead of a recording. */
  video?: false;
};

export const changelog: ChangelogEntry[] = [
  {
    slug: "verdicts-that-stay-honest",
    date: "2026-11-18",
    title: "Verdicts that stay honest, a file in, and shadow() in code",
    summary: "The lowest supported rate is now valid however often a verdict is read. Drop a CSV of past cases for a verdict in the browser, or wrap your agent's tools with shadow().",
    tone: "petrol",
    crop: "tasks",
    still: "pastCases",
    video: false,
    blocks: [
      { list: [
        "A verdict is read again every time a case closes. The lowest supported rate is now a confidence sequence, which stays valid under that kind of repeated reading. A fixed-sample interval read after every case says go wrongly far more often than it claims.",
        "Past cases takes a CSV or JSON file. Warg works out what each case is graded on from the team, AI and outcome columns, and shows the verdict before anything is imported.",
        "The SDK's shadow() wraps the tools your agent already has: writes are captured and answered, never run, and a retry is recorded once.",
        "Agents shows the tasks each one is tested on, with their verdicts.",
      ] },
    ],
  },
  {
    slug: "warg-3",
    date: "2026-11-17",
    title: "Warg 3.0: know which work AI can take over",
    summary: "Warg runs AI on your real cases beside your team, grades every answer by what really happened, and gives each task a verdict: go, or not yet.",
    tone: "ink",
    crop: "tasks",
    still: "tasksHero",
    video: false,
    blocks: [
      { list: [
        "Tasks: each recurring task with its success rate, the lowest rate the evidence supports, and the bar you set.",
        "Cases: the team's steps and the AI's side by side, graded against the outcome. A reversed refund counts against whichever side got it wrong.",
        "Past cases: start with last month's closed cases, with no live system touched.",
        "Report: the verdict a risk team signs, as a PDF.",
      ] },
      { p: "Warg 2.0's control screens (approvals, policies, limits and month-end reports) are set aside, kept in the code for when a task goes live. [Read why](/blog/know-which-work-ai-can-take-over)." },
    ],
  },
  {
    slug: "branded-pdf-exports",
    era: "2.0",
    date: "2026-10-23",
    title: "Branded PDF exports",
    summary: "Audit reports, evidence packs, customer histories, shadow reports and the value report now download as proper documents.",
    tone: "ink",
    crop: "reports",
    still: "report",
    blocks: [
      { p: "Every PDF Warg hands out is now laid out like the app: the Warg mark on every page, headline figures in a band under the title, sections with open items in red and closed ones in green, and page numbers. A section that runs onto a new page says so." },
      { list: ["The audit report is one document wherever you download it, with every section of the report page.", "Evidence packs write the approval chain out in words.", "CSV exports open with the right characters in Excel, Numbers and Google Sheets."] },
    ],
  },
  {
    slug: "rules-placed-where-they-can-run",
    era: "2.0",
    date: "2026-10-22",
    title: "Rules are placed where they can run",
    summary: "A rule written as a sentence now goes above the step that would otherwise catch it, and ordinary tiers no longer warn.",
    tone: "clay",
    crop: "policies",
    still: "w-policy",
    blocks: [
      { p: "When you write a rule in a sentence, Warg places its steps above the first existing step that would catch every case of it. Before, new rules went to the end of the policy, where a broader step could stop them from ever running." },
      { p: "Warnings are quieter, too. A block placed first, or a narrower step above a broader one, is how tiers are meant to work, so neither warns. Two steps that can both match with different outcomes still do." },
    ],
  },
  {
    slug: "write-a-rule-in-plain-words",
    era: "2.0",
    date: "2026-10-20",
    title: "Write a rule in plain words",
    summary: "Type a rule as a sentence and Warg drafts its steps, listing anything it could not read.",
    tone: "clay",
    crop: "policies",
    still: "policies",
    blocks: [
      { p: "In the policy editor, write a rule the way you would say it: `Refunds over $1,000 from customers under a year go to the Controller`. Warg drafts the steps, shows them before you add them, and lists any words it could not read, so nothing is dropped without you knowing." },
    ],
  },
  {
    slug: "shadow-mode-and-approval-authority",
    era: "2.0",
    date: "2026-10-20",
    title: "Watch only, approval authority and the activity log",
    summary: "Try Warg on your real actions without holding any, decide who may approve how much, and see every change people make to Warg.",
    tone: "petrol",
    crop: "agents",
    still: "w-agent-phone",
    blocks: [
      { h2: "Watch only" },
      { p: "Turn on Watch only for the workspace or one agent. Every action runs as before; Warg records what it would have decided. The shadow report shows it for any period, agent by agent, and exports as a PDF." },
      { h2: "Approval authority" },
      { p: "Each person has the kinds of actions they may approve and the most they may approve. An action goes to the first person whose authority covers it." },
      { h2: "Activity log" },
      { p: "Every change people make to Warg itself, who made it, when and from where, in Settings. Auditors usually ask for this first." },
    ],
  },
  {
    slug: "auditor-links-and-evidence-packs",
    era: "2.0",
    date: "2026-10-20",
    title: "Auditor links, evidence packs and two-person sign-off",
    summary: "Share a month with an auditor, hand over one PDF per exception, and close each month with two signatures.",
    tone: "stone",
    crop: "reports",
    still: "report",
    blocks: [
      { list: ["**Share with an auditor**: a read-only link to one month, for one email, until a date. Every view is logged.", "**Evidence packs**: one PDF per money exception with the decision, its approvals, the policy version, the system record and the resolution.", "**Two-person sign-off**: one person prepares the month, another signs it. Signing locks the report."] },
    ],
  },
  {
    slug: "policy-impact-and-rule-warnings",
    era: "2.0",
    date: "2026-10-20",
    title: "Policy impact, a test box and rule warnings",
    summary: "See what a draft would have done over the last 30 days, test it on a real action, and catch steps that can never run.",
    tone: "clay",
    crop: "policies",
    still: "w-policy",
    blocks: [
      { p: "The policy editor now shows the draft's impact on the last 30 days next to the published version, lets you test it on a recent action or one you describe, and warns about steps that can never run." },
    ],
  },
  {
    slug: "model-change-protection",
    era: "2.0",
    date: "2026-10-20",
    title: "Weekly autonomy and model change protection",
    summary: "Each agent's autonomy by week, with limit changes marked, and tighter limits the moment a vendor changes its model.",
    tone: "sage",
    crop: "agents",
    still: "w-agent",
    blocks: [
      { p: "Agent pages chart the share of actions decided by policy, week by week, with every limit change marked. When a vendor changes the model behind an agent, Warg tightens its limits until it has enough clean decisions on the new one." },
    ],
  },
  {
    slug: "ask-the-agent",
    era: "2.0",
    date: "2026-10-20",
    title: "Ask the agent, and similar past decisions",
    summary: "Ask an agent a question from the approval, and see how the same kind of case was decided before.",
    tone: "petrol",
    crop: "approvals",
    still: "hero",
    blocks: [
      { p: "From any approval, **Ask** sends the agent a question; its answer is added to the case. Similar past decisions show beside it, so the same case gets the same answer, and **Approve similar** decides a group at once." },
    ],
  },
  {
    slug: "warg-1",
    era: "2.0",
    date: "2026-10-19",
    title: "Warg 1.0",
    summary: "Approvals, the decisions record, agents and limits, policies, customers, audits and sign-off, in one app.",
    tone: "petrol",
    crop: "home",
    still: "hero",
    blocks: [
      { p: "The first version of Warg: every action your AI agents take, approved, checked and recorded." },
      { list: ["**Approvals**: a queue with the whole case and keyboard decisions.", "**Decisions**: the record of every decision, with filters and export.", "**Agents**: every agent, its limits, and a connect wizard for each vendor.", "**Policies**: rules as sentences and steps, with versions.", "**Customers**: one history per customer across every agent.", "**Audits**: money checks, customer checks, commitments, data access and monthly reports."] },
    ],
  },
];

export const changelogBySlug = (slug: string) => changelog.find((c) => c.slug === slug);
