/**
 * Warg's HTTP API reference, as data. Every API docs page is generated from this: objects, endpoints, parameters and
 * examples in cURL and TypeScript. A resource with `built` is running code: tests/docs-contract.test.ts calls the real
 * API and fails if what is written here stops matching it. One without is the plan, and its page says so.
 */
import type { Block } from "@/components/landing/prose";

export type Field = { name: string; type: string; required?: boolean; desc: string };
export type Endpoint = { id: string; method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; path: string; title: string; desc: string; params?: Field[]; body?: Record<string, unknown>; response: unknown };
export type Resource = { slug: string; title: string; description: string; built?: boolean; intro?: Block[]; object: { name: string; fields: Field[]; example: unknown }; endpoints: Endpoint[] };

const BASE = "https://api.trywarg.com";
const json = (v: unknown) => JSON.stringify(v, null, 2);
const camel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

/** The same call in cURL and TypeScript. */
export function samples(e: Endpoint): { label: string; lang: string; code: string }[] {
  const url = `${BASE}${e.path}`;
  const curlBody = e.body ? ` \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(e.body)}'` : "";
  const resource = e.path.split("/")[2] ?? "";
  const verb = e.id.split(".")[1] ?? "list";
  const idArg = e.path.includes("{") ? `"${String((e.response as { id?: string })?.id ?? "id")}"${e.body ? ", " : ""}` : "";
  const ts = e.id === "checks.create" ? `const result = await warg.check(${json(e.body)});` : e.id === "record.verify" ? "const result = await warg.record.verify();" : e.id === "record.events" ? "const page = await warg.record.events({ limit: 100 });" : e.id === "questions.open" ? 'const { data } = await warg.questions.open({ agent: "agt_procurement" });' : e.id === "questions.answer" ? 'await warg.questions.answer("qst_01k7xs2a8mvq4h7tn3b6p9", "Yes. Arden can ship half in November.");' : `const result = await warg.${camel(resource)}.${verb}(${idArg}${e.body ? json(e.body) : ""});`;
  return [
    { label: "cURL", lang: "bash", code: `curl -X ${e.method} ${url} \\\n  -H "Authorization: Bearer $WARG_API_KEY"${curlBody}` },
    { label: "TypeScript", lang: "ts", code: `import { Warg } from "@trywarg/sdk";\n\nconst warg = new Warg({ apiKey: process.env.WARG_API_KEY });\n\n${ts}` },
  ];
}

const listOf = (item: unknown) => ({ object: "list", data: [item], has_more: false, next_cursor: null });
const pageParams: Field[] = [
  { name: "limit", type: "integer", desc: "How many to return, 1 to 100. Default 20." },
  { name: "cursor", type: "string", desc: "The `next_cursor` from the previous page." },
];

