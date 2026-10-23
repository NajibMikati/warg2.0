/**
 * The shape of Warg's documentation: tabs, groups and pages. Written pages come from content/docs.ts; every other
 * page is a draft with its planned sections, so the full structure is in place while the details are decided.
 * Integration pages are generated from content/integrations.ts.
 */
import type { Block } from "@/components/landing/prose";
import { written, type DocPage as WrittenPage } from "./docs";
import { errorCodes, resourceBlocks, resources, webhookEvents } from "./api-spec";
import { guides } from "./docs-guides";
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

const page = (slug: string, title: string, description: string, blocks: Block[]): DocEntry => ({ slug, title, description, blocks });

/** A page being written: its sections, each marked as to come. */
const draft = (slug: string, title: string, description: string, sections: string[], endpoint?: DocEntry["endpoint"]): DocEntry =>
  guides[slug] ? { slug, title, description: guides[slug]!.description, blocks: guides[slug]!.blocks, endpoint } : {
  slug,
  title,
  description,
  draft: true,
  endpoint,
  blocks: sections.flatMap((h): Block[] => [{ h2: h }, { p: "This section is being written." }]),
  };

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
          page("api", "API reference", "Warg's HTTP API: check actions before agents take them, and read the record.", [
            { p: "The API is organized around resources, accepts JSON, returns JSON, and uses standard HTTP verbs and status codes. Every request is made with a workspace API key." },
            { note: "The API is in preview. Shapes may change before general availability; breaking changes will ship under a new version." },
            { h2: "Base URL" },
            { code: "https://api.trywarg.com", title: "Base URL" },
            { h2: "Your first call" },
            { tabs: [{ label: "cURL", code: 'curl -X POST https://api.trywarg.com/v1/checks \\\n  -H "Authorization: Bearer $WARG_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d \'{"agent":"agt_sales","action":"discount","amount":1680000}\'' }, { label: "TypeScript", code: 'const result = await warg.check({ agent: "agt_sales", action: "discount", amount: 16_800_00 });' }, { label: "Python", code: 'result = warg.check(agent="agt_sales", action="discount", amount=1680000)' }] },
            { h2: "Resources" },
            { cards: resources.map((r) => ({ title: r.title, body: r.description, href: `/docs/api/${r.slug}` })) },
            { h2: "Versioning" },
            { p: "The version is part of the path, `/v1`. Additive changes, such as new fields, ship without a new version; your code should ignore fields it does not know." },
          ]),
          page("api/authentication", "Authentication", "Workspace API keys, scopes and rotation.", [
            { p: "Authenticate with a workspace API key in the `Authorization` header. Keys are created by admins in **Settings**, **API keys**." },
            { code: "Authorization: Bearer wk_live_51Hc...", title: "Header" },
            { h2: "Scopes" },
            { table: { head: ["Scope", "Allows"], rows: [["`checks:write`", "Checking actions. The only scope an agent needs."], ["`records:read`", "Reading actions, decisions, customers and reports."], ["`agents:write`", "Changing limits, Watch only and status."]] } },
            { h2: "Test and live keys" },
            { p: "`wk_test_` keys run against a sandbox copy of your policies and never reach people. `wk_live_` keys are real." },
            { h2: "Rotating a key" },
            { p: "Create the new key, deploy it, then revoke the old one. Revoked keys stop working immediately." },
          ]),
          page("api/errors", "Errors", "Error codes and what to do about each.", [
            { p: "Errors return a status code and a JSON body with a machine-readable `code` and a sentence you can log." },
            { code: '{\n  "error": {\n    "code": "invalid_request",\n    "message": "amount must be a positive integer, in cents.",\n    "param": "amount"\n  }\n}', title: "Error body" },
            { h2: "Codes" },
            { table: { head: ["Status", "Code", "Meaning"], rows: errorCodes.map(([a, b, c]) => [a, `\`${b}\``, c]) } },
            { h2: "When Warg is unreachable" },
            { p: "Decide per agent what happens: hold the action until Warg answers, or let it through and record it for review. The SDK retries with backoff before giving up." },
          ]),
          page("api/idempotency", "Idempotency", "Retry safely with an idempotency key.", [
            { p: "Send an `Idempotency-Key` header with any `POST`. Retrying with the same key returns the first response instead of checking the action twice." },
            { code: "Idempotency-Key: 6f1c2e4a-retry-safe", title: "Header" },
            { h2: "How long keys last" },
            { p: "24 hours. Reusing a key with a different body returns `409 idempotency_conflict`." },
          ]),
          page("api/pagination", "Pagination", "Cursor-based lists.", [
            { p: "List endpoints return a page and a cursor. Pass `next_cursor` back as `cursor` until `has_more` is false." },
            { code: '{\n  "object": "list",\n  "data": [ ... ],\n  "has_more": true,\n  "next_cursor": "cur_9QK2"\n}', title: "A page" },
            { h2: "Page size" },
            { p: "`limit` from 1 to 100, default 20." },
          ]),
          page("api/rate-limits", "Rate limits", "Limits per key and what happens above them.", [
            { table: { head: ["Endpoint", "Limit"], rows: [["`POST /v1/checks`", "100 requests per second per key"], ["Everything else", "25 requests per second per key"]] } },
            { h2: "Retry-After" },
            { p: "Above the limit, Warg returns `429` with a `Retry-After` header in seconds. The SDKs wait and retry for you." },
          ]),
        ],
      },
      { title: "Resources", pages: resources.map((r) => ({ slug: r.slug === "checks" ? "api/checks" : `api/${r.slug}`, title: r.title, description: r.description, blocks: resourceBlocks(r), endpoint: { method: r.endpoints[0]!.method, path: r.endpoints[0]!.path } })) },
      {
        title: "Webhooks",
        pages: [
          page("api/webhooks", "Webhooks", "Hear about decisions and exceptions as they happen.", [
            { p: "Add an endpoint in **Settings**, **Webhooks**. Warg sends a `POST` with a JSON event for each event type you choose." },
            { code: '{\n  "id": "evt_1QK8",\n  "type": "decision.made",\n  "created_at": "2026-10-18T13:44:02Z",\n  "data": { "object": { "id": "dec_DVD88", "outcome": "approve", "action": "act_40H9C" } }\n}', title: "An event" },
            { h2: "Retries" },
            { p: "Respond with any 2xx within 10 seconds. Otherwise Warg retries with backoff for up to three days." },
            { h2: "Testing" },
            { p: "**Send test event** on an endpoint delivers a sample of each type." },
          ]),
          page("api/webhooks/events", "Event types", "Every event Warg can send.", [{ table: { head: ["Type", "Sent when"], rows: webhookEvents.map(([a, b]) => [`\`${a}\``, b]) } }]),
          page("api/webhooks/signatures", "Signatures", "Verify that an event came from Warg.", [
            { p: "Each delivery has a `Warg-Signature` header: a timestamp and an HMAC-SHA256 of the timestamp and body, signed with your endpoint's secret." },
            { tabs: [{ label: "TypeScript", code: 'import { verifyWebhook } from "@warg/sdk";\n\nconst event = verifyWebhook(body, req.headers["warg-signature"], process.env.WARG_WEBHOOK_SECRET);' }, { label: "Python", code: 'from warg import verify_webhook\n\nevent = verify_webhook(body, headers["Warg-Signature"], os.environ["WARG_WEBHOOK_SECRET"])' }] },
            { p: "Reject events whose timestamp is more than five minutes old." },
          ]),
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
          page("sdks/python", "Python SDK", "Check actions from agents written in Python.", [
            { code: "pip install warg", title: "Install" },
            { h2: "Check before acting" },
            { code: 'import os\nfrom warg import Warg\n\nwarg = Warg(api_key=os.environ["WARG_API_KEY"])\n\nresult = warg.check(agent="agt_support", action="refund", amount=86000, customer="cus_7HX2Q")\n\nif result.outcome == "approve":\n    issue_refund()\nelif result.outcome == "send_to_person":\n    tell_customer(f"{result.to} is reviewing this.")\nelse:\n    tell_customer(result.reason)', title: "agent.py" },
            { h2: "Async" },
            { code: "from warg import AsyncWarg\n\nwarg = AsyncWarg()\nresult = await warg.check(agent=\"agt_support\", action=\"refund\", amount=86000)", title: "Async" },
          ]),
          page("sdks/go", "Go SDK", "Check actions from agents written in Go.", [
            { code: "go get github.com/warg/warg-go", title: "Install" },
            { h2: "Check before acting" },
            { code: 'client := warg.New(os.Getenv("WARG_API_KEY"))\n\nres, err := client.Check(ctx, warg.CheckParams{\n\tAgent:  "agt_support",\n\tAction: warg.Refund,\n\tAmount: 86000,\n})\nif err != nil {\n\treturn err\n}\nif res.Outcome == warg.Approve {\n\tissueRefund()\n}', title: "main.go" },
          ]),
        ],
      },
      {
        title: "Tools",
        pages: [
          page("sdks/cli", "CLI", "Test policies and send test actions from your terminal.", [
            { code: "npm install -g @warg/cli\nwarg login", title: "Install" },
            { h2: "Send a test action" },
            { code: "warg check --agent agt_support --action refund --amount 860.00", title: "Terminal" },
            { h2: "Run a policy test" },
            { code: "warg policies test pol_refunds --amount 760 --customer-tenure 4", title: "Terminal" },
          ]),
          page("sdks/mcp", "MCP server", "Give an agent Warg as a tool it must call before acting.", [
            { p: "For agents built on the Model Context Protocol, Warg's MCP server exposes one tool, `check_action`, with the same inputs and outputs as the API." },
            { code: '{\n  "mcpServers": {\n    "warg": {\n      "command": "npx",\n      "args": ["-y", "@warg/mcp"],\n      "env": { "WARG_API_KEY": "wk_live_..." }\n    }\n  }\n}', title: "MCP config" },
            { h2: "Tools it exposes" },
            { table: { head: ["Tool", "Does"], rows: [["`check_action`", "Asks Warg about an action and returns the outcome."], ["`get_decision`", "Reads the decision on an action sent to a person."]] } },
          ]),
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
