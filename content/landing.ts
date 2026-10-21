/**
 * Every visible string on the landing page (docs/landing/06-COPY.md). Components import from here;
 * nothing is typed into a component. Figures shown inside the product windows live in lib/mock/landing.ts.
 */

export type NavLink = { label: string; href: string; external?: boolean };
export type NavItem = { label: string; href: string; menu?: NavLink[]; rows?: number };

export const NAV: NavItem[] = [
  {
    label: "Product",
    href: "/product",
    rows: 9,
    menu: [
      { label: "Approvals", href: "/product/approvals" },
      { label: "Agents", href: "/product/agents" },
      { label: "Policies", href: "/product/policies" },
      { label: "Customers", href: "/product/customers" },
      { label: "Money checks", href: "/product/money" },
      { label: "Reports", href: "/product/reports" },
      { label: "Shadow mode", href: "/product/shadow" },
      { label: "Slack app", href: "/product/slack" },
      { label: "Developer API", href: "/docs/api" },
    ],
  },
  { label: "Enterprise", href: "/contact" },
  { label: "Pricing", href: "/pricing" },
  {
    label: "Resources",
    href: "/docs",
    rows: 3,
    menu: [
      { label: "Docs", href: "/docs" },
      { label: "Changelog", href: "/changelog" },
      { label: "Blog", href: "/blog" },
      { label: "Security", href: "/security" },
      { label: "Careers", href: "/careers" },
      { label: "Contact", href: "/contact" },
    ],
  },
];

export const meta = {
  title: "Warg · The control layer for your AI agents",
  description:
    "Warg approves, checks and records every action your AI agents take, across Decagon, Sierra, Intercom Fin and your own agents. Run it in shadow on your own data, free.",
};

export const header = {
  signIn: "Sign in",
  signUp: "Sign up",
  contact: "Contact",
  download: "Download",
  open: "Open Warg",
};

export const hero = {
  title: "Warg is the control layer for every AI agent your company runs.",
  primary: { label: "Run Warg in shadow", href: "/sign-up?source=hero" },
  secondary: { label: "Book a demo →", href: "/demo" },
};

export const integrations = {
  label: "Works with the agents and systems you already run",
};

export type Feature = { id: string; title: string; body: string; link: string; href: string };

export const features: Feature[] = [
  {
    id: "approvals",
    title: "Approvals that learn.",
    body: "Warg sends each risky action to the right person with the whole case, then learns which ones are safe to let through.",
    link: "Learn about approvals",
    href: "/product/approvals",
  },
  {
    id: "policies",
    title: "Rules in plain English.",
    body: "Write a policy as a sentence. Warg turns it into steps and shows what it would have done last month before you publish.",
    link: "Learn about policies",
    href: "/product/policies",
  },
  {
    id: "agents",
    title: "Every agent, one place.",
    body: "Decagon, Sierra, Intercom Fin and the agents you build yourself report to one place and follow one set of rules.",
    link: "Learn about agents",
    href: "/product/agents",
  },
  {
    id: "money",
    title: "Money that matches.",
    body: "Every refund and credit your agents issue is matched against Stripe, Shopify and your bank, so a mistake shows up the same day, not at month end.",
    link: "Learn about money checks",
    href: "/product/money",
  },
  {
    id: "customers",
    title: "Every customer, every promise.",
    body: "One history for each customer across every agent and channel, with every promise tracked until it is kept.",
    link: "Learn about customers",
    href: "/product/customers",
  },
  {
    id: "shadow",
    title: "Try it on last month first.",
    body: "Shadow mode replays a month of your agents' actions without acting, so you see every decision Warg would make before you turn it on.",
    link: "Learn about shadow mode",
    href: "/product/shadow",
  },
  {
    id: "slack",
    title: "In Slack and in your code.",
    body: "Approve from Slack in one click. Add one call before any action your own agents take.",
    link: "Learn about the Slack app and API",
    href: "/product/slack",
  },
  {
    id: "audits",
    title: "Month-end, already written.",
    body: "Every month Warg assembles a signed report of every action, check and decision your agents made, ready for finance and the board.",
    link: "Learn about reports",
    href: "/product/reports",
  },
];

/** The features shown as full windows on the landing page, in order. The rest live in the card section. */
export const featuresShown = ["approvals", "policies", "money", "customers", "slack"];

export const installLine = "npm install @warg/sdk";

export const pause = "The record for everything your agents do.";