const HASH = "9f2c1e04b7a35d68c1e0f4a27b96d3058ea14c7f20d6b38e91a5c07f3d2e4b16";
export const examples = {
  check: { id: "act_01k7xq4m9pzt3h8wvn2c6r", object: "check", outcome: "send_to_person", reason: "A person needs to review this.", to: "Daniel Okafor", to_id: "usr_daniel", decision: null, timeout_at: "2026-10-18T17:02:11.204Z", hash: HASH, livemode: true },
  action: { id: "act_01k7xq4m9pzt3h8wvn2c6r", object: "action", type: "refund", agent: "agt_support", amount: 86000, currency: "usd", customer: "cus_7HX2Q", summary: "Refund $860.00 for cus_7HX2Q", status: "waiting", reason: "A person needs to review this.", assigned_to: "usr_maya", assigned_for: null, decision: null, timeout_at: "2026-10-18T17:02:11.204Z", metadata: { order: "1042" }, created_at: "2026-10-18T13:02:11.204Z", livemode: true },
  decision: { id: "dec_01k7xq7b3yfh2m6tq9d4s8", object: "decision", action: "act_01k7xq7b2kd8w5n3rc7g1j", outcome: "approve", decided_by: { kind: "policy", id: "pol_refunds" }, final_at: "2026-10-18T13:44:02.118Z", reason: "Refunds over limit allows this.", why: ["Refunds over limit: No step matches, so the policy approves it on its own."], policy: "pol_refunds", policy_version: 1, policy_step: null, watch_only: false, decided_at: "2026-10-18T13:44:02.118Z", hash: HASH, livemode: true },
  agent: { id: "agt_support", object: "agent", name: "Support agent", vendor: "decagon", model: "2026-10-02", owner: "usr_maya", status: "active", watch_only: false, limits: { refund: 50000, store_credit: 75000, goodwill_payment: 10000 } },
  question: { id: "qst_01k7xs2a8mvq4h7tn3b6p9", object: "question", action: "act_01k7xq4m9pzt3h8wvn2c6r", agent: "agt_procurement", question: "Can the supplier split this into two orders?", asked_by: "usr_priya", asked_at: "2026-10-18T13:10:00.000Z", answer: null, answered_at: null, livemode: true },
  person: { object: "person", id: "usr_maya", name: "Maya Chen", email: "maya@fieldstone.com", authority: { refund: 200000, store_credit: 200000 }, delegation: null, livemode: true },
  event: { object: "record_event", workspace_id: "wsp_fieldstone", mode: "live", seq: 1, id: "evt_01k7xq4m9qa2h6pv4n8c3t", type: "action.proposed", subject: "act_01k7xq4m9pzt3h8wvn2c6r", occurred_at: "2026-10-18T13:02:11.204Z", payload: { agent: "agt_support", action: "refund", amount: 86000 }, prev_hash: "0".repeat(64), hash: HASH },
  verification: { object: "record_verification", valid: true, events: 1284, head_hash: HASH, checked_at: "2026-10-18T14:00:00.000Z", livemode: true },
};
const { action, decision, agent } = examples;
const policy = { id: "pol_refunds", object: "policy", name: "Refunds over limit", type: "action", action_types: ["refund", "store_credit", "goodwill_payment"], version: 4, sentence: "Refunds over $5,000.00 are blocked. Refunds over $500.00 need approval from Support leads.", published_at: "2026-10-12T15:10:00Z" };
const customer = { id: "cus_7HX2Q", object: "customer", name: "Dana Whitfield", email: "dana.whitfield@gmail.com", since: "2020-05-14", money_to_customer: 200000, open_commitments: 1 };
const recon = { id: "rec_8KQ2", object: "reconciliation", decision: "dec_DVD88", system: "stripe", check: "executed_twice", status: "exception", warg_amount: 285580, system_amount: 571160, reference: "re_14561142" };
const report = { id: "rpt_2026_10", object: "report", period: "2026-10", items_open: 7, signed_off: null, url: "https://trywarg.com/audits/reports/2026-10" };

