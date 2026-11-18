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
      { label: "Shadow", href: "/product/shadow" },
      { label: "Grading", href: "/product/grading" },
      { label: "Verdicts", href: "/product/verdicts" },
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
      { label: "Task packs", href: "/templates" },
    ],
  },
];

export const header = {
  signIn: "Sign in",
  signUp: "Sign up",
  contact: "Contact",
  run: "Run Warg in your browser",
  runShort: "Run Warg",
  open: "Open Warg",
};

export const hero = {
  title: "Know which work AI can take over.",
  line: "Warg runs AI on your real cases, beside your team, and tells you which tasks it gets right 99% of the time.",
  primary: { label: "Run Warg in your browser", href: "/tasks" },
  secondary: { label: "Book a demo →", href: "/contact?source=demo" },
};

export const integrations = {
  label: "Reads cases and outcomes from the systems you already run",
};

/** `earlyAccess` says plainly what is not running on a real workspace yet, wherever the copy describes it. */
export type Feature = { id: string; title: string; body: string; link: string; href: string; earlyAccess?: string };

export const features: Feature[] = [
  {
    id: "lastMonth",
    title: "Start with last month.",
    body: "Warg runs your AI on last month's closed cases, whose outcomes are already known, and returns a first verdict in days. No live system is touched.",
    link: "Learn about shadow testing",
    href: "/product/shadow",
  },
  {
    id: "beside",
    title: "Beside your team.",
    body: "The AI works each real case alongside the people who do it today. Its actions are captured and answered, and never sent.",
    link: "Learn about shadow testing",
    href: "/product/shadow",
  },
  {
    id: "graded",
    title: "Graded by what happened.",
    body: "Not by a test set or the team's opinion. A reversed refund or a reopened claim counts against whichever side got it wrong.",
    link: "Learn about grading",
    href: "/product/grading",
  },
  {
    id: "verdict",
    title: "A verdict you can sign.",
    body: "For each task: how often the AI was right, the lowest rate the evidence supports, and go or not yet. Your risk team signs it.",
    link: "Learn about verdicts",
    href: "/product/verdicts",
  },
];

/** The features shown as full windows on the landing page, in order: one per part of the product. */
export const featuresShown = ["lastMonth", "beside", "graded", "verdict"];

export const installLine = "npm install @trywarg/sdk";

export const pause = "Proven on your work, not on a demo.";


export const changelogCopy = { title: "Changelog" };

export const cta = {
  title: "Run Warg in your browser.",
  button: { label: "Open Warg", href: "/tasks" },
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
        { label: "Shadow", href: "/product/shadow" },
        { label: "Grading", href: "/product/grading" },
        { label: "Verdicts", href: "/product/verdicts" },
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
        { label: "Task packs", href: "/templates" },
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
  hero: "The Warg app, live: four tasks with their verdicts, the refund task clearing its bar on graded cases, then one case with the team and the AI side by side. You can use it.",
  lastMonth: "Warg's past cases: last month's closed cases imported for four tasks, each with a first verdict, then the refund task at go.",
  beside: "One damage claim handled twice: the team's steps and the AI's captured steps side by side, with the reserve the AI set differing from what really happened.",
  graded: "Cases changed after closing: a refund the team issued was reversed, so the team's answer is graded wrong and the AI's right.",
  verdict: "Warg's report: which tasks are ready to hand over, which are not yet and what each would take, and the export a risk team signs.",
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
  title: "Warg for Mac is coming soon.",
  line: "A native app for approvals, the record and your agents. Until it ships, Warg runs in your browser and in Slack.",
  open: { label: "Open Warg in your browser", href: "/tasks" },
  soon: "Coming soon",
  soonMac: "Mac app coming soon",
  surfacesTitle: "Use Warg everywhere you decide",
  surfacesLine: "One record of the money your agents move, on every surface.",
  surfaces: [
    { id: "desktop", title: "Desktop", line: "The queue, the record and your agents in a native app for macOS, with keyboard shortcuts for every decision.", cta: "Download for macOS", soon: true, href: "" },
    { id: "mobile", title: "Mobile", line: "Approve or reject from a notification, with the agent's case and the policy that held it.", cta: "Get the iPhone app", soon: true, href: "" },
    { id: "web", title: "Web", line: "Everything Warg does, in your browser today. Nothing to install.", cta: "Open Warg", soon: false, href: "/tasks" },
    { id: "slack", title: "Slack", line: "Decide in the thread where your team already works. Every decision lands on the record.", cta: "Connect Slack", soon: false, href: "/settings/integrations" },
  ],
};

export const contact = {
  title: "Talk to us.",
  line: "Tell us which work you would like AI to take over. We reply within one business day.",
  fields: { name: "Name", email: "Work email", company: "Company", agents: "Agents you run", message: "Which task would you like to test first?" },
  agentsOptions: ["1 to 2", "3 to 10", "More than 10", "Not yet, planning"],
  submit: "Send",
  sending: "Sending",
  thanks: "Thanks. We will reply within one business day.",
  notSent: "This did not go through, and nothing was sent. Please try again in a moment.",
  other: [
    { title: "Run Warg in your browser", line: "Four tasks graded on a sample company's real-shaped cases. Nothing to install.", link: "Open Warg", href: "/tasks" },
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
    { id: "pilot", name: "Pilot", badge: "Start here", price: { monthly: "Contact us", yearly: "Contact us" }, unit: "", intro: "Includes:", items: ["One task, on last month's closed cases", "Every case graded by what really happened", "A first verdict your risk team can sign"], cta: { label: "Start a pilot", href: "/contact?source=pilot" }, primary: true },
    { id: "team", name: "Team", price: { monthly: "Contact us", yearly: "Contact us" }, unit: "", intro: "Everything in Pilot, plus:", items: ["Live cases in shadow, beside your team", "A verdict for every task you test", "Reports to sign, for every task"], cta: { label: "Contact us", href: "/contact" } },
    { id: "enterprise", name: "Enterprise", price: { monthly: "Custom", yearly: "Custom" }, unit: "", intro: "Everything in Team, plus:", items: ["SAML and SCIM", "Data residency", "A named contact"], cta: { label: "Contact us", href: "/contact" } },
  ],
  note: "Priced per task tested. Cases, people and agents are never counted.",
};

/** The download page, in the shape of Cursor's: the app icon, the latest version, a card per platform. */
export const downloadPage = {
  title: "Download Warg",
  line: "Coming soon for macOS, Windows and Linux. Warg runs in your browser today.",
  open: { label: "Open Warg in your browser", href: "/tasks" },
  version: "1.0",
  versionBadge: "Coming soon",
  platforms: [
    { id: "macos", name: "macOS", rows: ["Mac (Apple silicon)", "Mac (Intel)", "Mac Universal"] },
    { id: "windows", name: "Windows", rows: ["Windows (x64)", "Windows (ARM64)"] },
    { id: "linux", name: "Linux", rows: ["Linux .deb (x64)", "Linux .deb (ARM64)", "Linux AppImage (x64)"] },
  ],
  soon: "Soon",
  today: { title: "Use Warg today", items: [{ name: "Web", line: "Everything Warg does, in your browser.", href: "/tasks", cta: "Open Warg" }, { name: "Slack", line: "Approve from the thread where your team works.", href: "/settings/integrations", cta: "Connect Slack" }] },
  notes: { label: "See what's new", href: "/changelog" },
};

export const footerLine = "Hand over the work that is ready. Keep the rest.";
