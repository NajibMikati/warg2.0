/**
 * Every visible string on the landing page (docs/landing/06-COPY.md). Components import from here;
 * nothing is typed into a component. Figures shown inside the product windows live in lib/mock/landing.ts.
 */
import { docsHref } from "@/lib/seo";

export type NavLink = { label: string; href: string; external?: boolean };
export type NavItem = { label: string; href: string; menu?: NavLink[]; rows?: number };

export const NAV: NavItem[] = [
  {
    label: "Product",
    href: "/product",
    rows: 4,
    menu: [
      { label: "Shadow mode", href: "/product/shadow" },
      { label: "Scoring", href: "/product/grading" },
      { label: "Readiness", href: "/product/verdicts" },
      { label: "Reports", href: "/product/reports" },
    ],
  },
  { label: "Enterprise", href: "/contact" },
  { label: "Pricing", href: "/pricing" },
  {
    label: "Resources",
    href: docsHref,
    rows: 5,
    menu: [
      { label: "Docs", href: docsHref },
      { label: "Changelog", href: "/changelog" },
      { label: "Blog", href: "/blog" },
      { label: "Integrations", href: "/integrations" },
      { label: "Templates", href: "/templates" },
    ],
  },
];

export const header = {
  signIn: "Sign in",
  signUp: "Sign up",
  contact: "Contact",
  run: "Try the demo",
  runShort: "Demo",
  open: "Open Warg",
};

export const hero = {
  title: "Prove your AI agents are ready for production",
  line: "Warg runs your agents in shadow mode alongside your team and scores every decision against real outcomes, so you automate only the workflows that are ready.",
  primary: { label: "Try the demo", href: "/tasks" },
  secondary: { label: "Contact sales →", href: "/contact?source=demo" },
};

export const integrations = {
  label: "Works with the systems you already use",
};

/** `earlyAccess` says plainly what is not running on a real workspace yet, wherever the copy describes it. */
export type Feature = { id: string; title: string; body: string; link: string; href: string; earlyAccess?: string };

export const features: Feature[] = [
  {
    id: "lastMonth",
    title: "Start with historical data",
    body: "Upload last month's closed cases and get an accuracy report within days. No access to production systems is required.",
    link: "Learn about shadow mode",
    href: "/product/shadow",
  },
  {
    id: "beside",
    title: "Shadow mode on live work",
    body: "Your agent works new cases alongside your team. Every action is captured and never executed, so customers and live systems are never affected.",
    link: "Learn about shadow mode",
    href: "/product/shadow",
  },
  {
    id: "graded",
    title: "Scored against real outcomes",
    body: "Every decision is checked against what actually happened in your systems of record, including refunds that were reversed and claims that were reopened.",
    link: "Learn about scoring",
    href: "/product/grading",
  },
  {
    id: "verdict",
    title: "Audit-ready reports",
    body: "Accuracy by workflow, a statistically sound confidence bound, and a clear go-live recommendation for your risk and compliance teams.",
    link: "Learn about reports",
    href: "/product/reports",
  },
];

/** The features shown as full windows on the landing page, in order: one per part of the product. */
export const featuresShown = ["lastMonth", "beside", "graded", "verdict"];

export const installLine = "npm install @trywarg/sdk";

export const pause = "Evidence your risk team can sign off on";


export const changelogCopy = { title: "Changelog" };

export const cta = {
  title: "See Warg on sample data",
  button: { label: "Try the demo", href: "/tasks" },
  or: "or",
  demo: { label: "book a demo →", href: "/contact?source=demo" },
};

export const footer = {
  /** Where Warg is based, under the brand line. */
  location: "New York, NY",
  columns: [
    {
      title: "Product",
      links: [
        { label: "Shadow mode", href: "/product/shadow" },
        { label: "Scoring", href: "/product/grading" },
        { label: "Readiness", href: "/product/verdicts" },
        { label: "Reports", href: "/product/reports" },
        { label: "Pricing", href: "/pricing" },
      ],
    },
    {
      title: "Resources",
      links: [
        { label: "Docs", href: docsHref },
        { label: "Changelog", href: "/changelog" },
        { label: "Blog", href: "/blog" },
          { label: "Integrations", href: "/integrations" },
        { label: "Templates", href: "/templates" },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "Contact", href: "/contact" },
        { label: "Enterprise", href: "/contact?source=enterprise" },
      ],
    },
  ] as { title: string; links: NavLink[] }[],
  copyright: "© 2026 Warg",
};