export const resources: Resource[] = [
  {
    slug: "checks",
    title: "Checks",
    built: true,
    description: "Ask Warg about an action before an agent takes it. The call behind every SDK.",
    intro: [
      { p: "A check is the one call an agent must make. It tells Warg what the agent wants to do; Warg answers straight away, and the action, the answer and the reasoning go on the [record](/docs/api/record) in the same transaction. If the record cannot be written, you get an error rather than an answer." },
      { h2: "How Warg decides" },
      {
        steps: [
          { title: "A paused agent stops here", body: "Anything a paused agent proposes is blocked." },
          { title: "Policies run", body: "Every published action policy for this agent and action runs, top step to bottom, and the first step that matches is that policy's answer. Across policies the strictest answer stands: `block`, then `send_to_person`, then `safer`, then `approve`." },
          { title: "Limits apply", body: "If nothing is stricter than `approve`, the agent's limit for this action is checked. Exactly at the limit goes ahead; one cent over goes to a person." },
          { title: "A person is chosen", body: "If a person must decide, Warg picks the first one in the approval chain whose authority covers this action at this size, starting with the group the policy names." },
          { title: "Watch only is applied last", body: "An agent in Watch only always gets `approve`. What Warg would have said is kept in `would_have` and on the record, and no person is asked." },
        ],
      },
      { h2: "When Warg cannot be sure" },
      { p: "Warg never approves by default. Each of these goes to a person, or is blocked when no one can decide:" },
      {
        list: [
          "**No rule covers it.** No policy applies and the agent has no limit for this action.",
          "**A fact is missing.** A policy step depends on something you did not send, such as `rate` for a discount, and that step cannot be ruled out using the facts you did send.",
          "**A fact is unusable.** A number field arrives as words.",
          "**A limit cannot be measured.** The agent has a limit for `email_send` and no `audience` was given.",
          "**No one has the authority.** Nobody in the chain can approve this kind of action at this size. The outcome is `block`, with the reason `No one here can approve this.`",
        ],
      },
      { h2: "Facts for policies" },
      { p: "Policies read `amount` from the request, in dollars after converting from cents, and everything else from `metadata`: `rate`, `audience`, `system`, `message`, `customer_tenure_years`, `date_confirmed` and `repeat_contacts`. Your agent is asserting these facts, and Warg keeps them on the record as sent. `metadata` cannot replace `amount`." },
    ],
    object: {
      name: "check result",
      fields: [
        { name: "id", type: "string", desc: "The action's id. Use it to look up the action later." },
        { name: "object", type: "string", desc: "Always `check`." },
        { name: "outcome", type: "enum", desc: "`approve`, `send_to_person`, `safer` or `block`. Act only on this." },
        { name: "reason", type: "string", desc: "Why, in a sentence you can show the customer." },
        { name: "to", type: "string", desc: "With `send_to_person`: the name of the person deciding." },
        { name: "to_id", type: "string", desc: "With `send_to_person`: that person's id." },
        { name: "instead", type: "object", desc: "With `safer`: `{ description }`, the version to carry out." },
        { name: "decision", type: "string or null", desc: "The decision's id. Null while a person has yet to decide." },
        { name: "timeout_at", type: "timestamp", desc: "With `send_to_person`: when it moves on if nobody decides." },
        { name: "hash", type: "string", desc: "This answer's hash on the record." },
        { name: "watch_only", type: "boolean", desc: "Present and true when the agent is in Watch only." },
        { name: "would_have", type: "object", desc: "With Watch only: `{ outcome, reason, to }`, what Warg would have said." },
        { name: "livemode", type: "boolean", desc: "False for a test key." },
      ],
      example: examples.check,
    },
    endpoints: [
      {
        id: "checks.create",
        method: "POST",
        path: "/v1/checks",
        title: "Check an action",
        desc: "Runs the action through the agent's policies and limits and answers at once. Send an `Idempotency-Key` so a retry cannot create a second action; the SDK does this for you.",
        params: [
          { name: "agent", type: "string", required: true, desc: "The agent's id." },
          { name: "action", type: "enum", required: true, desc: "`refund`, `store_credit`, `goodwill_payment`, `discount`, `purchase_order`, `access_grant`, `email_send` or `customer_promise`." },
          { name: "amount", type: "integer", desc: "In cents. Required for `refund`, `store_credit`, `goodwill_payment`, `discount` and `purchase_order`." },
          { name: "currency", type: "string", desc: "Only `usd` for now, which is also the default." },
          { name: "customer", type: "string", desc: "The customer it is for, up to 128 characters." },
          { name: "metadata", type: "object", desc: "Up to 20 keys and 8 KB, kept on the record. Policies read their facts from here." },
        ],
        body: { agent: "agt_sales", action: "discount", amount: 1200000, customer: "cus_8KQ1M", metadata: { rate: 35 } },
        response: examples.check,
      },
    ],
  },
  {
    slug: "actions",
    title: "Actions",
    built: true,
    description: "Every action your agents proposed, with its status.",
    object: {
      name: "action",
      fields: [
        { name: "id", type: "string", desc: "Unique id, starting `act_`." },
        { name: "type", type: "enum", desc: "The kind of action." },
        { name: "agent", type: "string", desc: "The agent that proposed it." },
        { name: "amount", type: "integer", desc: "In cents, for money actions." },
        { name: "customer", type: "string", desc: "The customer, when there is one." },
        { name: "currency", type: "string or null", desc: "`usd`, when there is an amount." },
        { name: "summary", type: "string", desc: "The action in words." },
        { name: "status", type: "enum", desc: "`waiting`, `approved`, `rejected` or `blocked`. `reversed` arrives later." },
        { name: "reason", type: "string", desc: "The answer the agent was given." },
        { name: "assigned_to", type: "string or null", desc: "The person it went to." },
        { name: "assigned_for", type: "string or null", desc: "When they are standing in: who for." },
        { name: "decision", type: "string or null", desc: "The decision that stands." },
        { name: "timeout_at", type: "timestamp or null", desc: "While waiting: when it moves on." },
        { name: "metadata", type: "object", desc: "What the agent sent." },
        { name: "created_at", type: "timestamp", desc: "When the agent proposed it." },
        { name: "livemode", type: "boolean", desc: "False for a test key." },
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
    built: true,
    description: "The answer to every action: who or what decided, why, and under which policy version.",
    object: {
      name: "decision",
      fields: [
        { name: "id", type: "string", desc: "Unique id, starting `dec_`." },
        { name: "action", type: "string", desc: "The action decided." },
        { name: "outcome", type: "enum", desc: "`approve`, `reject`, `change`, `safer` or `block`." },
        { name: "decided_by", type: "object", desc: "`{ kind, id }`, with `kind` as `policy`, `user` or `timeout`. A delegate's also has `on_behalf_of`." },
        { name: "final_at", type: "timestamp", desc: "When it can no longer be undone. Do not act on a person's decision before this." },
        { name: "reason", type: "string", desc: "The sentence the agent was given." },
        { name: "why", type: "array", desc: "Every fact that led here, in sentences." },
        { name: "instead", type: "object", desc: "With `safer`: the version to carry out." },
        { name: "policy", type: "string or null", desc: "The policy that decided, if one did." },
        { name: "policy_version", type: "integer or null", desc: "The version in force when it was decided." },
        { name: "policy_step", type: "integer or null", desc: "The step that matched. Null when no step did." },
        { name: "watch_only", type: "boolean", desc: "Whether the agent was in Watch only." },
        { name: "would_have", type: "object", desc: "With Watch only: the full answer Warg would have given." },
        { name: "decided_at", type: "timestamp", desc: "When it was decided." },
        { name: "hash", type: "string", desc: "This decision's hash on the record. A later change shows." },
        { name: "livemode", type: "boolean", desc: "False for a test key." },
      ],
      example: decision,
    },
    endpoints: [
      { id: "decisions.list", method: "GET", path: "/v1/decisions", title: "List decisions", desc: "Newest first.", params: [{ name: "outcome", type: "enum", desc: "Only this outcome." }, { name: "decided_by", type: "enum", desc: "`policy`, `user` or `timeout`." }, ...pageParams], response: listOf(decision) },
      { id: "decisions.retrieve", method: "GET", path: "/v1/decisions/{id}", title: "Retrieve a decision", desc: "One decision. An action waiting on a person has no decision yet.", response: decision },
    ],
  },
  {
    slug: "agents",
    title: "Agents",
    built: true,
    description: "Agents, their limits and their status.",
    object: {
      name: "agent",
      fields: [
        { name: "id", type: "string", desc: "Unique id, starting `agt_`." },
        { name: "vendor", type: "string", desc: "Where it runs, or `in_house`." },
        { name: "model", type: "string", desc: "The model it last reported." },
        { name: "status", type: "enum", desc: "`active` or `paused`." },
        { name: "watch_only", type: "boolean", desc: "Whether Warg only records." },
        { name: "limits", type: "object", desc: "Per action type: cents for money, recipients for `email_send`." },
      ],
      example: agent,
    },
    endpoints: [
      { id: "agents.list", method: "GET", path: "/v1/agents", title: "List agents", desc: "Every agent in the workspace.", params: pageParams, response: listOf(agent) },
      { id: "agents.create", method: "POST", path: "/v1/agents", title: "Connect an agent", desc: "From now on its checks are decided against these limits. It starts in Watch only unless you say otherwise. Needs the `agents:write` scope, or a signed-in owner or admin, who can set limits only up to their own approval authority. The connection goes on the record.", params: [{ name: "name", type: "string", required: true, desc: "How the agent appears in Approvals and the record." }, { name: "vendor", type: "enum", required: true, desc: "Where it runs: `decagon`, `sierra`, `intercom`, `ada`, `zendesk`, `salesforce`, `kustomer`, `gorgias`, `freshdesk` or `in_house`." }, { name: "limits", type: "object", desc: "Per action type, in cents. Leave one out and every action of that type goes to a person." }, { name: "watch_only", type: "boolean", desc: "Defaults to true: decisions are recorded, nothing is held." }, { name: "id", type: "string", desc: "Your own id for it, like `agt_returns_agent`. Warg makes one from the name otherwise." }], body: { name: "Returns agent", vendor: "decagon", limits: { refund: 25000 } }, response: { ...agent, id: "agt_returns_agent_3f9a1c", name: "Returns agent", limits: { refund: 25000 }, watch_only: true } },
      { id: "agents.retrieve", method: "GET", path: "/v1/agents/{id}", title: "Retrieve an agent", desc: "The agent, when it was connected, and its `activity`: its first and latest actions and how many in the last 30 days. `first_action` stays null until the agent's first check arrives, which is how you know it routes through Warg.", response: { ...agent, connected_at: "2026-10-18T14:02:11.000Z", activity: { first_action_at: "2026-10-18T14:03:40.000Z", last_action_at: "2026-10-18T14:03:40.000Z", actions_30d: 1, first_action: action } } },
      { id: "agents.update", method: "PATCH", path: "/v1/agents/{id}", title: "Update an agent", desc: "Change limits, Watch only or status. Needs the `agents:write` scope. The change goes on the record, before and after, and applies from the next check.", params: [{ name: "limits", type: "object", desc: "Limits to change. Those you leave out stay as they are." }, { name: "watch_only", type: "boolean", desc: "Turn Watch only on or off." }, { name: "status", type: "enum", desc: "`active` or `paused`." }], body: { limits: { refund: 75000 } }, response: { ...agent, limits: { ...agent.limits, refund: 75000 } } },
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
    ...(r.intro ?? []),
    { h2: `The ${r.object.name} object` },
    { api: { fields: r.object.fields, response: json(r.object.example) } },
    ...r.endpoints.flatMap((e): Block[] => [{ h2: e.title }, { api: { method: e.method, path: e.path, desc: e.desc, fields: e.params, samples: samples(e), response: json(e.response) } }]),
  ];
}

/** Per second, per key. A test holds these to the numbers the server enforces. */
export const RATE_LIMITS_DOC = { checks: 100, other: 25 };

export const errorCodes: [string, string, string][] = [
  ["400", "invalid_request", "A parameter is missing or malformed. `param` names it."],
  ["401", "unauthorized", "The API key is missing, revoked or wrong."],
  ["403", "forbidden", "The key's scope does not allow this call."],
  ["404", "not_found", "No object with that id in this workspace."],
  ["409", "idempotency_conflict", "The same key was sent with a different body."],
  ["409", "already_decided", "Someone decided this first, or the question is already answered."],
  ["409", "not_earned", "The evidence does not support that autonomy level yet. The message says what is missing."],
  ["409", "undo_expired", "The seconds in which this decision could be undone have passed."],
  ["409", "key_ended", "This key was already revoked or replaced, so it cannot be rotated."],
  ["409", "agent_exists", "An agent with this id is already connected in this workspace."],
  ["429", "rate_limited", "Too many requests. Wait for `Retry-After` seconds."],
  ["500", "server_error", "Something failed on Warg's side, and nothing was saved. Safe to retry with the same idempotency key."],
  ["503", "service_unavailable", "The API is not available on this deployment. Hold the action and retry."],
];

/** The record's two calls. Its page in the docs is written by hand, around these. */
export const recordEndpoints: Endpoint[] = [
  { id: "record.verify", method: "GET", path: "/v1/record/verify", title: "Verify the record", desc: "Recomputes every hash from the first event on. When a chain is broken, `valid` is false, with `first_invalid_seq` and `problem`. Needs the `records:read` scope.", response: examples.verification },
  { id: "record.events", method: "GET", path: "/v1/record/events", title: "List events", desc: "The events themselves, oldest first. Needs the `records:read` scope.", params: pageParams, response: { object: "list", data: [examples.event], has_more: true, next_cursor: "cur_MQ" } },
];

/** What signed-in people call, and agents' side of a question. Their page is written by hand, around these. */
export const peopleEndpoints: Endpoint[] = [
  { id: "actions.decide", method: "POST", path: "/v1/actions/{id}/decide", title: "Decide an action", desc: "Approve, reject or change. Warg checks that your authority covers the action at this size, the changed size for a change. If someone decided first, you get `409 already_decided`.", params: [{ name: "outcome", type: "enum", required: true, desc: "`approve`, `reject` or `change`." }, { name: "reason", type: "string", required: true, desc: "Why, up to 500 characters. It stays on the record." }, { name: "amount", type: "integer", desc: "With `change`: the new amount, in cents." }, { name: "description", type: "string", desc: "With `change`: the new version, in words." }], body: { outcome: "change", reason: "A smaller credit covers the damage.", amount: 60000 }, response: { ...decision, outcome: "change", decided_by: { kind: "user", id: "usr_maya" }, reason: "A smaller credit covers the damage.", why: [], instead: { amount: 60000 }, policy: null, policy_version: null } },
  { id: "decisions.undo", method: "POST", path: "/v1/decisions/{id}/undo", title: "Undo a decision", desc: "Within 10 seconds, by the person who made it. The action waits again with a fresh timeout, and both the decision and the undo stay on the record.", response: action },
  { id: "actions.ask", method: "POST", path: "/v1/actions/{id}/questions", title: "Ask the agent", desc: "Adds a question to the case. It does not stop the clock, so you can still decide without an answer.", params: [{ name: "question", type: "string", required: true, desc: "Up to 1,000 characters." }], body: { question: "Can the supplier split this into two orders?" }, response: examples.question },
  { id: "queue.retrieve", method: "GET", path: "/v1/queue", title: "Read the queue", desc: "What the Approvals screen reads: you, the people and agents in your workspace, and every waiting action with its case, in one consistent read. Each action also has `why`, `policy`, `policy_version`, `questions`, and `next`: who it goes to if nobody decides, or null if it is then rejected.", response: { object: "queue", workspace: { name: "Fieldstone" }, me: { id: "usr_maya", name: "Maya Chen", email: "maya@fieldstone.com", title: "Support lead", team: "Support", authority: { refund: 200000 }, delegation: null }, people: [], agents: [], policies: [], actions: [], track: {}, truncated: false, livemode: true } },
  { id: "history.retrieve", method: "GET", path: "/v1/history", title: "Read the history", desc: "What the Decisions screen reads: the newest 1,000 actions, each with the decision that stands and its events from the record. `truncated` says when there are more.", response: { object: "history", rows: [], truncated: false, livemode: true } },
  { id: "me.retrieve", method: "GET", path: "/v1/me", title: "Who you are", desc: "Your name, your approval authority and your delegation.", response: examples.person },
  { id: "me.delegate", method: "PUT", path: "/v1/me/delegation", title: "Delegate your approvals", desc: "Sends what would reach you to someone else, until a date.", params: [{ name: "to", type: "string", required: true, desc: "The person's id." }, { name: "until", type: "timestamp", required: true, desc: "When it ends, in ISO 8601." }], body: { to: "usr_jonah", until: "2026-11-02T09:00:00Z" }, response: { object: "delegation", to: "usr_jonah", until: "2026-11-02T09:00:00.000Z" } },
  { id: "me.undelegate", method: "DELETE", path: "/v1/me/delegation", title: "End a delegation", desc: "Takes effect on the next action.", response: { object: "delegation", to: null, until: null } },
];
export const agentQuestionEndpoints: Endpoint[] = [
  { id: "questions.open", method: "GET", path: "/v1/questions", title: "Read questions", desc: "An agent's key with `checks:write` can read these. Add `status=open`, and `agent` or `action` to narrow it.", response: { object: "list", data: [examples.question], has_more: false, next_cursor: null } },
  { id: "questions.answer", method: "POST", path: "/v1/questions/{id}/answer", title: "Answer a question", desc: "Once. The answer joins the case and stays on the record.", params: [{ name: "answer", type: "string", required: true, desc: "Up to 4,000 characters." }], body: { answer: "Yes. Arden can ship half in November." }, response: { ...examples.question, answer: "Yes. Arden can ship half in November.", answered_at: "2026-10-18T13:12:00.000Z" } },
];

/** A person's call: cURL only, with their session, since no SDK acts as a person. */
export function personSample(e: Endpoint) {
  const body = e.body ? ` \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(e.body)}'` : "";
  return [{ label: "cURL", lang: "bash", code: `curl -X ${e.method} ${BASE}${e.path} \\\n  -H "Authorization: Bearer $WARG_SESSION"${body}` }];
}

export const webhookEvents: [string, string][] = [
  ["action.waiting", "An action went to a person."],
  ["decision.made", "A person or a policy decided an action."],
  ["reconciliation.exception", "A money check did not match."],
  ["commitment.overdue", "A promise to a customer passed its date."],
  ["limit.suggested", "Warg suggested a higher limit."],
  ["agent.model_changed", "An agent reported a new model; its limits tightened."],
  ["report.signed", "A month's report was signed off."],
];
