/**
 * Warg's HTTP API reference, as data. Every API docs page is generated from this: objects, endpoints, parameters and
 * examples in cURL, TypeScript and Python. The API is in preview; shapes follow the SDK and the app's records.
 * DRAFT: awaiting engineering sign-off before trywarg.com goes live.
 */
import type { Block } from "@/components/landing/prose";

export type Field = { name: string; type: string; required?: boolean; desc: string };
export type Endpoint = { id: string; method: "GET" | "POST" | "PATCH" | "DELETE"; path: string; title: string; desc: string; params?: Field[]; body?: Record<string, unknown>; response: unknown };
export type Resource = { slug: string; title: string; description: string; object: { name: string; fields: Field[]; example: unknown }; endpoints: Endpoint[] };

const BASE = "https://api.trywarg.com";
const json = (v: unknown) => JSON.stringify(v, null, 2);
const camel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

/** The same call in cURL, TypeScript and Python. */
export function samples(e: Endpoint): { label: string; lang: string; code: string }[] {
  const url = `${BASE}${e.path}`;
  const curlBody = e.body ? ` \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(e.body)}'` : "";
  const resource = e.path.split("/")[2] ?? "";
  const verb = e.id.split(".")[1] ?? "list";
  const ts = e.id === "checks.create" ? `const result = await warg.check(${json(e.body)});` : `const result = await warg.${camel(resource)}.${verb}(${e.body ? json(e.body) : e.path.includes("{") ? `"${String((e.response as { id?: string })?.id ?? "id")}"` : ""});`;
  const py = e.id === "checks.create" ? `result = warg.check(${Object.entries(e.body ?? {}).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(", ")})` : `result = warg.${resource}.${verb}(${e.body ? Object.entries(e.body).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(", ") : ""})`;
  return [
    { label: "cURL", lang: "bash", code: `curl -X ${e.method} ${url} \\\n  -H "Authorization: Bearer $WARG_API_KEY"${curlBody}` },
    { label: "TypeScript", lang: "ts", code: `import { Warg } from "@warg/sdk";\n\nconst warg = new Warg({ apiKey: process.env.WARG_API_KEY });\n\n${ts}` },
    { label: "Python", lang: "python", code: `from warg import Warg\n\nwarg = Warg(api_key=os.environ["WARG_API_KEY"])\n\n${py}` },
  ];
}

const listOf = (item: unknown) => ({ object: "list", data: [item], has_more: false, next_cursor: null });
const pageParams: Field[] = [
  { name: "limit", type: "integer", desc: "How many to return, 1 to 100. Default 20." },
  { name: "cursor", type: "string", desc: "The `next_cursor` from the previous page." },
];

const action = { id: "act_40H9C", object: "action", type: "refund", agent: "agt_support", amount: 86000, currency: "usd", customer: "cus_7HX2Q", summary: "Refund $860.00 to Omar Haddad", status: "waiting", created_at: "2026-10-18T13:02:11Z" };
const decision = { id: "dec_DVD88", object: "decision", action: "act_40H9C", outcome: "approve", decided_by: { kind: "user", id: "usr_maya" }, reason: "Damage confirmed in photos", policy: "pol_refunds", policy_version: 4, decided_at: "2026-10-18T13:44:02Z", hash: "9f2c1e…" };
const agent = { id: "agt_support", object: "agent", name: "Support agent", vendor: "decagon", model: "2026-10-02", owner: "usr_maya", status: "active", watch_only: false, limits: { refund: 50000, store_credit: 75000, goodwill_payment: 10000 } };
const policy = { id: "pol_refunds", object: "policy", name: "Refunds over limit", type: "action", action_types: ["refund", "store_credit", "goodwill_payment"], version: 4, sentence: "Refunds over $5,000.00 are blocked. Refunds over $500.00 need approval from Support leads.", published_at: "2026-10-12T15:10:00Z" };
const customer = { id: "cus_7HX2Q", object: "customer", name: "Dana Whitfield", email: "dana.whitfield@gmail.com", since: "2020-05-14", money_to_customer: 200000, open_commitments: 1 };
const recon = { id: "rec_8KQ2", object: "reconciliation", decision: "dec_DVD88", system: "stripe", check: "executed_twice", status: "exception", warg_amount: 285580, system_amount: 571160, reference: "re_14561142" };
const report = { id: "rpt_2026_10", object: "report", period: "2026-10", items_open: 7, signed_off: null, url: "https://trywarg.com/audits/reports/2026-10" };