/** Accessible descriptions of each mockup (role="img"). */
export const labels = {
  hero: "The Warg app, live: four workflows with their readiness, refund requests reaching its accuracy target, then one case with the team and the agent side by side. You can use it.",
  lastMonth: "Warg importing last month's closed cases for four workflows, each with a first accuracy report, then refund requests ready to automate.",
  beside: "One damage claim handled twice: the team's steps and the agent's captured steps side by side, with the reserve the agent set differing from the real outcome.",
  graded: "Cases that changed after closing: a refund the team issued was reversed, so the team's decision is scored as an error and the agent's as correct.",
  verdict: "Warg's readiness report: which workflows are ready to automate, which are not and what each needs, exported for the risk team to sign.",
  approvals: "Warg suggesting a higher refund limit for the support agent, with its evidence, and Maya Chen raising it in two clicks.",
  agents: "AI agents from different vendors in one list in Warg, under one set of rules, narrowed to the ones being watched.",
  money: "Warg flagging a refund Stripe paid twice, and Leah Novak opening it and marking it explained with a reason.",
  customers: "Dana Whitfield's history in Warg with an overdue promise, and Daniel Okafor approving the goodwill payment waiting for her.",
  slack: "A refund approved from Slack in one click by Maya Chen, then an in-house agent checking an action with one call to Warg's API.",
  audits: "Warg's October report: the summary and its open items, and Priya Raman, the controller, sharing it with an auditor as a read-only link.",
  policies: "Jonah Weiss typing a refund rule as a sentence, adding the steps Warg drafts from it, and publishing the new version.",
  shadow: "Warg's shadow report: what it would have decided, the money it would have held, by agent, exported as a PDF.",
  readOnly: "Priya Raman connecting Decagon, Intercom and Stripe, then Warg replaying 90 days in shadow and showing what it would have decided.",
  vendors: "The Connect agent wizard choosing where an agent runs: Decagon, Sierra, Intercom, Zendesk, Salesforce or a custom API.",
  code: "One line of code checking an action with Warg before the agent takes it.",
  rule: "A refund rule typed as a sentence, turned into three steps, and added to the policy.",
  agentsCard: "Four agents from different vendors with their actions, autonomy and twelve-week trends, one starred to watch.",
  activity: "The admin activity log, with a limit change arriving at the top.",
  notify: "Notifications, with a refund that needs a person arriving and an older one marked read.",
  report: "October's report: the summary fills in, open items fall to zero, and the controller signs it off.",
  authority: "Maya Chen's approval authority: discounts turned on and her limit raised to $5,000.",
  slash: "A Slack command pausing the support agent, recorded by Warg.",
};

export const download = {
  title: "Warg for Mac is coming soon",
  line: "A native app for your workflows, cases and reports. Until then, Warg runs in your browser.",
  open: { label: "Open Warg", href: "/tasks" },
  soon: "Coming soon",
  soonMac: "Mac app coming soon",
  surfacesTitle: "Use Warg where you work",
  surfacesLine: "Readiness for every workflow, on every device.",
  surfaces: [
    { id: "desktop", title: "Desktop", line: "Workflows, cases and reports in a native macOS app, with keyboard shortcuts throughout.", cta: "Download for macOS", soon: true, href: "" },
    { id: "mobile", title: "Mobile", line: "Readiness changes and new reports, as notifications.", cta: "Get the iPhone app", soon: true, href: "" },
    { id: "web", title: "Web", line: "The full product in your browser today. Nothing to install.", cta: "Open Warg", soon: false, href: "/tasks" },
    { id: "slack", title: "Slack", line: "A message in your channel when a workflow's readiness changes.", cta: "Coming soon", soon: true, href: "" },
  ],
};