export const buy = {
  title: "Built for how you buy",
  cards: [
    { id: "read-only", title: "Start in shadow", line: "Connect your agents and Stripe. Warg watches without acting and shows what it would decide.", link: "Run Warg in shadow", href: "/sign-up?source=buy" },
    { id: "vendors", title: "Works with every vendor", line: "One record across Decagon, Sierra, Intercom Fin and your own agents.", link: "See integrations", href: "/product/agents" },
    { id: "code", title: "One call from your code", line: "Check any action before your agent takes it.", link: "Read the docs", href: "/docs" },
  ],
};

export const team = { line: "Warg is built by engineers and economists in New York.", link: "Join us", href: "/careers" };

export const changelogCopy = { title: "Changelog", link: "See what's new in Warg", href: "/changelog" };

export const cta = {
  title: "Run Warg in shadow.",
  button: { label: "Start in shadow", href: "/sign-up?source=footer-cta" },
  or: "or",
  demo: { label: "book a demo →", href: "/demo" },
};

export const footer = {
  columns: [
    {
      title: "Product",
      links: [
        { label: "Approvals", href: "/product/approvals" },
        { label: "Agents", href: "/product/agents" },
        { label: "Policies", href: "/product/policies" },
        { label: "Customers", href: "/product/customers" },
        { label: "Money checks", href: "/product/money" },
        { label: "Reports", href: "/product/reports" },
        { label: "Shadow mode", href: "/product/shadow" },
        { label: "Slack app", href: "/product/slack" },
        { label: "Pricing", href: "/pricing" },
      ],
    },
    {
      title: "Resources",
      links: [
        { label: "Docs", href: "/docs" },
        { label: "Changelog", href: "/changelog" },
        { label: "Blog", href: "/blog" },
        { label: "Security", href: "/security" },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "About", href: "/about" },
        { label: "Careers", href: "/careers" },
        { label: "Contact", href: "/contact" },
      ],
    },
    {
      title: "Legal",
      links: [
        { label: "Privacy", href: "/privacy" },
        { label: "Terms", href: "/terms" },
        { label: "Data processing", href: "/dpa" },
      ],
    },
  ] as { title: string; links: NavLink[] }[],
  copyright: "© 2026 Warg",
};

/** Accessible descriptions of each mockup (role="img"). */
export const labels = {
  hero: "The Warg app, live: the approvals queue, decisions, customers and agents. You can use it.",
  approvals: "Warg reading 38 past approvals, suggesting a higher auto-approve limit, and Marcus Chen accepting it as the monthly forecast drops.",
  agents: "Four AI agents from different vendors reporting to Warg, with their actions arriving in one live feed.",
  money: "Warg flagging a refund Stripe paid twice, and Daniel Okafor opening it and marking it explained with a reason.",
  customers: "Dana Whitfield's history in Warg with an overdue promise, and Marcus Chen approving the goodwill payment waiting for her.",
  slack: "A refund approved from Slack in one click by Maya Chen, then an in-house agent checking an action with one call to Warg's API.",
  audits: "Warg assembling the October report from money, customer and decision checks, and Leah Novak, the controller, signing it.",
  policies: "Priya Raman typing a refund rule as a sentence, adding the steps Warg drafts from it, and publishing the new version.",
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
  open: { label: "Open Warg in your browser", href: "/approvals" },
  soon: "Coming soon",
  soonMac: "Mac app coming soon",
  surfacesTitle: "Use Warg everywhere you decide",
  surfacesLine: "One record for every agent action, on every surface.",
  surfaces: [
    { id: "desktop", title: "Desktop", line: "The queue, the record and your agents in a native app for macOS, with keyboard shortcuts for every decision.", cta: "Download for macOS", soon: true, href: "" },
    { id: "mobile", title: "Mobile", line: "Approve or reject from a notification, with the agent's case and the policy that held it.", cta: "Get the iPhone app", soon: true, href: "" },
    { id: "web", title: "Web", line: "Everything Warg does, in your browser today. Nothing to install.", cta: "Open Warg", soon: false, href: "/approvals" },
    { id: "slack", title: "Slack", line: "Decide in the thread where your team already works. Every decision lands on the record.", cta: "Connect Slack", soon: false, href: "/settings/integrations" },
  ],
};

