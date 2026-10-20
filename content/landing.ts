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
    rows: 7,
    menu: [
      { label: "Approvals", href: "/product/approvals" },
      { label: "Agents", href: "/product/agents" },
      { label: "Customers", href: "/product/customers" },
      { label: "Audits", href: "/product/audits" },
      { label: "Policies", href: "/product/policies" },
      { label: "Slack app", href: "/product/slack" },
      { label: "Developer API", href: "/docs/api" },
    ],
  },
  { label: "Customers", href: "/customers" },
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
    "Warg approves, checks and records every action your AI agents take, across Decagon, Sierra, Intercom Fin and your own agents. Run a free audit on your own data.",
};

export const header = {
  signIn: "Sign in",
  demo: "Book a demo",
  audit: "Run free audit",
  open: "Open Warg",
};

export const hero = {
  title: "Warg is the control layer for every AI agent your company runs.",
  primary: { label: "Run a free audit", href: "/sign-up?source=hero" },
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
    link: "Learn about money audits",
    href: "/product/audits",
  },
  {
    id: "customers",
    title: "Every customer, every promise.",
    body: "One history for each customer across every agent and channel, with every promise tracked until it is kept.",
    link: "Learn about customers",
    href: "/product/customers",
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
    title: "Audits that write themselves.",
    body: "Every month Warg assembles a signed report of every action, check and decision, ready for finance and your auditors.",
    link: "Learn about audits",
    href: "/product/audits",
  },
];

export const installLine = "npm install @warg/sdk";

export const pause = "The record for everything your agents do.";

export const buy = {
  title: "Built for how you buy",
  cards: [
    { id: "read-only", title: "Start read-only", line: "Connect Stripe and your helpdesk. Get your first report in ten minutes.", link: "Run a free audit", href: "/sign-up?source=buy" },
    { id: "vendors", title: "Works with every vendor", line: "One record across Decagon, Sierra, Intercom Fin and your own agents.", link: "See integrations", href: "/product/agents" },
    { id: "code", title: "One call from your code", line: "Check any action before your agent takes it.", link: "Read the docs", href: "/docs" },
  ],
};

export const team = { line: "Warg is built by engineers and economists in New York.", link: "Join us", href: "/careers" };

export const cta = {
  title: "Run your free audit.",
  button: { label: "Run free audit", href: "/sign-up?source=footer-cta" },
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
        { label: "Customers", href: "/product/customers" },
        { label: "Audits", href: "/product/audits" },
        { label: "Policies", href: "/product/policies" },
        { label: "Slack app", href: "/product/slack" },
        { label: "Developer API", href: "/docs/api" },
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
  hero: "Warg reviewing three AI agent actions: a $240 refund approved by a reviewer, a $60 store credit approved automatically, and a duplicate $1,200 refund blocked.",
  approvals: "Warg suggesting a higher auto-approve limit after 38 approvals, and a reviewer accepting it.",
  agents: "Four AI agents from different vendors reporting to Warg, with their actions arriving in one live feed.",
  money: "Warg matching October refunds against Stripe and catching an $84 refund that was paid twice.",
  customers: "One customer's history across three agents, with an overdue promise caught and sent to a support lead.",
  slack: "A refund approved from Slack in one click, then an in-house agent checking an action with one call to Warg's API.",
  audits: "Warg assembling the October report from money, customer and decision checks, and a reviewer signing it.",
  readOnly: "Warg connecting Stripe and a helpdesk, reading 90 days of refunds, and the first report ready.",
  vendors: "A vendor picker cycling through Decagon, Sierra, Intercom Fin, Zendesk AI and an agent built in-house.",
  code: "One line of code checking an action with Warg before the agent takes it.",
};