export const contact = {
  title: "Talk to us.",
  line: "Tell us which workflows you are evaluating for automation. We reply within one business day.",
  fields: { name: "Name", email: "Work email", company: "Company", agents: "Agents you run", message: "Which workflow would you like to evaluate first?" },
  agentsOptions: ["1 to 2", "3 to 10", "More than 10", "Not yet, planning"],
  submit: "Send",
  sending: "Sending",
  thanks: "Thanks. We will reply within one business day.",
  notSent: "This did not go through, and nothing was sent. Please try again in a moment.",
  other: [
    { title: "Try the demo", line: "Four workflows scored on a sample company's data. Nothing to install.", link: "Open the demo", href: "/tasks" },
    { title: "Security review", line: "Questions about data handling, access and compliance for your security team.", link: "Ask our team", href: "/contact?source=security" },
  ],
};

/** "Fits how you work", the four-card section after the features (in the shape of Cursor's "Powerful, yet flexible"). */
export const flexible: { title: string; line: string; cards: { id: string; title: string; line: string; link?: string; doc?: string }[] } = {
  title: "Set it up once.",
  line: "Then let Warg run the way your team already works.",
  cards: [
    { id: "setup", title: "Four steps to running", line: "Each one ticks itself off when you do it.", link: "Quickstart", doc: "quickstart" },
    { id: "health", title: "Know when a connection breaks", line: "What failed, in plain words, and how to fix it.", link: "Connections", doc: "money/systems" },
    { id: "command", title: "Press ⌘K to find anything", line: "From any screen, ⌘K opens search across actions, customers, agents and policies. Ctrl K on Windows." },
    { id: "pause", title: "Stop everything at once", line: "Every agent or one action type, with the reason on record.", link: "Pausing", doc: "agents/pause" },
  ],
};

/**
 * Pricing. The plan names and inclusions describe what Warg does today. Paid plans show "Contact us" until the
 * owner sets prices (DECISIONS.md section 37); add them here.
 */
export const pricing = {
  title: "Pricing",
  monthly: "Monthly",
  yearly: "Yearly",
  plansTitle: "Plans",
  plans: [
    { id: "pilot", name: "Pilot", badge: "Start here", price: { monthly: "Contact us", yearly: "Contact us" }, unit: "", intro: "Includes:", items: ["One workflow, on last month's closed cases", "Every decision scored against real outcomes", "A go-live recommendation your risk team can sign"], cta: { label: "Start a pilot", href: "/contact?source=pilot" }, primary: true },
    { id: "team", name: "Team", price: { monthly: "Contact us", yearly: "Contact us" }, unit: "", intro: "Everything in Pilot, plus:", items: ["Shadow mode on live work", "Readiness for every workflow you test", "Audit-ready reports"], cta: { label: "Contact us", href: "/contact" } },
    { id: "enterprise", name: "Enterprise", price: { monthly: "Custom", yearly: "Custom" }, unit: "", intro: "Everything in Team, plus:", items: ["SAML and SCIM", "Data residency", "A named contact"], cta: { label: "Contact us", href: "/contact" } },
  ],
  note: "Priced per workflow. No per-seat or per-case fees.",
};

/** The download page, in the shape of Cursor's: the app icon, the latest version, a card per platform. */
export const downloadPage = {
  title: "Download Warg",
  line: "Coming soon for macOS, Windows and Linux. Warg runs in your browser today.",
  open: { label: "Open Warg", href: "/tasks" },
  version: "1.0",
  versionBadge: "Coming soon",
  platforms: [
    { id: "macos", name: "macOS", rows: ["Mac (Apple silicon)", "Mac (Intel)", "Mac Universal"] },
    { id: "windows", name: "Windows", rows: ["Windows (x64)", "Windows (ARM64)"] },
    { id: "linux", name: "Linux", rows: ["Linux .deb (x64)", "Linux .deb (ARM64)", "Linux AppImage (x64)"] },
  ],
  soon: "Soon",
  today: { title: "Use Warg today", items: [{ name: "Web", line: "The full product, in your browser.", href: "/tasks", cta: "Open Warg" }] },
  notes: { label: "See what's new", href: "/changelog" },
};

export const footerLine = "Automate with evidence";