export const resources: Resource[] = [
  {
    slug: "checks",
    title: "Checks",
    description: "Ask Warg about an action before an agent takes it. The call behind every SDK.",
    object: {
      name: "check result",
      fields: [
        { name: "id", type: "string", desc: "The action's id. Use it to look up the decision later." },
        { name: "outcome", type: "enum", desc: "`approve`, `send_to_person`, `safer` or `block`." },
        { name: "to", type: "string", desc: "With `send_to_person`: who is deciding." },
        { name: "instead", type: "object", desc: "With `safer`: the version to carry out." },
        { name: "reason", type: "string", desc: "Why, in a sentence you can show the customer." },
      ],
      example: { id: "act_3B7QW", outcome: "send_to_person", to: "Daniel Okafor", reason: "Over the $2,500.00 limit" },
    },
    endpoints: [
      {
        id: "checks.create",
        method: "POST",
        path: "/v1/checks",
        title: "Check an action",
        desc: "Runs the action through the agent's policies and limits and answers at once. An action sent to a person returns immediately with that outcome; listen for `decision.made` to hear the result.",
        params: [
          { name: "agent", type: "string", required: true, desc: "The agent's id." },
          { name: "action", type: "enum", required: true, desc: "`refund`, `store_credit`, `goodwill_payment`, `discount`, `purchase_order`, `access_grant`, `email_send` or `customer_promise`." },
          { name: "amount", type: "integer", desc: "In cents, for money actions." },
          { name: "customer", type: "string", desc: "The customer it is for." },
          { name: "metadata", type: "object", desc: "Up to 20 keys, kept on the record." },
        ],
        body: { agent: "agt_sales", action: "discount", amount: 1680000, customer: "cus_8KQ1M" },
        response: { id: "act_3B7QW", outcome: "send_to_person", to: "Daniel Okafor", reason: "Over the $2,500.00 limit" },
      },
    ],
  },
  {
    slug: "actions",
    title: "Actions",
    description: "Every action your agents proposed, with its status.",
    object: {
      name: "action",
      fields: [
        { name: "id", type: "string", desc: "Unique id, starting `act_`." },
        { name: "type", type: "enum", desc: "The kind of action." },
        { name: "agent", type: "string", desc: "The agent that proposed it." },
        { name: "amount", type: "integer", desc: "In cents, for money actions." },
        { name: "customer", type: "string", desc: "The customer, when there is one." },
        { name: "status", type: "enum", desc: "`waiting`, `approved`, `rejected`, `blocked` or `reversed`." },
        { name: "created_at", type: "timestamp", desc: "When the agent proposed it." },
      ],
      example: action,
    },
    endpoints: [
      { id: "actions.list", method: "GET", path: "/v1/actions", title: "List actions", desc: "Newest first.", params: [{ name: "status", type: "enum", desc: "Only actions with this status." }, { name: "agent", type: "string", desc: "Only this agent's actions." }, ...pageParams], response: listOf(action) },
      { id: "actions.retrieve", method: "GET", path: "/v1/actions/{id}", title: "Retrieve an action", desc: "One action by id.", response: action },
    ],
  },
  {
    slug: "decisions",
    title: "Decisions",
    description: "The answer to every action: who or what decided, why, and under which policy version.",
    object: {
      name: "decision",
      fields: [
        { name: "id", type: "string", desc: "Unique id, starting `dec_`." },
        { name: "action", type: "string", desc: "The action decided." },
        { name: "outcome", type: "enum", desc: "`approve`, `reject`, `change`, `safer` or `block`." },
        { name: "decided_by", type: "object", desc: "`{ kind: \"policy\" | \"user\", id }`." },
        { name: "reason", type: "string", desc: "Why." },
        { name: "policy_version", type: "integer", desc: "The version in force when it was decided." },
        { name: "hash", type: "string", desc: "The record hash. A later change shows." },
      ],
      example: decision,
    },
    endpoints: [
      { id: "decisions.list", method: "GET", path: "/v1/decisions", title: "List decisions", desc: "Newest first.", params: [{ name: "outcome", type: "enum", desc: "Only this outcome." }, { name: "decided_by", type: "enum", desc: "`policy` or `user`." }, ...pageParams], response: listOf(decision) },
      { id: "decisions.retrieve", method: "GET", path: "/v1/decisions/{id}", title: "Retrieve a decision", desc: "One decision, with its approval chain.", response: decision },
    ],
  },
  {
    slug: "agents",
    title: "Agents",
    description: "Agents, their limits and their status.",
    object: {
      name: "agent",
      fields: [
        { name: "id", type: "string", desc: "Unique id, starting `agt_`." },
        { name: "vendor", type: "string", desc: "Where it runs, or `in_house`." },
        { name: "model", type: "string", desc: "The model it last reported." },
        { name: "status", type: "enum", desc: "`active` or `paused`." },
        { name: "watch_only", type: "boolean", desc: "Whether Warg only records." },
        { name: "limits", type: "object", desc: "Per action type, in that type's measure." },
      ],
      example: agent,
    },
    endpoints: [
      { id: "agents.list", method: "GET", path: "/v1/agents", title: "List agents", desc: "Every agent in the workspace.", params: pageParams, response: listOf(agent) },
      { id: "agents.update", method: "PATCH", path: "/v1/agents/{id}", title: "Update an agent", desc: "Change limits, Watch only or status. Recorded in the activity log.", params: [{ name: "limits", type: "object", desc: "Limits to change." }, { name: "watch_only", type: "boolean", desc: "Turn Watch only on or off." }, { name: "status", type: "enum", desc: "`active` or `paused`." }], body: { limits: { refund: 75000 } }, response: { ...agent, limits: { ...agent.limits, refund: 75000 } } },
    ],
  },
  {
    slug: "policies",
    title: "Policies",
    description: "Policies, their versions and steps.",
    object: {
      name: "policy",
      fields: [
        { name: "id", type: "string", desc: "Unique id, starting `pol_`." },
        { name: "type", type: "enum", desc: "`action` or `customer_check`." },
        { name: "action_types", type: "array", desc: "The action types it applies to." },
        { name: "version", type: "integer", desc: "The published version." },
        { name: "sentence", type: "string", desc: "The policy in one sentence, generated from its steps." },
      ],
      example: policy,
    },
    endpoints: [
      { id: "policies.list", method: "GET", path: "/v1/policies", title: "List policies", desc: "Every policy, published versions only.", params: pageParams, response: listOf(policy) },
      { id: "policies.retrieve", method: "GET", path: "/v1/policies/{id}", title: "Retrieve a policy", desc: "Add `?version=3` for an earlier version.", response: policy },
    ],
  },
  {
    slug: "customers",
    title: "Customers",
    description: "A customer's history, promises and data access.",
    object: {
      name: "customer",
      fields: [
        { name: "id", type: "string", desc: "Unique id, starting `cus_`." },
        { name: "since", type: "date", desc: "When they became a customer." },
        { name: "money_to_customer", type: "integer", desc: "Lifetime, in cents, after reversals." },
        { name: "open_commitments", type: "integer", desc: "Promises not yet kept." },
      ],
      example: customer,
    },
    endpoints: [
      { id: "customers.retrieve", method: "GET", path: "/v1/customers/{id}", title: "Retrieve a customer", desc: "One customer.", response: customer },
      { id: "customers.export", method: "POST", path: "/v1/customers/{id}/export", title: "Export history", desc: "Everything Warg recorded about the customer, for a privacy request.", response: { object: "export", url: "https://files.trywarg.com/exports/cus_7HX2Q.json", expires_at: "2026-10-25T13:00:00Z" } },
    ],
  },
  {
    slug: "reconciliations",
    title: "Reconciliations",
    description: "Money checks and their results.",
    object: {
      name: "reconciliation",
      fields: [
        { name: "id", type: "string", desc: "Unique id, starting `rec_`." },
        { name: "check", type: "enum", desc: "`matched`, `amount_differs`, `recipient_differs`, `no_valid_approval` or `executed_twice`." },
        { name: "status", type: "enum", desc: "`matched`, `pending`, `exception` or `explained`." },
        { name: "warg_amount", type: "integer", desc: "What Warg approved, in cents." },
        { name: "system_amount", type: "integer", desc: "What the system recorded, in cents." },
      ],
      example: recon,
    },
    endpoints: [
      { id: "reconciliations.list", method: "GET", path: "/v1/reconciliations", title: "List reconciliations", desc: "Filter by `status=exception` for open items.", params: [{ name: "status", type: "enum", desc: "Only this status." }, ...pageParams], response: listOf(recon) },
      { id: "reconciliations.explain", method: "POST", path: "/v1/reconciliations/{id}/explain", title: "Explain an exception", desc: "Closes an exception with a reason that stays on the record.", params: [{ name: "note", type: "string", required: true, desc: "Why it is acceptable." }], body: { note: "Duplicate reversed in Stripe the next day." }, response: { ...recon, status: "explained" } },
    ],
  },
  {
    slug: "reports",
    title: "Reports",
    description: "Monthly reports and sign-off.",
    object: {
      name: "report",
      fields: [
        { name: "period", type: "string", desc: "The month, as `YYYY-MM`." },
        { name: "items_open", type: "integer", desc: "Items blocking sign-off." },
        { name: "signed_off", type: "object", desc: "Who prepared and signed it, or null." },
      ],
      example: report,
    },
    endpoints: [{ id: "reports.retrieve", method: "GET", path: "/v1/reports/{period}", title: "Retrieve a report", desc: "Add `Accept: application/pdf` for the branded PDF.", response: report }],
  },
];

