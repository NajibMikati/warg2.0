/**
 * The depth of the reference pages: how the API, the SDK and the decision engine behave at their edges, taken from
 * server/core/decide.ts, the API and packages/sdk. content/docs-deep.ts merges these in.
 */
import type { Block } from "@/components/landing/prose";

/** Python and Go have no SDK yet, and the API is the same one the TypeScript SDK calls. */
const useTheApi: Block[] = [
  { h2: "What to do until then" },
  { p: "Everything the SDK will do is one HTTP call. Call [`POST /v1/checks`](/docs/api/checks) yourself, and carry over the behavior below, which is what the TypeScript SDK does for you." },
  { list: ["**Send an `Idempotency-Key`,** and keep the same one across retries, so a timeout can never create two actions. Derive it from a durable id such as an order, if your process can restart between checking and acting.", "**Set a timeout.** The TypeScript SDK waits 5 seconds.", "**Retry only** on `429`, `500`, `502`, `503`, `504` and network errors, at most twice, with random backoff. Respect `Retry-After`.", "**Decide what an outage means.** After the retries, the safe default is that the action does not happen. See [when Warg is unreachable](/docs/api/errors#when-warg-is-unreachable)."] },
];

export const deepReference: Record<string, Block[]> = {
  "sdks/python": [...useTheApi, { code: 'import os, uuid, requests\n\nres = requests.post(\n    "https://api.trywarg.com/v1/checks",\n    headers={\n        "Authorization": f"Bearer {os.environ[\'WARG_API_KEY\']}",\n        "Idempotency-Key": str(uuid.uuid4()),\n    },\n    json={"agent": "agt_support", "action": "refund", "amount": 86000, "customer": "cus_7HX2Q"},\n    timeout=5,\n)\nres.raise_for_status()\nanswer = res.json()\n\nif answer["outcome"] == "approve":\n    issue_refund()', title: "With requests, today" }],
  "sdks/go": useTheApi,
  "sdks/cli": [{ h2: "What to do until then" }, { p: "Send a test action with `curl` and a `wk_test_` key. See [your first call](/docs/api). Test keys use your real agents, limits and policies, and keep their own actions and record." }],
  "sdks/mcp": [{ h2: "What the server must not do" }, { p: "An agent holding its own tool could skip it, so an MCP server only works as a control if the agent has no other route to the action. Give the agent's real credentials to the tool that acts, not to the model. That design is why this page is planned and not built." }],

  "api/rate-limits": [
    { h2: "How to stay under them" },
    { list: ["**Keep one key per agent.** Each key is counted on its own, so one busy agent cannot use up another's allowance.", "**Page instead of polling lists.** Reading a long list once with [cursors](/docs/api/pagination) costs far less than asking again and again.", "**Spread retries out.** If many agents retry at the same moment, they hit the limit together again. The TypeScript SDK waits a random time up to a growing maximum, and honors `Retry-After` when it is sent."] },
    { h2: "What a limited check means" },
    { p: "A `429` on `POST /v1/checks` means Warg did not answer, so your agent has no permission to act. Retrying with the same `Idempotency-Key` is safe." },
    { note: "With `onUnreachable: \"allow\"`, the SDK treats a `429` it could not get past like an outage, and answers `approve` with `unrecorded: true`. An agent over its rate limit would then act unchecked. Use `hold`, the default, unless you have decided otherwise.", tone: "warning" },
  ],
  "api/pagination": [
    { h2: "Reading everything" },
    { code: 'let cursor;\ndo {\n  const url = new URL("https://api.trywarg.com/v1/actions");\n  url.searchParams.set("limit", "100");\n  if (cursor) url.searchParams.set("cursor", cursor);\n\n  const page = await (await fetch(url, { headers })).json();\n  for (const action of page.data) handle(action);\n  cursor = page.has_more ? page.next_cursor : undefined;\n} while (cursor);', title: "Without the SDK" },
    { h2: "Common mistakes" },
    { list: ["**Stopping on an empty page.** Stop when `has_more` is false.", "**Building a cursor yourself.** Its contents can change. Store it and send it back as it came.", "**Reading the record newest first.** It only comes oldest first, because a chain is [verified from its start](/docs/api/record#verify-it-yourself)."] },
  ],
  "api/idempotency": [
    { h2: "Choosing a key" },
    { p: "A random key per attempt protects you from nothing: the retry looks new. Make one per intent, and keep it for every retry of that intent." },
    { table: { head: ["Your process", "Use"], rows: [["Retries in memory, and cannot restart mid-action", "A random id made once before the first attempt. The SDK does this."], ["Can restart between checking and acting", "An id from something durable, such as `refund-order-1042`, so the restart gets the same answer."], ["Runs the same action again on purpose", "A new key. Otherwise it gets the first answer back."]] } },
    { code: 'await warg.check(params, { idempotencyKey: `refund-${order.id}` });', title: "A key that survives a restart" },
    { h2: "After 24 hours" },
    { p: "The key is free again, so the same key runs as a new request. If a job can resume more than a day later, check the action's status before you ask again." },
  ],
  "api/webhooks": [{ h2: "Until then" }, { p: "To hear a person's answer today, use [`waitForDecision`](/docs/api/approvals#how-an-agent-hears-the-answer), which polls for you, and acts only once a decision can no longer be undone." }],

  "agents/limit-suggestions": [
    { h2: "How to judge one" },
    { p: "A suggestion is evidence, not advice. Before you raise a limit, read three numbers together." },
    { table: { head: ["Look at", "It tells you", "Be careful when"], rows: [["Approved unchanged", "People agree with the agent in this range", "It is high only because people approve without reading"], ["Bad outcomes", "What those approvals cost afterwards", "Disputes arrive weeks later, so recent weeks look better than they are"], ["How many actions", "How much the evidence is worth", "A few dozen cases say little about the rare bad one"]] } },
    { p: "In the demo, the Support agent's suggestion to go from $500.00 to $1,000.00 shows 246 of 322 refunds approved unchanged, and 9 bad outcomes. Whether 9 is acceptable is your decision, which is why Warg asks and never raises a limit by itself." },
  ],
  "agents/model-changes": [
    { h2: "Why a limit does not carry over" },
    { p: "A limit is trust, earned from how an agent behaved. A vendor's model update can change that behavior overnight, and the vendor may not tell you. In the demo, refund amounts rise 30% after the change, which nobody chose." },
    { h2: "What it looks like" },
    { steps: [{ title: "The model changes", body: "The Support agent moves to a new model on Oct 2." }, { title: "The limit tightens", body: "Refunds drop from $500.00 to $250.00, so more go to people. The activity log shows Warg made this change." }, { title: "People check the new behavior", body: "Each decision approved unchanged with no bad outcome counts toward the 50." }, { title: "The limit returns", body: "After 50 clean decisions the limit goes back to $500.00, and that goes in the log too." }] },
  ],
  "money-checks": [
    { h2: "What a check can and cannot prove" },
    { p: "The record shows what your agent told Warg. A money check compares that to what the payment system says happened, which is the only way to catch an agent that acted without asking." },
    { list: ["**It catches** payments with no approval, wrong amounts, wrong recipients and double payments.", "**It cannot catch** a payment in a system Warg is not connected to. A gap in the data can look like nothing went wrong, so watch [connection health](/docs/money/systems)."] },
    { h2: "How a refund finds its approval" },
    { table: { head: ["The refund carries", "Warg matches it to", "Shown as"], rows: [["`warg_action` in its metadata", "That action, exactly", "By reference"], ["No `warg_action`", "The latest approved refund of the same amount and currency, to the same customer, decided in the 14 days before, not already paid", "By amount and customer"], ["Neither matches", "Nothing", "No valid approval"]] } },
    { p: "In Watch only every action goes through, so a refund counts as approved only if Warg would have approved it. An approved refund with nothing paid after three days shows as **Not paid**: worth a look, and not an exception, because the agent may not have acted yet." },
    { h2: "Through the API" },
    { table: { head: ["Call", "Does"], rows: [["`GET /v1/money`", "Every check from the last 120 days, newest first, and which systems are connected. A key with `records:read` can read it."], ["`POST /v1/money/{id}/explain`", "A signed-in person says why an exception is all right, with a `note`. It goes on the record as `money.explained`."], ["`POST /v1/connections`", "Connects Stripe, with its signing secret."], ["`GET /v1/connections`", "The working connections, with their hints and events address. Never the secret."], ["`DELETE /v1/connections/{id}`", "Disconnects. Deliveries to its address stop at once."]] } },
  ],
  "money/evidence-packs": [
    { h2: "What the first page shows" },
    { p: "Three figures an auditor reads first: what Warg approved, what the system paid, and whether the exception is explained or open. The file is named `warg-evidence-<decision id>.pdf`, so a sample stays matched to its decision." },
  ],
  "policies/templates": [
    { h2: "Which to start from" },
    { table: { head: ["If your agents", "Start with"], rows: [["Issue refunds or credits", "[Refund approval](/templates/refund-approval)"], ["Discount or buy things", "[Discounts and purchase orders](/templates/discount-and-purchase-order-approval)"], ["Grant access to systems", "[Sensitive system access](/templates/sensitive-system-access)"], ["Promise things, or email many customers", "[Promises and mass email](/templates/promises-and-mass-email)"]] } },
  ],
  "admin/security": [
    { h2: "What protects your data today" },
    { table: { head: ["Protection", "What it does", "What it does not do"], rows: [
      ["Workspace isolation", "Every request runs in a database role limited to one workspace and mode, by row level security. A query that forgets a filter still returns only your rows.", "It contains mistakes, not arbitrary SQL. Every query is parameterized, and no injection path is known."],
      ["API keys", "Only a SHA-256 hash is stored, so a copy of the database holds no usable keys. The request's role cannot read the keys table at all.", "A key you leak still works until you rotate it. Give each agent its own, with the least it needs."],
      ["Separation of powers", "Only a signed-in person can decide. Nobody can change their own authority, and publishing needs authority over what the policy covers.", "Roles say who may administer a workspace: an owner or admin may manage its API keys from the dashboard, a member may not."],
      ["The record", "The database refuses to change or delete events, and each hash covers the one before.", "The database owner could switch that off, which is why you should keep your own export. See [what the chain does not prove](/docs/api/record#what-the-chain-does-not-prove)."],
      ["Browser", "Pages may load only Warg's own files, and only Warg can frame them. HTTPS is enforced on every subdomain.", "Inline scripts are allowed, because static pages need them, so React's escaping is what stops an injected script."],
    ] } },
    { h2: "How production is reached" },
    { list: ["Nobody connects to the production database from a laptop. The owner login is held only by a deployment workflow, which applies migrations.", "The API uses a separate login that cannot create tables or roles, cannot read keys or sessions, and has time limits on its queries.", "API keys are made on your own computer, and only their hash ever reaches production or a log."] },
    { h2: "Not done yet" },
    { list: ["An independent security review of authentication, isolation and these database functions.", "SOC 2. Warg is not certified, and this page will say so until it is.", "A signed data processing agreement and a published sub-processor list. [Ask us](/contact?source=security) for where these stand."] },
  ],
  "agents/connect": [
    { h2: "On a real workspace" },
    { note: "The wizard above runs in the demo. For a real workspace, the Warg team adds your agent with you and you create its key, because vendor sign-in is not connected yet. A custom agent can start today with the [TypeScript SDK](/docs/sdks).", tone: "warning" },
    { h2: "A safe order to roll out" },
    { steps: [{ title: "Start in Watch only", body: "Everything runs and Warg records what it would have decided. Read the [shadow report](/docs/shadow-mode)." }, { title: "Set limits low", body: "Actions over a limit go to a person, so low limits show you more cases to learn from." }, { title: "Turn off Watch only for one agent", body: "Start with the one whose actions are easiest to reverse." }, { title: "Raise limits on evidence", body: "Use what people approved unchanged, not how confident the vendor sounds." }] },
    { h2: "If an action has no limit and no policy" },
    { p: "Warg sends it to a person. Nobody has said it may go ahead, so it does not." },
  ],
};
