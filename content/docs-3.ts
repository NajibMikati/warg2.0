/**
 * Warg 3.0's versions of the docs pages that stay current from 2.0: the API's foundations, the SDK, and administration.
 * They replace 2.0's text when the docs are assembled (content/docs-nav.ts). 2.0's own words stay in the source they
 * came from, and every 2.0 page is kept as Markdown in docs/archive/warg-2.0-docs.
 *
 * Every statement here is meant to be true of the code today. What is not built says so, as on every other page.
 */
import type { Block } from "@/components/landing/prose";
import { errorCodes, RATE_LIMITS_DOC, recordEndpoints, samples } from "./api-spec";

export type Rewrite = { title: string; description: string; blocks: Block[] };

const BASE = "https://api.trywarg.com";

export const rewrites: Record<string, Rewrite> = {
  "": {
    title: "Warg documentation",
    description: "Find out which work AI can take over: real cases, graded by what really happened, and a verdict for each task.",
    blocks: [
      { p: "Warg shows which work AI can take over. It runs your AI on real cases beside your team, grades every answer against what really happened, and gives each recurring task a verdict: go, or not yet. Nothing the AI does reaches a customer or a live system." },
      { h2: "Start here" },
      { list: ["[Your first verdict](/docs/first-verdict): last month's closed cases, by file or in code.", "[How grading works](/docs/grading): two tracks per case, graded by the outcome, and a rate honest about the evidence.", "[Shadowing live cases](/docs/shadow): the AI beside your team, with writes captured and never sent."] },
      { h2: "Build" },
      { list: ["[API reference](/docs/api): tasks, cases, captured actions and outcomes over HTTP.", "[SDKs](/docs/sdks): the TypeScript SDK, with shadow() for live cases."] },
      { h2: "Warg 2.0" },
      { p: "Warg 2.0 controlled agents already live, with approvals, policies and limits. It is set aside, and returns to control a task once its verdict is go. Its documentation is kept in full in the repository, under `docs/archive/warg-2.0-docs`." },
    ],
  },

  api: {
    title: "API reference",
    description: "Warg's HTTP API: tasks, cases, captured actions and outcomes, and the record behind every grade.",
    blocks: [
      { p: "The API accepts and returns JSON over HTTPS, uses standard verbs and status codes, and authenticates with a workspace key or a signed-in person's session. It does three things: it takes cases into a task, it captures what the AI tries on a live case without sending it, and it takes the outcome when the case closes. From those, it answers each task's verdict." },
      { note: "The API is in preview and not yet hosted at the address below. Keys are issued by the Warg team. Everything marked **Soon** in this section is planned and not built.", tone: "warning" },
      { h2: "Base URL" },
      { code: BASE, title: "Base URL" },
      { h2: "Your first call" },
      { p: "Import closed cases into a task. Their outcomes are known, so the verdict comes back with the answer." },
      { tabs: [
        { label: "cURL", code: `curl -X POST ${BASE}/v1/tasks/$TASK_ID/cases \\\n  -H "Authorization: Bearer $WARG_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"source":"past","cases":[{"id":"ord_48213","ai":[{"action":"issue_refund","fields":{"decision":"refund","amount":4200}}],"outcome":{"fields":{"decision":"refund","amount":4200}}}]}'` },
        { label: "TypeScript", code: 'import { Warg } from "@trywarg/sdk";\n\nconst warg = new Warg();\n\nconst { verdict } = await warg.tasks.importCases(taskId, pastCases);' },
      ] },
      { h2: "Endpoints" },
      { table: { head: ["Endpoint", "What it does"], rows: [
        ["`POST /v1/tasks`", "Create a task: a name, a bar, and the fields each case is graded on. A signed-in person only."],
        ["`GET /v1/tasks`", "Every task, with its verdict."],
        ["`GET /v1/tasks/{id}`", "One task, its verdict, and its most recent cases."],
        ["`POST /v1/tasks/{id}/cases`", "Import up to 5,000 cases, past or live. A case already imported, by its id, is skipped."],
        ["`GET /v1/cases/{id}`", "One case: both tracks, the outcome, and its grade."],
        ["`POST /v1/cases/{id}/actions`", "One step the agent tried, answered by the workflow's autonomy level: captured with the reply the real system would give, held for a person, or allowed."],
        ["`POST /v1/cases/{id}/outcome`", "What really happened. A later outcome replaces an earlier one."],
        ["`POST /v1/cases/{id}/team`", "What a person on the team decided, logged from the Queue when it is not read from a system. Regrades the case. A signed-in person only."],
        ["`POST /v1/tasks/{id}/autonomy`", "Move a workflow on the autonomy ladder. Up is refused with `not_earned` unless the evidence supports it. A signed-in person only."],
        ["`GET /v1/tasks/{id}/holds`", "Actions waiting for a person, oldest first, then the latest decided."],
        ["`GET /v1/holds/{id}`", "One held action and its decision. The agent reads this while it waits."],
        ["`POST /v1/holds/{id}/decide`", "Approve or reject a held action, once. A signed-in person only."],
        ["`POST /v1/tasks/{id}/mcp`, `GET /v1/tasks/{id}/mcp`", "Point a workflow's MCP proxy at your MCP server, with sealed headers, and read it back without them. A signed-in person sets it."],
        ["`POST /v1/tasks/{id}/runs`, `GET /v1/tasks/{id}/runs`", "Start a shadow run for 1 to 14 days, and list a workflow's runs. A signed-in person starts one."],
        ["`GET /v1/runs/{id}`", "A run's report: status, its own verdict, each day, the cases to read first, and its activity."],
        ["`GET /v1/tasks/{id}/learned`", "How the agent differs from the team on cases the outcome shows the team got right, with a note for its builder."],
        ["`GET /v1/tasks/{id}/dataset?kind=team|corrections`", "Outcome-checked cases as JSON lines, one case per line."],
        ["`POST /v1/mcp/{id}`", "The workflow's MCP server, for your agent's MCP client: reads pass through, writes follow the autonomy level."],
        ["`GET /v1/record/events`, `GET /v1/record/verify`", "The tamper-evident record, and its check."],
      ] } },
      { h2: "What is built" },
      { table: { head: ["Area", "State"], rows: [
        ["Tasks, cases, captured actions, outcomes, verdicts", "Built"],
        ["The record: export and verify", "Built"],
        ["Keys, scopes, sessions, rate limits", "Built"],
        ["TypeScript SDK, with shadow()", "Built, not yet on npm"],
        ["Connectors that read cases and outcomes from Zendesk, Stripe and others", "Planned"],
        ["Webhooks, when a verdict changes", "Planned"],
        ["Python and Go SDKs, an MCP server", "Planned"],
      ] } },
      { p: "Warg 2.0's control endpoints, such as `POST /v1/checks`, still answer, and are set aside with the control product." },
      { h2: "Versioning" },
      { p: "The version is part of the path, `/v1`. Additive changes, such as new fields, ship without a new version, so your code should ignore fields it does not recognize. While the API is in preview, breaking changes are possible and will be announced in the [changelog](/changelog)." },
    ],
  },

  "api/authentication": {
    title: "Authentication",
    description: "Workspace API keys, scopes, sessions and rotation.",
    blocks: [
      { p: "Send a workspace key in the `Authorization` header of every request." },
      { code: "Authorization: Bearer wk_live_8fK2mQ...", title: "Header" },
      { p: "A key is shown once, when it is created. Warg keeps only its SHA-256 hash, so a key cannot be recovered, and a copy of Warg's database does not contain usable keys." },
      { h2: "Scopes" },
      { p: "Give each key the least it needs. The key your agent or import job holds needs only `checks:write`: it can send cases, captured steps and outcomes, and nothing else." },
      { table: { head: ["Scope", "Allows"], rows: [
        ["`checks:write`", "Importing cases, capturing the AI's steps, and sending outcomes. (In Warg 2.0, also `POST /v1/checks`.)"],
        ["`records:read`", "Reading tasks, verdicts, cases and the record."],
        ["`agents:write`", "Connecting agents and changing their details."],
        ["`keys:write`", "Listing, rotating and revoking keys in the key's own workspace and mode."],
      ] } },
      { p: "A key without the scope a call needs gets `403 forbidden`." },
      { h2: "What only a person can do" },
      { p: "Creating a task, and so choosing the bar it must clear, needs a signed-in person: a session from the dashboard's cookie, or an `Authorization: Bearer ws_...` header. No key can do it, so the job that sends cases cannot also lower the bar they are graded against. A cookie is accepted only from Warg's own pages." },
      { h2: "Test and live keys" },
      { p: "`wk_test_` keys keep their own tasks, cases and record, apart from live. A test key cannot read live data, and a live key cannot read test data; the database enforces this, not just the API." },
      { h2: "Rotating a key" },
      { p: "`POST /v1/keys/{id}/rotate` makes a replacement with the same name, mode and scopes, and returns it once, in `key`. By default the old key stops at once, which is what a leak calls for. For a routine rotation, send `{\"overlap_minutes\": 60}`, up to a week, so both work while you deploy." },
      { p: "`POST /v1/keys/{id}/revoke` stops a key on its next request. `GET /v1/keys` lists keys by id and hint, and never shows a key or its hash. Each rotation and revocation goes on the record. These need `keys:write`, so keep that scope out of an agent's key." },
      { h2: "Separation between workspaces" },
      { p: "Every request runs in a database role that can see only its own workspace and mode, through Postgres row level security. A query that forgets a filter still returns only your rows. That role has no access to keys at all." },
    ],
  },

  "api/errors": {
    title: "Errors",
    description: "Error codes and what to do about each.",
    blocks: [
      { p: "Errors return a status code and a JSON body with a machine-readable `code`, and a sentence you can log. When a specific field is at fault, `param` names it." },
      { code: '{\n  "error": {\n    "code": "invalid_request",\n    "message": "bar is a rate between 0 and 1, such as 0.97.",\n    "param": "bar"\n  }\n}', title: "Error body" },
      { h2: "Codes" },
      { table: { head: ["Status", "Code", "Meaning"], rows: errorCodes.map(([a, b, c]) => [a, `\`${b}\``, c]) } },
      { h2: "Request ids" },
      { p: "Every response, success or failure, has a `Warg-Request-Id` header. Include it when you contact us." },
      { h2: "Unknown fields" },
      { p: "A request with a field Warg does not recognize is refused with `invalid_request`, rather than ignored. A misspelled `outcom` must not look like a case with no outcome." },
      { h2: "An import with problems" },
      { p: "An import is checked whole before anything is saved: one malformed case refuses the request, and nothing from it is kept. Fix the case named in the message and send the file again; cases already imported are skipped." },
    ],
  },

  "api/idempotency": {
    title: "Retries",
    description: "Retry any call safely: what happens when the same request arrives twice.",
    blocks: [
      { p: "A timeout does not tell you whether the server finished. Every write in the API is safe to send again, each in its own way." },
      { table: { head: ["Call", "Sent twice"], rows: [
        ["Import cases", "Each case is known by its id in your system. A case already imported is skipped and counted in `skipped`."],
        ["Capture a step", "Send a `key` with the step, the same on every retry. A step already captured is answered again, with `replayed: true`, and not recorded twice."],
        ["Send an outcome", "The latest outcome stands. Sending the same one again changes nothing but the record's note of it."],
        ["Create a task", "Not deduplicated: a second request makes a second task. Read `GET /v1/tasks` before retrying."],
      ] } },
      { code: '{\n  "action": "issue_refund",\n  "fields": { "decision": "refund", "amount": 4200 },\n  "key": "6f1c2e4a-9b07-4d1e-8a35-2f7c1b9e0d44"\n}', title: "A capture with its key" },
      { p: "The TypeScript SDK makes one key per capture and keeps it across its own retries, so a refund the AI tries once is recorded once however the network behaves. The key is checked inside the same transaction that adds the step, so two retries arriving together still record one." },
      { h2: "In Warg 2.0" },
      { p: "`POST /v1/checks` takes an `Idempotency-Key` header, kept for 24 hours." },
    ],
  },

  "api/pagination": {
    title: "Lists",
    description: "How long lists come back, and how to read all of the record.",
    blocks: [
      { p: "`GET /v1/tasks` returns every task, with its verdict, in one response. `GET /v1/tasks/{id}` returns the task's 50 most recent cases; open any case by its id with `GET /v1/cases/{id}`. Listing every case of a task, page by page, is planned." },
      { h2: "The record" },
      { p: "`GET /v1/record/events` returns a page and a cursor. Pass `next_cursor` back as `cursor` until `has_more` is false. Events come oldest first, because the chain is verified from its start." },
      { code: '{\n  "object": "list",\n  "data": [ ... ],\n  "has_more": true,\n  "next_cursor": "cur_ZXZ0XzAxazd4"\n}', title: "A page" },
      { p: "Treat a cursor as opaque. Because it marks a position rather than a page number, events added while you read cannot make you see one twice or miss one. `limit` runs from 1 to 100, default 20." },
    ],
  },

  "api/rate-limits": {
    title: "Rate limits",
    description: "Requests per second per key, and what happens above them.",
    blocks: [
      { table: { head: ["Endpoint", "Limit"], rows: [
        ["`POST /v1/cases/{id}/actions`, the AI's steps on live cases", `${RATE_LIMITS_DOC.checks} requests per second per key`],
        ["Everything else", `${RATE_LIMITS_DOC.other} requests per second per key`],
      ] } },
      { p: "Capturing a step has the higher limit because a live agent waits on its reply. An import of up to 5,000 cases is one request, so past cases rarely meet a limit. Each key is counted separately, in one-second windows. Requests refused for a bad key do not count." },
      { h2: "Retry-After" },
      { p: "Above the limit, Warg returns `429 rate_limited` with a `Retry-After` header in seconds. The TypeScript SDK waits that long and retries; a capture keeps its key across those retries." },
    ],
  },

  "api/record": {
    title: "The record",
    description: "The evidence behind every grade, and how to check it without trusting Warg.",
    blocks: [
      { p: "Every task created, every import, every step the AI tried and every outcome is an event on the record. A grade can change, when a case is reopened; the record keeps both outcomes and the grades before and after. This is what a risk team relies on when it signs a verdict." },
      { p: "Each event's hash covers its content and the hash of the event before it, so changing one event breaks every hash after it. Each workspace has one chain for live and one for test." },
      { h2: "The events" },
      { table: { head: ["Type", "Subject", "Holds"], rows: [
        ["`task.created`", "The task", "Who, its name, the bar, and the fields it is graded on."],
        ["`cases.imported`", "The task", "Who, past or live, how many were imported and how many skipped."],
        ["`case.action_captured`", "The case", "The step and what it set. It was sent nowhere."],
        ["`case.outcome`", "The case", "The outcome, and each side's grade before and after."],
      ] } },
      { h2: "What protects it" },
      { list: ["**Append only.** The database refuses to update or delete events, for every role including the owner.", "**One transaction.** An event and the change it describes are saved together or not at all.", "**The chain.** Someone with enough access to switch off that protection and edit a row still leaves a broken chain.", "**Your own copy.** The events are yours to export and verify yourself."] },
      ...recordEndpoints.flatMap((e): Block[] => [{ h2: e.title }, { api: { method: e.method, path: e.path, desc: e.desc, fields: e.params, samples: samples(e), response: JSON.stringify(e.response, null, 2) } }]),
      { h2: "Verify it yourself" },
      { steps: [
        { title: "Read events from the first", body: "Page through `GET /v1/record/events`. `seq` must count up from 1 with no gap." },
        { title: "Check the link", body: "Each `prev_hash` must equal the `hash` before it. The first event's `prev_hash` is 64 zeros." },
        { title: "Recompute the hash", body: "Remove `object`, `hash` and `prev_hash` from the event, and write what is left as JSON with keys sorted at every level and no added space. The hash is the SHA-256, in hex, of `prev_hash`, a newline, and that text." },
      ] },
      { code: 'import { createHash } from "node:crypto";\n\nconst canon = (v) =>\n  Array.isArray(v) ? `[${v.map(canon).join(",")}]`\n  : v && typeof v === "object" ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(",")}}`\n  : JSON.stringify(v);\n\nlet prev = "0".repeat(64);\nlet seq = 1;\nfor await (const e of events) {\n  const { object, hash, prev_hash, ...content } = e;\n  if (e.seq !== seq++ || prev_hash !== prev) throw new Error(`Broken at ${e.seq}`);\n  const digest = createHash("sha256").update(`${prev}\\n${canon(content)}`).digest("hex");\n  if (digest !== hash) throw new Error(`Altered at ${e.seq}`);\n  prev = hash;\n}', title: "verify.js" },
      { h2: "What the chain does not prove" },
      { p: "A chain shows that what exists has not been altered. On its own it cannot show that the newest events were not cut off the end, because a shorter chain is still valid. Keep `head_hash` and `events` from `GET /v1/record/verify` somewhere outside Warg, on a schedule. If a later chain does not contain the hash you kept at that position, it was rewritten." },
      { p: "The record also holds what was sent to Warg, not proof that it was true: an outcome is as good as the system it was read from." },
    ],
  },

  sdks: {
    title: "SDKs",
    description: "The TypeScript SDK: tasks, cases, and shadow() for live cases.",
    blocks: [
      { p: "The TypeScript SDK covers the whole API, with no dependencies. It retries what is safe to retry, with backoff, and keeps each capture's key across retries so a step is recorded once." },
      { note: "The SDK is built and tested against the real API, and not yet published to npm. Ask us for a build.", tone: "warning" },
      { code: "npm install @trywarg/sdk", title: "Install" },
      { h2: "Set it up" },
      { code: 'import { Warg } from "@trywarg/sdk";\n\n// Reads WARG_API_KEY from the environment unless you pass apiKey.\nconst warg = new Warg({ timeoutMs: 5000, maxRetries: 2 });', title: "Client" },
      { table: { head: ["Option", "Default", "What it does"], rows: [
        ["`apiKey`", "`WARG_API_KEY`", "The workspace key."],
        ["`baseUrl`", "`https://api.trywarg.com`", "Where the API is."],
        ["`timeoutMs`", "5000", "How long one attempt may take."],
        ["`maxRetries`", "2", "Retries after the first attempt, for timeouts, `429` and `5xx`. Never for a mistake such as `400`."],
        ["`fetch`", "global `fetch`", "Your own fetch, for tests or proxies."],
      ] } },
      { h2: "Past cases" },
      { code: 'const { imported, skipped, verdict } = await warg.tasks.importCases(taskId, cases);\n// Any number of cases: split into requests of 5,000 for you.', title: "Import" },
      { h2: "Live cases" },
      { p: "`shadow()` wraps the tools your agent already has. Tools named in `writes` go through Warg first and follow the workflow's [autonomy level](/docs/autonomy): in shadow they are captured and answered as the real system would, and never run; when a person must approve, the call waits for them and then runs the real tool or throws `HoldNotApproved`; when allowed, the real tool runs at once. Every other tool runs as it does today. A write's argument becomes the step's fields, and its name the step's action, unless `actions` renames it." },
      { code: 'const tools = warg.shadow(caseId, { lookupOrder, issueRefund }, {\n  writes: ["issueRefund"],\n  actions: { issueRefund: "issue_refund" },\n});\n\nawait agent.run({ tools });\n\n// When the case closes:\nawait warg.cases.setOutcome(caseId, { fields: { decision: "refund", amount: 4200 } });', title: "Shadow a case" },
      { h2: "Reference" },
      { table: { head: ["Method", "Returns"], rows: [
        ["`tasks.create({ name, bar, fields })`", "The task. Needs a signed-in person's session as the key."],
        ["`tasks.list()`", "Every task, with its verdict."],
        ["`tasks.retrieve(id)`", "The task, its verdict and recent cases."],
        ["`tasks.importCases(id, cases, { source })`", "`{ imported, skipped, verdict }`."],
        ["`cases.retrieve(id)`", "The case, with both tracks and its grade."],
        ["`cases.capture(caseId, step, { key })`", "The captured reply. `key` defaults to one made for the call."],
        ["`cases.setOutcome(caseId, outcome)`", "The case, regraded."],
        ["`shadow(caseId, tools, { writes, actions, holdTimeoutMs })`", "Your tools, with writes following the workflow's autonomy level."],
        ["`tasks.setAutonomy(id, level, limit)`", "The workflow at its new level. Throws `not_earned` when the evidence does not support it."],
        ["`holds.retrieve(id)`, `holds.list(taskId)`, `holds.wait(id)`", "Held actions. `wait` returns once approved and throws `HoldNotApproved` otherwise."],
        ["`runs.create(taskId, { days, name })`, `runs.list(taskId)`, `runs.retrieve(id)`", "Shadow runs and their reports."],
        ["`learned.retrieve(taskId)`, `learned.dataset(taskId, kind)`", "What Warg learned, and the datasets as arrays of objects."],
        ["`holds.decide(id, decision, reason)`", "A person approves or rejects. Needs a signed-in person's session."],
        ["`record.verify()`, `record.events()`", "The record's check, and its events."],
      ] } },
      { h2: "Errors" },
      { p: "A refused request throws `WargError`, with `status`, `code`, `param` and `requestId`, as on [Errors](/docs/api/errors)." },
      { h2: "Other languages" },
      { p: "Python and Go SDKs and an MCP server are planned. Until then, the [API](/docs/api) works from any language." },
    ],
  },

  "sdks/mcp": {
    title: "MCP server",
    description: "Shadow an agent whose tools come from MCP servers, by pointing it at Warg.",
    blocks: [
      { p: "Planned. Agents that reach their tools through the Model Context Protocol will point their tool server address at Warg instead. Reads are passed through to the real server; writes stop at Warg, are recorded on the case, and are answered as the real server would." },
      { p: "Until it ships, wrap the same tools in code with [`shadow()`](/docs/sdks), or send each step to the [API](/docs/api/cases)." },
    ],
  },

  "admin/workspace": {
    title: "Workspace",
    description: "How a workspace is made and named, and its test and live sides.",
    blocks: [
      { p: "A workspace is made when its owner signs up, and named during onboarding. **Settings**, **General** shows its details. Renaming a workspace after onboarding is done by the Warg team for now." },
      { h2: "Test and live" },
      { p: "Each workspace has two sides that never mix: live, for real work, and test, for trying imports and integrations. Each keeps its own tasks, cases and record, and keys belong to one side." },
    ],
  },

  "admin/team": {
    title: "Team and roles",
    description: "Who can do what in Warg.",
    blocks: [
      { h2: "Inviting people" },
      { p: "The owner adds people by email during onboarding, up to 50 at once. Each is matched by their verified email the first time they sign in. Adding people later from **Settings**, **Team** works in the demo and is being connected for real workspaces." },
      { h2: "Roles" },
      { table: { head: ["Role", "Can"], rows: [
        ["Owner", "Everything an admin can, and the workspace's onboarding."],
        ["Admin", "Manage the team and the workspace's API keys, and everything a member can."],
        ["Member", "Create tasks, import cases, read every case and verdict, and export reports."],
      ] } },
      { p: "Reports describe cases and teams, never individual people. Warg does not grade the people on the team; a case the team got wrong is a fact about the process." },
      { h2: "Removing access" },
      { p: "Removing someone from a real workspace is done by the Warg team for now. What they did stays on the record under their name." },
    ],
  },

  "admin/security": {
    title: "Security",
    description: "Sign-in, access, and how Warg protects the cases you send it.",
    blocks: [
      { h2: "Sign-in" },
      { p: "People sign in through WorkOS AuthKit, with single sign-on through your identity provider. Behind it, Warg keeps its own session: the cookie is `HttpOnly`, `SameSite=Lax` and, in production, `Secure`, and Warg stores only a hash of the token, so a copy of the database holds no usable session." },
      { h2: "What protects your data today" },
      { table: { head: ["Protection", "What it does", "What it does not do"], rows: [
        ["Workspace isolation", "Every request runs in a database role limited to one workspace and mode, by row level security. A query that forgets a filter still returns only your rows.", "It contains mistakes, not arbitrary SQL. Every query is parameterized, and no injection path is known."],
        ["API keys", "Only a SHA-256 hash is stored, and the request's role cannot read the keys table at all.", "A key you leak still works until you rotate it. Give each job its own, with the least it needs."],
        ["Never sent", "The AI's steps are recorded and answered by Warg. No code in Warg 3.0 forwards them to any system.", "Your own agent must send its writes to Warg; a tool you leave out of `writes` runs for real."],
        ["The record", "The database refuses to change or delete events, and each hash covers the one before.", "The database owner could switch that off, which is why you should keep your own export."],
        ["Browser", "Pages may load only Warg's own files, and only Warg can frame them. HTTPS is enforced.", "Inline scripts are allowed, because static pages need them, so React's escaping is what stops an injected script."],
      ] } },
      { h2: "Where cases are kept" },
      { p: "Today, cases you import or send are stored in Warg's database, which runs on Neon in AWS US East 1. Running the part of Warg that sees cases inside your own cloud account, so only scores leave it, is planned. Until then, send only the fields a task is graded on, and leave out names and contact details." },
      { h2: "Not done yet" },
      { list: ["An independent security review.", "SOC 2. Warg is not certified, and this page will say so until it is.", "A signed data processing agreement and a published sub-processor list. [Ask us](/contact?source=security) where these stand."] },
    ],
  },

  "admin/data-retention": {
    title: "Data retention",
    description: "How long Warg keeps cases and the record.",
    blocks: [
      { h2: "What is kept" },
      { p: "Tasks, cases and the record are kept for the life of the workspace. Record events, including each captured step and each outcome, cannot be changed or deleted: each hash covers the one before, so removing one would break the chain for everything after it." },
      { note: "Retention periods, and clearing personal data from cases, are not built yet. Until they are, treat what you send in a case's fields as kept for good, and send only what a task is graded on.", tone: "warning" },
      { h2: "Keeping your own copy" },
      { p: "Export the record on a schedule and keep it outside Warg. That copy is what lets you show later that nothing was removed. See [what the chain does not prove](/docs/api/record)." },
      { h2: "Deletion requests" },
      { p: "[Talk to us](/contact?source=security) before sending data you may need to delete." },
    ],
  },

  "admin/billing": {
    title: "Billing",
    description: "How Warg is priced.",
    blocks: [
      { p: "Warg is priced per task tested. It starts with a paid pilot on one task, using last month's closed cases. See [Pricing](/pricing), or [talk to us](/contact?source=billing)." },
      { p: "Cases, people and agents are never counted. Invoices come from the Warg team while billing in the product is built." },
    ],
  },
};