/** A resource's page: the object, then each endpoint as a two-column section. */
export function resourceBlocks(r: Resource): Block[] {
  return [
    { h2: `The ${r.object.name} object` },
    { api: { fields: r.object.fields, response: json(r.object.example) } },
    ...r.endpoints.flatMap((e): Block[] => [{ h2: e.title }, { api: { method: e.method, path: e.path, desc: e.desc, fields: e.params, samples: samples(e), response: json(e.response) } }]),
  ];
}

export const errorCodes: [string, string, string][] = [
  ["400", "invalid_request", "A parameter is missing or malformed. `param` names it."],
  ["401", "unauthorized", "The API key is missing, revoked or wrong."],
  ["403", "forbidden", "The key's scope does not allow this call."],
  ["404", "not_found", "No object with that id in this workspace."],
  ["409", "idempotency_conflict", "The same key was sent with a different body."],
  ["429", "rate_limited", "Too many requests. Wait for `Retry-After` seconds."],
  ["500", "server_error", "Something failed on Warg's side. Safe to retry with the same idempotency key."],
];

export const webhookEvents: [string, string][] = [
  ["action.waiting", "An action went to a person."],
  ["decision.made", "A person or a policy decided an action."],
  ["reconciliation.exception", "A money check did not match."],
  ["commitment.overdue", "A promise to a customer passed its date."],
  ["limit.suggested", "Warg suggested a higher limit."],
  ["agent.model_changed", "An agent reported a new model; its limits tightened."],
  ["report.signed", "A month's report was signed off."],
];
