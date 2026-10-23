/**
 * The shape of Warg's documentation: tabs, groups and pages. Written pages come from content/docs.ts; every other
 * page is a draft with its planned sections, so the full structure is in place while the details are decided.
 * Integration pages are generated from content/integrations.ts.
 */
import type { Block } from "@/components/landing/prose";
import { written, type DocPage as WrittenPage } from "./docs";
import { integrations } from "./integrations";

export type DocEntry = {
  /** Path under the docs root: "" is the home page, "api/checks" is /api/checks. */
  slug: string;
  title: string;
  description: string;
  blocks: Block[];
  /** A page still being written: its planned sections are shown as a frame. */
  draft?: boolean;
  /** For API pages: the method and path the page documents. */
  endpoint?: { method: "GET" | "POST" | "PATCH" | "DELETE"; path: string };
};
export type DocGroup = { title: string; pages: DocEntry[] };
export type DocTab = { id: string; label: string; groups: DocGroup[] };

const w = (slug: string): DocEntry => {
  const p = written.find((x: WrittenPage) => x.slug === slug);
  if (!p) throw new Error(`No written docs page "${slug}"`);
  return { slug: p.slug, title: p.title, description: p.description, blocks: p.blocks };
};

/** A page being written: its sections, each marked as to come. */
const draft = (slug: string, title: string, description: string, sections: string[], endpoint?: DocEntry["endpoint"]): DocEntry => ({
  slug,
  title,
  description,
  draft: true,
  endpoint,
  blocks: sections.flatMap((h): Block[] => [{ h2: h }, { p: "This section is being written." }]),
});

const integrationPages: DocEntry[] = integrations.map((i) => ({
  slug: `integrations/${i.slug}`,
  title: i.name,
  description: i.description,
  blocks: [
    { p: i.sub },
    ...("still" in i.shot ? [{ still: i.shot.still, label: i.shot.label, tone: i.tone } as Block] : []),
    { h2: i.kind === "sdk" ? "What your agent sends" : `What Warg reads from ${i.name}` },
    { list: i.reads },
    { h2: i.acts.heading },
    { list: i.acts.items },
    { h2: "Set it up" },
    { steps: i.setup.map((s, n) => ({ title: `Step ${n + 1}`, body: s })) },
  ],
}));