export const contact = {
  title: "Talk to us.",
  line: "Tell us about the agents you run and what they are allowed to do. We reply within one business day.",
  fields: { name: "Name", email: "Work email", company: "Company", agents: "Agents you run", message: "What would you like Warg to control?" },
  agentsOptions: ["1 to 2", "3 to 10", "More than 10", "Not yet, planning"],
  submit: "Send",
  thanks: "Thanks. We will reply within one business day.",
  other: [
    { title: "Run Warg in shadow", line: "Connect your agents and see what Warg would have decided on your last 90 days.", link: "Start in shadow", href: "/sign-up?source=contact" },
    { title: "Security review", line: "Questions about data handling, access and compliance for your security team.", link: "Read about security", href: "/security" },
  ],
};

/** "Fits how you work", the four-card section after the features (in the shape of Cursor's "Powerful, yet flexible"). */
export const flexible = {
  title: "Set it up once.",
  line: "Then let Warg run the way your team already works.",
  cards: [
{ id: "agents", title: "Every agent, one place", line: "Decagon, Sierra and the agents you build, with their autonomy and limits side by side.", link: "Learn about agents", href: "/product/agents" },
    { id: "shadow", title: "Try it on last month first", line: "Warg replays your agents' recent actions without acting, so you see every decision before you turn it on.", link: "Learn about shadow mode", href: "/product/shadow" },
    { id: "authority", title: "Approval authority", line: "Decide who can approve which actions, and up to how much.", link: "Learn about approvals", href: "/product/approvals" },
    { id: "notify", title: "Never miss a decision", line: "The right person hears when an action needs them, and before it times out.", link: "Learn about notifications", href: "/product/approvals" },
    { id: "report", title: "Month-end, already written", line: "Every check runs on its own. People review only the exceptions, then sign.", link: "Learn about reports", href: "/product/reports" },
    { id: "activity", title: "A record of every change", line: "Every change people make to Warg itself: who, when, what changed and from where.", link: "Learn about security", href: "/security" },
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
    { id: "shadow", name: "Shadow", price: { monthly: "Free", yearly: "Free" }, unit: "", intro: "Includes:", items: ["Connect your agents read-only", "Replay 90 days without acting", "Your shadow report"], cta: { label: "Start in shadow", href: "/sign-up?source=pricing" } },
    { id: "team", name: "Team", badge: "Recommended", price: { monthly: "Contact us", yearly: "Contact us" }, unit: "", intro: "Everything in Shadow, plus:", items: ["Approvals in Warg, Slack and email", "Policies with a 30 day forecast", "Money and customer checks", "Monthly signed report"], cta: { label: "Contact us", href: "/contact" }, primary: true },
    { id: "business", name: "Business", price: { monthly: "Contact us", yearly: "Contact us" }, unit: "", intro: "Everything in Team, plus:", items: ["Approval authority by amount", "Admin activity log", "Developer API and webhooks"], cta: { label: "Contact us", href: "/contact" } },
    { id: "enterprise", name: "Enterprise", price: { monthly: "Custom", yearly: "Custom" }, unit: "", intro: "Everything in Business, plus:", items: ["SAML and SCIM", "Data residency", "Custom controls and evidence packs", "A named contact"], cta: { label: "Contact us", href: "/contact" } },
  ],
  note: "Agents, actions and customers are never counted. You pay for the people who approve.",
};

/** The download page, in the shape of Cursor's: the app icon, the latest version, a card per platform. */
export const downloadPage = {
  title: "Download Warg",
  line: "Coming soon for macOS, Windows and Linux. Warg runs in your browser today.",
  open: { label: "Open Warg in your browser", href: "/approvals" },
  version: "1.0",
  versionBadge: "Coming soon",
  platforms: [
    { id: "macos", name: "macOS", rows: ["Mac (Apple silicon)", "Mac (Intel)", "Mac Universal"] },
    { id: "windows", name: "Windows", rows: ["Windows (x64)", "Windows (ARM64)"] },
    { id: "linux", name: "Linux", rows: ["Linux .deb (x64)", "Linux .deb (ARM64)", "Linux AppImage (x64)"] },
  ],
  soon: "Soon",
  today: { title: "Use Warg today", items: [{ name: "Web", line: "Everything Warg does, in your browser.", href: "/approvals", cta: "Open Warg" }, { name: "Slack", line: "Approve from the thread where your team works.", href: "/settings/integrations", cta: "Connect Slack" }] },
  notes: { label: "See what's new", href: "/changelog" },
};

export const footerLine = "Every action your agents take, on the record.";