export const docTabs: DocTab[] = [
  {
    id: "guides",
    label: "Guides",
    groups: [
      { title: "Get started", pages: [w(""), w("quickstart"), w("how-warg-works"), draft("concepts", "Core concepts", "Actions, decisions, limits, approval authority, policies and the record, and how they fit together.", ["Actions", "Decisions", "Limits", "Approval authority", "Policies", "The record"])] },
      {
        title: "Agents",
        pages: [
          draft("agents/connect", "Connect an agent", "Connect an agent from any vendor, or one you built, and choose what Warg decides for it.", ["Choose where it runs", "Authorize Warg", "Choose actions", "Set limits", "Review and connect"]),
          w("agents-and-limits"),
          draft("agents/limit-suggestions", "Limit suggestions", "How Warg suggests a higher limit from the record, and what a person sees before accepting it.", ["When a suggestion appears", "The evidence", "Accepting or dismissing"]),
          draft("agents/model-changes", "Model changes", "What happens when a vendor changes the model behind an agent.", ["How Warg detects a change", "Tightened limits", "Earning limits back"]),
          w("shadow-mode"),
          draft("agents/pause", "Pause and incident mode", "Stop one agent or every agent at once, and resume safely.", ["Pause one agent", "Pause every agent", "What happens to waiting actions", "Resuming"]),
        ],
      },
      {
        title: "Approvals",
        pages: [
          w("approvals"),
          w("approval-authority"),
          draft("approvals/ask", "Ask the agent", "Ask the agent a question from an approval, and decide with its answer on the case.", ["Asking", "How the answer is recorded"]),
          draft("approvals/similar", "Similar decisions", "See how the same kind of case was decided, and decide a group at once.", ["How similar cases are found", "Approve similar"]),
          draft("approvals/delegation", "Delegation", "Hand your approvals to someone else while you are away.", ["Delegating", "What the delegate can approve", "Ending a delegation"]),
          w("notifications-and-slack"),
        ],
      },
      {
        title: "Policies",
        pages: [
          w("policies"),
          draft("policies/steps", "Steps and outcomes", "Conditions, outcomes and order: how a policy decides.", ["Conditions", "Outcomes", "Order and tiers", "Warnings"]),
          draft("policies/customer-checks", "Customer checks", "Policies about what agents say to customers.", ["Required wording", "Forbidden statements", "Flag or stop"]),
          draft("policies/impact", "Test and impact", "See what a draft would have done before you publish it.", ["Impact on the last 30 days", "Testing a single action"]),
          draft("policies/versions", "Versions", "Every version of a policy, and what changed.", ["Publishing", "Re-checking waiting actions", "Comparing versions"]),
          draft("policies/templates", "Templates", "Start from a policy Warg already runs.", ["Using a template", "Available templates"]),
        ],
      },
      {
        title: "Money",
        pages: [
          w("money-checks"),
          draft("money/exceptions", "Exceptions", "Assign, explain and close a payment that did not match.", ["Assigning", "Explaining", "On the report"]),
          draft("money/evidence-packs", "Evidence packs", "One PDF per exception for finance and auditors.", ["What is in a pack", "Downloading"]),
          draft("money/systems", "Systems of record", "Connect Stripe, Shopify, NetSuite and your bank.", ["Connecting a system", "What Warg reads", "Health"]),
        ],
      },
      {
        title: "Customers",
        pages: [
          w("customers"),
          draft("customers/promises", "Promises", "Commitments agents make to customers, tracked until kept.", ["How promises are recorded", "Overdue promises"]),
          draft("customers/privacy", "Personal data and privacy", "Every read of personal data on the record, and answering privacy requests.", ["Data access", "Unlinked reads", "Privacy exports"]),
        ],
      },
      {
        title: "Audits",
        pages: [
          w("reports"),
          draft("audits/auditor-links", "Auditor links", "Read-only access to one month for an auditor.", ["Creating a link", "The view log", "Revoking"]),
          draft("audits/controls", "Controls", "Map Warg's checks to your control framework.", ["Control mapping", "Evidence by control"]),
          draft("audits/activity", "Activity log", "Every change people make to Warg itself.", ["What is logged", "Exporting"]),
        ],
      },
      {
        title: "Administration",
        pages: [
          draft("admin/workspace", "Workspace", "Name, timezone, currency and approval timeouts.", ["General settings", "Approval timeouts"]),
          draft("admin/team", "Team and roles", "Who can do what in Warg.", ["Inviting people", "Roles", "Removing access"]),
          draft("admin/security", "Security", "Sign-in, access and how Warg protects your data.", ["Single sign-on", "Sessions", "Encryption", "Sub-processors"]),
          draft("admin/data-retention", "Data retention", "How long Warg keeps each kind of record.", ["Retention periods", "Deletion requests"]),
          draft("admin/billing", "Billing", "Plans, usage and invoices.", ["Plans", "Invoices"]),
        ],
      },
      { title: "Reference", pages: [w("glossary"), w("faq")] },
    ],
  },
  {
    id: "api",
    label: "API reference",
    groups: [
      {
        title: "Overview",
        pages: [
          draft("api", "API reference", "Warg's HTTP API: authenticate, check actions, and read the record.", ["Base URL", "Requests and responses", "Versioning"]),
          draft("api/authentication", "Authentication", "Workspace API keys, scopes and rotation.", ["API keys", "Scopes", "Rotating a key"]),
          draft("api/errors", "Errors", "Error codes and what to do about each.", ["Error format", "Codes"]),
          draft("api/idempotency", "Idempotency", "Retry safely with an idempotency key.", ["Sending a key", "How long keys last"]),
          draft("api/pagination", "Pagination", "Cursor-based lists.", ["Cursors", "Page size"]),
          draft("api/rate-limits", "Rate limits", "Limits per key and what happens above them.", ["Limits", "Retry-After"]),
        ],
      },
      {
        title: "Resources",
        pages: [
          w("api/checks"),
          draft("api/actions", "Actions", "Read the actions agents proposed.", ["The action object", "List actions", "Retrieve an action"], { method: "GET", path: "/v1/actions" }),
          draft("api/decisions", "Decisions", "Read decisions and who made them.", ["The decision object", "List decisions", "Retrieve a decision"], { method: "GET", path: "/v1/decisions" }),
          draft("api/agents", "Agents", "Agents, their limits and their status.", ["The agent object", "List agents", "Update limits", "Pause an agent"], { method: "GET", path: "/v1/agents" }),
          draft("api/policies", "Policies", "Policies, versions and steps.", ["The policy object", "List policies", "Retrieve a version"], { method: "GET", path: "/v1/policies" }),
          draft("api/customers", "Customers", "A customer's history, promises and data access.", ["The customer object", "Retrieve a customer", "Export history"], { method: "GET", path: "/v1/customers/{id}" }),
          draft("api/reconciliations", "Reconciliations", "Money checks and their results.", ["The reconciliation object", "List reconciliations", "Explain an exception"], { method: "GET", path: "/v1/reconciliations" }),
          draft("api/reports", "Reports", "Monthly reports and sign-off.", ["The report object", "Retrieve a report", "Download as PDF"], { method: "GET", path: "/v1/reports/{period}" }),
        ],
      },
      {
        title: "Webhooks",
        pages: [
          draft("api/webhooks", "Webhooks", "Hear about decisions and exceptions as they happen.", ["Endpoints", "Retries", "Testing"]),
          draft("api/webhooks/events", "Event types", "Every event Warg can send.", ["decision.made", "action.waiting", "reconciliation.exception", "report.signed"]),
          draft("api/webhooks/signatures", "Signatures", "Verify that an event came from Warg.", ["The signature header", "Verifying"]),
        ],
      },
    ],
  },
  {
    id: "sdks",
    label: "SDKs",
    groups: [
      {
        title: "Libraries",
        pages: [
          w("sdks"),
          draft("sdks/python", "Python SDK", "Check actions from agents written in Python.", ["Install", "Check before acting", "Async"]),
          draft("sdks/go", "Go SDK", "Check actions from agents written in Go.", ["Install", "Check before acting"]),
        ],
      },
      {
        title: "Tools",
        pages: [
          draft("sdks/cli", "CLI", "Test policies and send test actions from your terminal.", ["Install", "Send a test action", "Run a policy test"]),
          draft("sdks/mcp", "MCP server", "Give an agent Warg as a tool it must call before acting.", ["Install", "Configure", "Tools it exposes"]),
        ],
      },
    ],
  },
  {
    id: "integrations",
    label: "Integrations",
    groups: [
      {
        title: "Overview",
        pages: [
          {
            slug: "integrations",
            title: "Integrations",
            description: "The agent platforms, payment systems and tools Warg works with, and what it reads from each.",
            blocks: [{ cards: integrations.map((i) => ({ title: i.name, body: i.seoTitle, href: `/docs/integrations/${i.slug}` })) }],
          },
        ],
      },
      { title: "Agent platforms", pages: integrationPages.filter((p) => integrations.find((i) => `integrations/${i.slug}` === p.slug)?.kind === "agent") },
      { title: "Where money moves", pages: integrationPages.filter((p) => integrations.find((i) => `integrations/${i.slug}` === p.slug)?.kind === "system") },
      { title: "Where your team works", pages: integrationPages.filter((p) => ["chat", "sdk"].includes(integrations.find((i) => `integrations/${i.slug}` === p.slug)?.kind ?? "")) },
    ],
  },
];

export const allDocs = docTabs.flatMap((t) => t.groups.flatMap((g) => g.pages.map((p) => ({ ...p, tab: t.id, group: g.title }))));
export const findDoc = (slug: string) => allDocs.find((d) => d.slug === slug);
export const tabOf = (slug: string) => docTabs.find((t) => t.groups.some((g) => g.pages.some((p) => p.slug === slug)))!;
