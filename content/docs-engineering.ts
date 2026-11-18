/**
 * The Architecture tab: how Warg works inside, written for the engineers who will trust it with money. Everything here
 * describes running code. tests/docs-engineering.test.ts runs the decision table through decide(), recomputes the worked
 * hash, executes the verification code against a real chain, and reads the database's own grants and policies.
 */
import type { Block } from "@/components/landing/prose";

export type EngineeringPage = { slug: string; group: string; title: string; description: string; blocks: Block[] };

/* ------------------------------------------------------------------------------------------------ Tested facts */

/** One row of the decision table: the inputs, in the shape decide() takes them, and the answer it must give. */
export type DecisionCase = {
  name: string;
  action: "refund" | "discount" | "email_send" | "access_grant";
  amount?: number;
  metadata?: Record<string, unknown>;
  agent?: { status?: "active" | "paused"; watch_only?: boolean; limits?: Record<string, number> };
  /** Which of the sample policies below apply. */
  policies?: ("over500Person" | "over5000Block" | "needsRate" | "saferCredit")[];
  /** The most the one person in the chain may approve for a refund. Null is no limit; leave it out for no one able. */
  authority?: number | null;
  noOne?: boolean;
  outcome: "approve" | "send_to_person" | "safer" | "block";
  why: string;
};

export const decisionCases: DecisionCase[] = [
  { name: "Agent paused", action: "refund", amount: 1000, agent: { status: "paused", limits: { refund: 50000 } }, outcome: "block", why: "Checked before anything else. A paused agent is never asked about." },
  { name: "Within the limit, no policy", action: "refund", amount: 49999, agent: { limits: { refund: 50000 } }, outcome: "approve", why: "The limit alone allows it." },
  { name: "Exactly at the limit", action: "refund", amount: 50000, agent: { limits: { refund: 50000 } }, outcome: "approve", why: "The comparison is strictly over. The limit is the most an agent may do." },
  { name: "One cent over", action: "refund", amount: 50001, agent: { limits: { refund: 50000 } }, outcome: "send_to_person", why: "Over the limit, a person decides." },
  { name: "No limit and no policy", action: "refund", amount: 100, outcome: "send_to_person", why: "Nobody has said it may go ahead, so it does not." },
  { name: "Policy approves, limit does not", action: "refund", amount: 60000, agent: { limits: { refund: 50000 } }, policies: ["over5000Block"], outcome: "send_to_person", why: "Limits apply to whatever policies would let through on its own." },
  { name: "Policy routes, limit allows", action: "refund", amount: 60000, agent: { limits: { refund: 100000 } }, policies: ["over500Person"], outcome: "send_to_person", why: "A limit cannot overrule a stricter policy." },
  { name: "Two policies disagree", action: "refund", amount: 600000, agent: { limits: { refund: 1000000 } }, policies: ["over500Person", "over5000Block"], outcome: "block", why: "The strictest answer across policies stands." },
  { name: "Safer version offered", action: "refund", amount: 60000, agent: { limits: { refund: 100000 } }, policies: ["saferCredit"], outcome: "safer", why: "The agent carries out the version in `instead`." },
  { name: "A step needs a fact not sent", action: "discount", amount: 1000, agent: { limits: { discount: 50000 } }, policies: ["needsRate"], authority: null, outcome: "send_to_person", why: "`rate` is missing, and that step might have blocked." },
  { name: "The same step, fact sent, not matching", action: "discount", amount: 1000, metadata: { rate: 10 }, agent: { limits: { discount: 50000 } }, policies: ["needsRate"], outcome: "approve", why: "The step is ruled out, then the limit allows it." },
  { name: "A fact in words where a number belongs", action: "discount", amount: 1000, metadata: { rate: "a lot" }, agent: { limits: { discount: 50000 } }, policies: ["needsRate"], authority: null, outcome: "send_to_person", why: "An unusable fact counts as missing." },
  { name: "Metadata tries to shrink the amount", action: "refund", amount: 60000, metadata: { amount: 1 }, agent: { limits: { refund: 100000 } }, policies: ["over500Person"], outcome: "send_to_person", why: "The request's `amount` always wins over metadata." },
  { name: "Limit that cannot be measured", action: "email_send", agent: { limits: { email_send: 1000 } }, outcome: "send_to_person", why: "The limit counts recipients, and `audience` was not sent." },
  { name: "Above everyone's authority", action: "refund", amount: 60000, agent: { limits: { refund: 50000 } }, authority: 10000, outcome: "block", why: "Nobody could approve it, so waiting would only end in a timeout." },
  { name: "Nobody in the chain", action: "refund", amount: 60000, agent: { limits: { refund: 50000 } }, noOne: true, outcome: "block", why: "As above." },
  { name: "Watch only, would have blocked", action: "refund", amount: 600000, agent: { watch_only: true, limits: { refund: 1000000 } }, policies: ["over5000Block"], outcome: "approve", why: "It goes ahead. `would_have` records the block." },
];

/** A real event and the hash Warg gives it. A test recomputes this, so it can be used to check another implementation. */
export const workedEvent = {
  content: {
    workspace_id: "wsp_fieldstone",
    mode: "live",
    seq: 1,
    id: "evt_01k7xq4m9qa2h6pv4n8c3t",
    type: "action.proposed",
    subject: "act_01k7xq4m9pzt3h8wvn2c6r",
    occurred_at: "2026-10-18T14:00:00.000Z",
    payload: { agent: "agt_support", action: "refund", amount: 86000 },
  },
  canonical:
    '{"id":"evt_01k7xq4m9qa2h6pv4n8c3t","mode":"live","occurred_at":"2026-10-18T14:00:00.000Z","payload":{"action":"refund","agent":"agt_support","amount":86000},"seq":1,"subject":"act_01k7xq4m9pzt3h8wvn2c6r","type":"action.proposed","workspace_id":"wsp_fieldstone"}',
  prev_hash: "0000000000000000000000000000000000000000000000000000000000000000",
  hash: "43ef6e0a85b41dc582f58b08df472257e89b3ebcf0a256018fc8479bb278871a",
};

/** The verifier printed on the record page. A test runs this exact text against a real chain, and against tampered ones. */
export const VERIFY_SNIPPET = `import { createHash } from "node:crypto";

const canonical = (v) => {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return \`[\${v.map((x) => canonical(x ?? null)).join(",")}]\`;
  const keys = Object.keys(v).filter((k) => v[k] !== undefined).sort();
  return \`{\${keys.map((k) => \`\${JSON.stringify(k)}:\${canonical(v[k])}\`).join(",")}}\`;
};
const sha256 = (s) => createHash("sha256").update(s).digest("hex");

/** Feed it every event from the first. Returns the head hash to keep, or where the chain broke. */
function verifyChain(events) {
  let prev = "0".repeat(64);
  let expected = 1;
  for (const { object, prev_hash, hash, ...content } of events) {
    if (content.seq !== expected) return { valid: false, seq: expected, problem: "missing event" };
    if (prev_hash !== prev) return { valid: false, seq: content.seq, problem: "broken link" };
    if (sha256(\`\${prev_hash}\\n\${canonical(content)}\`) !== hash) return { valid: false, seq: content.seq, problem: "content changed" };
    prev = hash;
    expected++;
  }
  return { valid: true, events: expected - 1, head_hash: prev };
}`;

/** What row level security says for each table. A test compares this to pg_policies. */
export const rlsTable: { table: string; sees: "workspace" | "workspace and mode"; canDo: string }[] = [
  { table: "people", sees: "workspace", canDo: "Read. Update `delegate_to` and `delegate_until` only." },
  { table: "authority", sees: "workspace", canDo: "Read." },
  { table: "agents", sees: "workspace", canDo: "Read. Update `status`, `watch_only`, `limits` and `model` only." },
  { table: "policies", sees: "workspace", canDo: "Read." },
  { table: "policy_versions", sees: "workspace", canDo: "Read." },
  { table: "workspace_settings", sees: "workspace", canDo: "Read." },
  { table: "actions", sees: "workspace and mode", canDo: "Read, insert. Update lifecycle columns only." },
  { table: "decisions", sees: "workspace and mode", canDo: "Read, insert." },
  { table: "decision_undos", sees: "workspace and mode", canDo: "Read, insert." },
  { table: "record_events", sees: "workspace and mode", canDo: "Read, insert." },
  { table: "questions", sees: "workspace and mode", canDo: "Read, insert. Update `answer` and `answered_at` only." },
  { table: "idempotency_keys", sees: "workspace and mode", canDo: "Read, insert, update, delete." },
  { table: "replay_runs", sees: "workspace and mode", canDo: "Read, insert." },
  { table: "replay_items", sees: "workspace and mode", canDo: "Read, insert." },
  { table: "payment_connections", sees: "workspace and mode", canDo: "Read every column but the sealed secret. Update `last_event_at` only. Connect and disconnect through a door that checks who asks." },
  { table: "payment_events", sees: "workspace and mode", canDo: "Read, insert." },
  { table: "money_explanations", sees: "workspace and mode", canDo: "Read, insert." },
  { table: "tasks", sees: "workspace and mode", canDo: "Read, insert. Update the autonomy level and its limit only." },
  { table: "cases", sees: "workspace and mode", canDo: "Read, insert. Update to add the AI's captured steps and the outcome." },
  { table: "holds", sees: "workspace and mode", canDo: "Read, insert. Update the decision columns only, once." },
  { table: "shadow_runs", sees: "workspace and mode", canDo: "Read, insert." },
  { table: "mcp_proxies", sees: "workspace and mode", canDo: "Read, insert, update. The upstream's headers are sealed; only their last characters are readable." },
];

/** Tables the request role has no access to at all. A test checks it holds no privilege on them. */
export const unreachableTables = ["workspaces", "api_keys", "sessions", "rate_buckets"];

/** Append-only tables. A test tries to change a row in each, as the owner. */
export const appendOnlyTables = ["record_events", "decisions", "policy_versions", "decision_undos", "payment_events", "money_explanations"];

/** Every event type the API writes. A test greps the server for this list. */
export const eventTypes: [string, string, string][] = [
  ["action.proposed", "The action's id", "An agent asked. Holds the agent, action type, amount, customer and metadata exactly as sent."],
  ["action.waiting", "The action's id", "It needs a person. Holds who, why, and the policy version that sent it there."],
  ["action.escalated", "The action's id", "Its person did not decide in time, so it moved to the next one."],
  ["decision.made", "The decision's id", "A policy, a person or a timeout answered it."],
  ["decision.undone", "The decision's id", "The person who decided took it back within the undo window."],
  ["question.asked", "The question's id", "A person asked the agent something from the case."],
  ["question.answered", "The question's id", "The agent answered, once. The answer joins the case."],
  ["delegation.set", "The person's id", "Someone handed their approvals to someone else, until a date."],
  ["delegation.ended", "The person's id", "The delegation was ended early."],
  ["key.rotated", "The old key's id", "A key was replaced. Holds which key did it, and both hints. Never a key or a hash."],
  ["key.revoked", "The key's id", "A key was stopped. Holds which key did it, and the hint."],
  ["agent.connected", "The agent's id", "An agent was connected. Holds who connected it, where it runs, its limits and whether it started in Watch only."],
  ["agent.updated", "The agent's id", "A limit, Watch only or the agent's status changed. Holds what changed."],
  ["policy.published", "The policy's id", "A new policy version went live."],
  ["authority.changed", "The person's id", "What someone may approve changed. Holds who changed it, before and after."],
  ["task.created", "The task's id", "A task was set up to be tested. Holds who, its name, the bar and the fields it is graded on."],
  ["cases.imported", "The task's id", "Cases were imported, past or live. Holds who, how many, and how many were already there."],
  ["case.action_captured", "The case's id", "The agent tried an action. Warg recorded it and answered it by the workflow's level: captured, held for a person, or allowed. Warg sends nothing itself. Holds the step, what it set and the answer."],
  ["autonomy.changed", "The workflow's id", "A person moved the workflow on the autonomy ladder. Holds who, from and to which level, the limit, and the proven accuracy that allowed it."],
  ["autonomy.stepped_down", "The workflow's id", "The evidence stopped supporting the level, and Warg moved the workflow to Approve each. Holds from, to, the limit and why."],
  ["mcp.connected", "The workflow's id", "A person pointed the workflow's MCP proxy at the agent's real server. Holds who, the address, the tools named as reads and writes, and each header's last characters. Never a header's value."],
  ["run.started", "The run's id", "A person started a shadow run on a workflow. Holds who, the workflow, its window and the workflow's level when it began."],
  ["dataset.exported", "The workflow's id", "Someone exported outcome-checked cases from a workflow. Holds who, which dataset and how many rows."],
  ["case.team_logged", "The case's id", "A person logged what they did on a case in Warg: the decision in the workflow's fields, and any note. Holds who."],
  ["hold.decided", "The hold's id", "A person approved or rejected an action the agent was holding for. Holds who, the case, the step and the reason."],
  ["case.outcome", "The case's id", "What really happened arrived. Holds the outcome and the grades before and after, so a reversal shows."],
  ["workspace.updated", "The workspace's id", "The approval timeout changed. Holds who changed it, before and after."],
  ["workspace.set_up", "The workspace's id", "Its owner finished onboarding. Holds who, the workspace's name and how many people they added."],
];

/* ------------------------------------------------------------------------------------------------------- Pages */

export const engineeringPages: EngineeringPage[] = [
  {
    slug: "architecture",
    group: "Overview",
    title: "Architecture",
    description: "How a check moves through Warg, which guarantees hold where, and why they are enforced in the database rather than in application code.",
    blocks: [
      { p: "Warg sits in the path of an action: an agent asks before it acts, and acts only on the answer. So the system has two jobs that pull against each other. It must answer fast, because an agent is waiting. And it must never be wrong in the dangerous direction, because the answer moves money." },
      { p: "The design follows from one question, asked of each guarantee: what happens if the code above it has a bug? Where the answer is \"the guarantee breaks\", the guarantee moves down a layer, into Postgres, where a bug above cannot reach it." },
      { flow: { caption: "The path of a check. Everything from the outlined step to the commit happens in one transaction, or not at all.", rows: [
        [{ title: "Agent", body: "Your code, or a vendor's, through the SDK or HTTP." }],
        [{ title: "Edge of the API", body: "Key shape, SHA-256 lookup, scope, rate limit, body size, strict schema. No tenant data touched yet." }],
        [{ title: "Transaction, as `warg_app`", body: "Row level security on, scoped to one workspace and mode.", accent: true }],
        [{ title: "Idempotency claim", body: "Waits on a concurrent retry." }, { title: "Load", body: "Agent, policies at their latest version, approval chain." }, { title: "`decide()`", body: "Pure. No database, no clock." }, { title: "Write", body: "Action, decision and hash-chained events." }],
        [{ title: "Commit, then answer", body: "An answer the agent receives is always already on the record." }],
      ] } },
      { h2: "The four layers" },
      { table: { head: ["Layer", "Lives in", "What it holds", "Why there"], rows: [
        ["Decision", "`server/core/decide.ts`", "Every rule about what the answer is.", "Pure functions, so each rule is tested alone, and the answer is the same in a test, a replay and production."],
        ["Record", "`server/core/record.ts`, `canonical.ts`", "The format and the verifier.", "No dependencies, so anyone can reimplement and check it. See [the record](/docs/architecture/record)."],
        ["API", "`server/api/*`", "Authentication, validation, transactions, the order of writes.", "Thin. It should be possible to read one handler top to bottom."],
        ["Database", "`server/db/migrations/*`", "Tenant isolation, append-only rules, who may change what.", "A forgotten filter or a bad deploy cannot break these. See [tenancy](/docs/architecture/tenancy)."],
      ] } },
      { h2: "Design rules" },
      { h3: "When Warg cannot be sure, it never approves" },
      { p: "Every path through `decide()` that lacks positive evidence ends at a person, or at a block if no person can decide. There is no default-approve branch to reach by accident. [The decision engine](/docs/architecture/decision-engine) lists each case, and a test runs that list." },
      { h3: "An answer and its record are one write" },
      { p: "The action, the decision, the events and the idempotency key commit in a single transaction. There is no queue, no outbox and no background writer between them, so there is no window in which an agent holds an answer the record does not. A crash at any point rolls everything back, and the agent's retry starts clean." },
      { h3: "Agents cannot approve themselves" },
      { p: "Deciding needs the `people:decide` scope, which API keys cannot hold: it is granted only to a signed-in session, in code, and it is not in the list of scopes a key can be created with. An agent holding its own key has no path to approving what it proposed." },
      { h3: "The record shows change, and says what it cannot show" },
      { p: "A hash chain detects edits, removals and reordering. It does not, alone, detect the newest events being cut off, or a full rewrite by someone with owner access to the database. [What the chain proves](/docs/architecture/record#what-it-proves-and-what-it-does-not) is stated exactly, along with what closes each gap." },
      { h2: "What the stack is, and why" },
      { table: { head: ["Choice", "Reason"], rows: [
        ["Postgres", "Row level security, triggers, advisory locks and transactional DDL do real work here. One datastore means one transaction boundary, which is what makes the answer and the record atomic."],
        ["Plain SQL migrations", "The schema is a security boundary, so it is reviewed as written, with no ORM between the reader and the policy. Each file runs once, in its own transaction, in name order."],
        ["An embedded Postgres in tests", "Tests run the same migrations, triggers and policies as production on PGlite, which is real Postgres compiled to WebAssembly. A test of row level security that used a mock would prove nothing."],
        ["Time-sorted ids", "Ten characters of milliseconds and twelve random ones, so lists page on the id alone, and two servers mint ids without coordinating."],
        ["No dependencies in the SDK", "It sits in the path of a payment in someone else's process. It has less to audit, and nothing to break it from upstream."],
      ] } },
      { h2: "Read on" },
      { cards: [
        { title: "The life of a check", body: "Every step of `POST /v1/checks`, in order, with the failure at each.", href: "/docs/architecture/check-lifecycle" },
        { title: "The decision engine", body: "The precise semantics of `decide()`, as a table that a test runs.", href: "/docs/architecture/decision-engine" },
        { title: "The record", body: "The format, byte for byte, and what it can and cannot prove.", href: "/docs/architecture/record" },
        { title: "Failure modes", body: "What happens when each part of this goes down.", href: "/docs/architecture/failure-modes" },
      ] },
    ],
  },
  {
    slug: "architecture/check-lifecycle",
    group: "Core",
    title: "The life of a check",
    description: "Every step of POST /v1/checks in order: what each one does, what it can refuse, and where the transaction starts and ends.",
    blocks: [
      { p: "`POST /v1/checks` is the only call an agent must make. This is what happens inside it, in the order it happens." },
      { seq: { caption: "A check that needs a person. Nothing is visible to any other transaction until the commit.", actors: ["Agent", "API", "Postgres", "Person"], steps: [
        { from: 0, to: 1, label: "POST /v1/checks, Idempotency-Key" },
        { from: 1, to: 2, label: "warg_authenticate(sha256(key))" },
        { from: 1, to: 2, label: "warg_rate_hit(key, bucket)" },
        { from: 1, to: 2, label: "BEGIN; SET LOCAL ROLE warg_app", accent: true },
        { from: 1, to: 2, label: "claim idempotency key" },
        { from: 1, to: 2, label: "load agent, policies, chain" },
        { self: 1, label: "decide(): pure" },
        { from: 1, to: 2, label: "insert action; append events" },
        { from: 1, to: 2, label: "store response; COMMIT", accent: true },
        { from: 1, to: 0, label: "send_to_person, timeout_at, hash", back: true },
        { from: 1, to: 3, label: "appears in the queue on next read", back: true },
      ] } },
      { h2: "Before the transaction" },
      { p: "These steps touch no tenant data. Anything refused here costs almost nothing and reveals nothing." },
      { table: { head: ["Step", "Checks", "Refuses with"], rows: [
        ["Key shape", "`wk_live_` or `wk_test_`, then exactly 32 alphanumerics, before the database is touched.", "`401 unauthorized`"],
        ["Key lookup", "`warg_authenticate` finds the SHA-256 of the key among keys not revoked. It is `SECURITY DEFINER`, because the request role cannot read `api_keys`.", "`401 unauthorized`"],
        ["Scope", "The key must hold `checks:write`.", "`403 forbidden`"],
        ["Rate limit", "One counter per key, bucket and second, incremented atomically. A hundred per second for checks.", "`429 rate_limited`, `Retry-After`"],
        ["Body", "At most 64 KB of valid JSON, with no NUL and no lone surrogate, since `jsonb` cannot store those and a later failure would be worse.", "`400 invalid_request`"],
        ["Schema", "A strict object: an unknown field is refused, not ignored, so a misspelled `ammount` can never look like an action with no amount. `amount` is a positive integer of cents, and is required for money actions. `metadata` is at most 20 keys and 8 KB.", "`400 invalid_request`, with `param`"],
      ] } },
      { h2: "Inside the transaction" },
      { h3: "1. Become the caller" },
      { code: "SET LOCAL ROLE warg_app;\nSELECT set_config('warg.workspace_id', $1, true),\n       set_config('warg.mode', $2, true);", title: "server/api/auth.ts" },
      { p: "Both are local to the transaction, so a pooled connection carries nothing to the next request. From here on, row level security decides what exists. If either setting were somehow missing, the policies compare against null and every table is empty: it fails closed." },
      { h3: "2. Claim the idempotency key" },
      { p: "If the request has an `Idempotency-Key`, Warg clears any expired row for it, then inserts. `INSERT ... ON CONFLICT DO NOTHING` is what makes this correct under a race: if another transaction holds the same key uncommitted, Postgres blocks this insert until that transaction ends. [Idempotency and races](/docs/architecture/concurrency) walks through each outcome." },
      { h3: "3. Load what the decision needs" },
      { p: "The agent, by id. Then the action policies that apply: type `action`, this action type in `action_types`, and `agent_ids` either empty or containing this agent, each at its highest published version. Then the approval chain, with each person's authority and any delegation currently running." },
      { h3: "4. Decide" },
      { p: "`decide()` takes those as plain values and returns the answer. It does no I/O and reads no clock, which is why [its behaviour can be stated as a table](/docs/architecture/decision-engine)." },
      { h3: "5. Write" },
      { list: [
        "**Always:** a row in `actions`, and an `action.proposed` event holding the request as sent.",
        "**If a person must decide:** an `action.waiting` event, and `timeout_at` on the action, from the workspace's setting.",
        "**Otherwise:** a `decision.made` event, a row in `decisions` carrying that event's hash, and the action pointed at its decision.",
        "**If there was a key:** the exact response body, stored against it for replay.",
      ] },
      { p: "Each event takes the chain's advisory lock, so a check holds its workspace's chain from its first event to its commit. [The record](/docs/architecture/record#one-writer-at-a-time) explains why that is the right trade." },
      { h3: "6. Commit, then answer" },
      { p: "The response is sent only after the commit returns. So a response in an agent's hands means the record has it. The reverse can happen: a commit succeeds and the response is lost on the way back. That is what the idempotency key is for, and it is why the SDK always sends one." },
      { h2: "The response" },
      { code: '{\n  "id": "act_01k7xq4m9pzt3h8wvn2c6r",\n  "object": "check",\n  "outcome": "send_to_person",\n  "reason": "A person needs to review this.",\n  "to": "Daniel Okafor",\n  "to_id": "usr_daniel",\n  "decision": null,\n  "timeout_at": "2026-10-18T18:00:00.000Z",\n  "hash": "9f2c1e04b7a35d68...",\n  "livemode": true\n}', title: "Response" },
      { table: { head: ["Field", "What to do with it"], rows: [
        ["`outcome`", "Act only on this. `approve`: go ahead. `safer`: carry out `instead`. `block`: do not. `send_to_person`: wait."],
        ["`reason`", "Written to be shown to a customer. Never contains anything from `metadata`."],
        ["`hash`", "The hash of the last event this check wrote. Log it next to your own record of the action to tie the two together."],
        ["`would_have`", "Only in Watch only: what Warg would have said if it were on."],
      ] } },
    ],
  },
  {
    slug: "architecture/decision-engine",
    group: "Core",
    title: "The decision engine",
    description: "The exact semantics of decide(): the order of evaluation, how policies combine, how limits apply, how missing facts are handled, and who gets chosen.",
    blocks: [
      { p: "`decide()` is a pure function in `server/core/decide.ts`. The same inputs always give the same answer, with no database and no clock. Rules about what the answer should be live here and nowhere else." },
      { code: "type DecideInput = {\n  action: ActionType;\n  amount?: number;                   // cents, for money actions\n  metadata?: Record<string, unknown>; // can add facts, cannot replace the amount\n  agent: { status: \"active\" | \"paused\"; watch_only: boolean; limits: Record<string, number> };\n  policies: DecidePolicy[];           // those that apply, at their latest versions\n  chain: DecidePerson[];              // first asked first\n};", title: "The whole input" },
      { h2: "Order of evaluation" },
      { steps: [
        { title: "Paused", body: "A paused agent's action is blocked. Nothing else is looked at." },
        { title: "Facts", body: "Metadata becomes facts: strings and numbers as they are, booleans as `yes` or `no`, anything else ignored. Then `amount` is set from the request, in dollars, overwriting whatever metadata said." },
        { title: "Policies", body: "Every applicable policy runs on its own. The strictest result stands: `block`, then `send_to_person`, then `safer`, then `approve`. On a tie, the first by policy id." },
        { title: "Limits", body: "Only if the policies produced nothing, or `approve`. If the action cannot be measured against its limit, it goes to a person. If it is over, it goes to a person. If it is within the limit and no policy spoke, the limit approves it." },
        { title: "The default", body: "Neither a policy nor a limit spoke. It goes to a person." },
        { title: "Who decides", body: "If the answer is `send_to_person`, Warg picks someone. If nobody can decide, the answer becomes `block`." },
        { title: "Watch only", body: "Last of all. If the agent is in Watch only, the answer sent back is `approve`, and the real one is kept in `would_have`." },
      ] },
      { note: "A `safer` answer is not checked against the limit: the limit step applies only to `approve`. A policy that offers a safer version is itself the statement of what is acceptable." },
      { h2: "One policy's answer" },
      { p: "A policy is an ordered list of steps. Each step is some conditions, all of which must hold, and an outcome. The first step whose conditions all hold decides. If no step matches, the policy approves." },
      { h3: "Missing facts" },
      { p: "This is the one place the engine deliberately departs from the policy preview in the editor. The preview treats a missing fact as \"no match\", which is the right way to preview. For a real decision, that would be dangerous: the step not matched might be the one that blocks." },
      { code: "for (const rule of rulesOf(policy.nodes)) {\n  const missing = rule.conditions.filter((c) => unusable(c.field, facts));\n  const known = rule.conditions.filter((c) => !unusable(c.field, facts));\n\n  if (!known.every((c) => holds(c, facts))) continue;  // ruled out by what we do know\n  if (missing.length) return sendToPerson(missing);    // cannot rule it out\n  break;                                               // this step matches\n}", title: "server/core/decide.ts, simplified" },
      { p: "So a step is skipped only if a fact Warg does have rules it out. A fact is unusable if it is absent, or if the field is numeric and the value is not a finite number." },
      { h3: "Conditions" },
      { table: { head: ["Field", "Kind", "Comes from"], rows: [
        ["`amount`", "Money, in dollars", "The request. Cents are converted. Never from metadata."],
        ["`rate`", "Percent", "`metadata.rate`"],
        ["`audience`", "Number", "`metadata.audience`"],
        ["`customer_tenure_years`", "Years", "`metadata.customer_tenure_years`"],
        ["`repeat_contacts`", "Number", "`metadata.repeat_contacts`"],
        ["`date_confirmed`", "Yes or no", "`metadata.date_confirmed`, a boolean"],
        ["`system`", "Text", "`metadata.system`"],
        ["`message`", "Text", "`metadata.message`"],
      ] } },
      { p: "Numeric fields take `gt`, `gte`, `lt`, `lte`, `eq` and `neq`. Text fields compare case-insensitively, with `eq`, `neq`, `contains` and `not_contains`." },
      { h2: "The table" },
      { p: "These rows are the specification. `tests/docs-engineering.test.ts` reads this exact list and runs each row through `decide()`, so if the behaviour changes, this page has to change with it." },
      { decisionTable: true },
      { h2: "What a limit measures" },
      { table: { head: ["Action", "Measured by"], rows: [
        ["`refund`, `store_credit`, `goodwill_payment`, `discount`, `purchase_order`", "`amount`, in cents"],
        ["`email_send`", "`metadata.audience`, a count of recipients"],
        ["`access_grant`, `customer_promise`", "Nothing. A limit set on these cannot be measured, so each goes to a person."],
      ] } },
      { h2: "Who decides" },
      { p: "The chain is everyone with a `chain_position`, lowest first. A person is eligible if their authority for this action type covers the amount: their maximum is at least the amount, or null for no maximum. Having no entry for an action type means no authority over it." },
      { list: [
        "**A policy can name a target:** a person's id or name, or a group. The first eligible match gets it. If nobody matching is eligible, it goes to the first eligible person in the chain.",
        "**Delegation replaces a person in place.** If they have delegated, the delegate stands in their spot, for up to the lower of the two authorities. Above that, the slot is skipped and the action climbs. Both names go on the record.",
        "**Nobody eligible means block,** with the reason `No one here can approve this.` Sending it to a queue nobody could ever clear would only delay the same answer by a timeout.",
      ] },
      { h2: "Why it is pure" },
      { list: [
        "**Testing.** Each rule above is one assertion, with no database. The test suite covers the combinations far more cheaply than end-to-end tests could.",
        "**Replay.** The [shadow report](/docs/shadow-mode) asks what Warg would have done. An engine with no hidden inputs can answer that honestly.",
        "**Review.** Everything that can affect an answer is visible in the input type above.",
      ] },
    ],
  },
  {
    slug: "architecture/action-lifecycle",
    group: "Core",
    title: "Action states",
    description: "The state machine of an action: every status, every transition, the event each one writes, and the undo window.",
    blocks: [
      { p: "An action has one `status`, and moves between them only through the transitions below. Each transition happens in one transaction, together with the event that records it." },
      { table: { head: ["From", "To", "Trigger", "Event written"], rows: [
        ["(new)", "`approved`", "`decide()` answered `approve` or `safer`", "`action.proposed`, `decision.made`"],
        ["(new)", "`blocked`", "`decide()` answered `block`", "`action.proposed`, `decision.made`"],
        ["(new)", "`waiting`", "`decide()` answered `send_to_person`", "`action.proposed`, `action.waiting`"],
        ["`waiting`", "`approved`", "A person approved or changed it", "`decision.made`"],
        ["`waiting`", "`rejected`", "A person rejected it", "`decision.made`"],
        ["`waiting`", "`waiting`", "Timeout, first time, with someone left in the chain", "`action.escalated`"],
        ["`waiting`", "`rejected`", "Timeout, second time, or with no one left", "`decision.made`, decided by `timeout`"],
        ["`approved` or `rejected`", "`waiting`", "Undo within 10 seconds, by the person who decided", "`decision.undone`"],
      ] } },
      { p: "`blocked` is final, and so is `approved` or `rejected` once its undo window has passed. An action a policy decided has no undo window at all. The schema also has a `reversed` status, reserved for reversing a payment after the fact. No code path sets it yet." },
      { h2: "Decisions are never changed" },
      { p: "The `decisions` table is append-only, enforced by a trigger. So an undo does not edit or delete anything. It adds a row to `decision_undos`, and clears `actions.decision_id`. If the action is decided again, it gets a second row in `decisions`. `actions.decision_id` always says which one stands, and the record holds the whole story." },
      { h2: "The undo window" },
      { p: "A person's decision carries `final_at`, ten seconds after `decided_at`. Until then the person who made it can take it back. That creates one obligation for anything acting on a decision:" },
      { note: "Do not act on a person's decision until `final_at` has passed. `waitForDecision` in the SDK does this for you, and it reads the action again after waiting, because the decision may have been undone in those seconds.", tone: "warning" },
      { code: "for (;;) {\n  const action = await this.actions.retrieve(actionId);\n  if (action.status !== \"waiting\" && action.decision) {\n    const decision = await this.decisions.retrieve(action.decision);\n    const left = new Date(decision.final_at).getTime() - Date.now();\n    if (left <= 0) return { status: action.status, decision };\n    if (Date.now() + left > deadline) return { status: \"waiting\" };\n    await sleep(left + 50);\n    continue; // It may have been undone in those seconds, so read it again.\n  }\n  if (Date.now() + every > deadline) return { status: \"waiting\" };\n  await sleep(every);\n}", title: "packages/sdk/src/index.ts" },
      { p: "A deadline reached returns `{ status: \"waiting\" }`, not an error and not an answer. The action is still undecided, and your agent must not act on it." },
      { h2: "Who may decide" },
      { list: [
        "**To approve:** your authority for this action type must cover the amount. For a change, it must cover the changed amount, not the original.",
        "**To reject:** any authority over this action type is enough, whatever the amount. Saying no to something large should not need the power to say yes to it.",
        "**Not only the assignee.** Anyone with the authority can decide. The assignee is who is asked, not the only one allowed.",
        "**Every decision has a reason.** The API refuses one without it.",
      ] },
      { h2: "Timeouts" },
      { p: "Each waiting action has a `timeout_at`, set from the workspace's `approval_timeout_minutes`: 240 by default, between 60 and 1,440. Silence never approves." },
      { steps: [
        { title: "First expiry", body: "If an able person remains after the current one in the chain, the action moves to them, the clock restarts, and `escalated` is set. It escalates only once." },
        { title: "Second expiry, or no one left", body: "A `decision.made` event with outcome `reject` and `decided_by` of `timeout`. The agent hears a rejection." },
      ] },
      { p: "A sweep does this work: `warg_due_timeouts` lists what is due across workspaces, returning only ids, and each action is then settled in its own transaction, as that workspace, so one bad row cannot hold up the rest. Each one takes `FOR UPDATE SKIP LOCKED` and re-checks that it is still due, which makes the sweep safe to run on any schedule, and from two places at once. A person deciding at the same moment simply wins or loses the row lock." },
      { h2: "Two people at once" },
      { p: "Deciding takes `SELECT ... FOR UPDATE` on the action. The second person blocks for an instant, then sees a status that is no longer `waiting`, and gets `409 already_decided`. There is no moment when both succeed." },
    ],
  },
  {
    slug: "architecture/record",
    group: "Core",
    title: "The record",
    description: "The record's format byte for byte, how it is written, how to verify it without trusting Warg, and exactly what it can and cannot prove.",
    blocks: [
      { p: "The record is an append-only sequence of events, one chain per workspace and mode. Each event's hash covers its own content and the previous event's hash, so a change to any event breaks every hash after it. This page specifies the format completely enough to reimplement." },
      { h2: "An event" },
      { table: { head: ["Field", "Type", "Meaning"], rows: [
        ["`workspace_id`", "string", "The workspace. Part of the hash, so an event cannot be moved to another chain."],
        ["`mode`", "`live` or `test`", "Each mode has its own chain."],
        ["`seq`", "integer", "Position in the chain, from 1, with no gaps."],
        ["`id`", "string", "`evt_` and a time-sorted id."],
        ["`type`", "string", "What happened. See the catalogue below."],
        ["`subject`", "string", "The id of the thing it happened to."],
        ["`occurred_at`", "string", "ISO 8601 in UTC, milliseconds, stored as text so that it reads back byte for byte."],
        ["`payload`", "object", "Everything else, as JSON."],
        ["`prev_hash`", "hex string", "The previous event's `hash`. Not hashed as content: it is hashed as the prefix."],
        ["`hash`", "hex string", "This event's hash."],
      ] } },
      { h2: "The hash" },
      { code: 'hash = hex(SHA-256(prev_hash + "\\n" + canonical(content)))', title: "The whole rule" },
      { p: "`content` is the event without `prev_hash` and `hash`. The first event's `prev_hash` is 64 zeros." },
      { h3: "Canonical form" },
      { p: "Postgres does not keep key order in `jsonb`, so a value read back may not be the bytes that were written. Canonical form makes the bytes a function of the content alone." },
      { list: [
        "Object keys are sorted at every level, by UTF-16 code unit, which is the order of JavaScript's default sort.",
        "No whitespace outside strings.",
        "Strings and finite numbers are encoded as `JSON.stringify` encodes them. A non-finite number is refused.",
        "A key whose value is `undefined` is dropped. An `undefined` in an array becomes `null`.",
        "Payloads go through a JSON round trip before hashing, so what is hashed is exactly what `jsonb` will hold and return.",
      ] },
      { h3: "A worked example" },
      { p: "Use this to check another implementation." },
      { code: JSON.stringify(workedEvent.content, null, 2), title: "Content, with a prev_hash of 64 zeros" },
      { code: workedEvent.canonical, title: "Its canonical form" },
      { code: workedEvent.hash, title: "Its hash" },
      { h2: "Verify it without trusting Warg" },
      { p: "`GET /v1/record/verify` recomputes the chain on Warg's side, which is convenient and proves little, because you are trusting the thing being checked. To check it properly, read the events and compute it yourself. A test runs this exact code against a real chain, and against tampered ones." },
      { code: VERIFY_SNIPPET, title: "verify.mjs" },
      { code: 'import { Warg } from "@trywarg/sdk";\n\nconst warg = new Warg();\nconst events = [];\nlet cursor;\ndo {\n  const page = await warg.record.events({ limit: 100, cursor });\n  events.push(...page.data);\n  cursor = page.next_cursor ?? undefined;\n} while (cursor);\n\nconsole.log(verifyChain(events));', title: "Run it over your whole record" },
      { h2: "What it proves, and what it does not" },
      { table: { head: ["If someone", "Is it detected?", "How"], rows: [
        ["Edits an event's content", "Yes", "Its hash no longer matches."],
        ["Edits an event and recomputes its hash", "Yes", "The next event's `prev_hash` no longer matches."],
        ["Removes an event from the middle", "Yes", "`seq` has a gap, and the link breaks."],
        ["Swaps two events", "Yes", "`seq` and the links both break."],
        ["Moves an event to another workspace", "Yes", "`workspace_id` is part of the hash."],
        ["Cuts the newest events off the end", "Only with a head hash kept elsewhere", "What remains is still a valid chain."],
        ["Rewrites the whole chain from some point, with owner access", "Only with a head hash kept elsewhere", "SHA-256 has no secret, so anyone can recompute it."],
        ["Had an agent lie in `metadata`", "No", "The record shows what was said, not that it was true."],
      ] } },
      { p: "The last three matter. The first two of them have the same remedy: **keep the head hash somewhere Warg cannot write**. `verifyChain` returns it. Store it on a schedule, in your own system, and any later rewrite must either disagree with it or fail to contain it. Warg does not yet publish its head hashes anywhere outside itself, so today this step is yours." },
      { p: "The third is outside what any log can do. Comparing what was approved with what the payment system really did is a separate check against a separate source: [money checks](/docs/money-checks)." },
      { h2: "What guards it inside the database" },
      { list: [
        "**Append only.** Triggers refuse `UPDATE`, `DELETE` and `TRUNCATE` on `record_events`, `decisions` and `policy_versions`, and refuse `UPDATE` and `DELETE` on `decision_undos`. Triggers fire for the table's owner too.",
        "**Least privilege.** The request role has only `SELECT` and `INSERT` on the record.",
        "**One transaction.** An event commits with the change it describes, or neither does.",
      ] },
      { p: "These stop mistakes and application-level attackers. An owner of the database can disable a trigger. That is why the chain exists as well, and why the head hash should leave the building." },
      { h2: "One writer at a time" },
      { code: "SELECT pg_advisory_xact_lock(hashtextextended('record:' || workspace || ':' || mode, 0));\nSELECT seq, hash FROM record_events WHERE ... ORDER BY seq DESC LIMIT 1;\n-- compute seq + 1 and the hash, then insert", title: "server/api/ledger.ts" },
      { p: "Two transactions must not claim the same `seq`, and each hash depends on the one before it, so writes to one chain are serial by nature. The lock is held until commit, because releasing it earlier would let another writer build on an event that might still roll back." },
      { p: "The cost is that throughput per chain is bounded by how fast one transaction commits. Writers in other workspaces never wait, because each chain has its own lock, and the test and live chains are separate. The primary key on `(workspace_id, mode, seq)` backs this up: if the lock were ever bypassed, the second insert would fail rather than fork the chain." },
      { h2: "Event catalogue" },
      { table: { head: ["Type", "`subject`", "Meaning"], rows: eventTypes.map(([t, s, m]) => [`\`${t}\``, s, m]) } },
    ],
  },
  {
    slug: "architecture/concurrency",
    group: "Core",
    title: "Idempotency and races",
    description: "What each retry and race does, walked through step by step: duplicate requests, lost responses, concurrent deciders and concurrent writers.",
    blocks: [
      { p: "Agents retry. Networks lose responses. Two people look at one queue. Every transaction here runs at Postgres's default isolation level, read committed, and correctness comes from explicit locks at the specific places below, not from a stronger isolation level that would retry whole transactions." },
      { h2: "The locks" },
      { table: { head: ["Lock", "Held on", "Taken for", "Until"], rows: [
        ["Unique index wait", "`idempotency_keys`", "A retry racing its original", "The other transaction ends"],
        ["`pg_advisory_xact_lock`", "One chain", "Assigning `seq` and hashing", "Commit"],
        ["`SELECT ... FOR UPDATE`", "One action or question", "Deciding, undoing, asking, answering", "Commit"],
        ["`FOR UPDATE SKIP LOCKED`", "One action", "The timeout sweep", "Commit"],
      ] } },
      { p: "Locks are always taken in the same order within a request: the action row first, then the chain. A transaction waiting on the chain never holds what another chain-holder needs next, because none of them take a row lock after it." },
      { h2: "Idempotency" },
      { code: "DELETE FROM idempotency_keys WHERE ... AND created_at < now() - interval '24 hours';\nINSERT INTO idempotency_keys (workspace_id, mode, key, request_hash)\nVALUES (...) ON CONFLICT DO NOTHING RETURNING key;\n-- no row returned: someone holds it. Read theirs, and compare request_hash.", title: "claimKey, in the same transaction as the work" },
      { p: "The key and the work share a transaction, so neither can exist without the other. The cases:" },
      { table: { head: ["Situation", "What happens", "Result"], rows: [
        ["First time", "The insert succeeds. The work runs. The response is stored. Commit.", "`200`"],
        ["Retry after the first committed", "The insert conflicts. The stored response is read and returned.", "`200`, `Idempotent-Replayed: true`"],
        ["Retry while the first is still running", "The insert **blocks**, until the first ends. If it committed, as above.", "`200`, replayed, never a second action"],
        ["Retry after the first rolled back", "The blocked insert proceeds, since the row is gone. The work runs fresh.", "`200`"],
        ["First crashed before commit", "Nothing it did exists, so the retry is a first time.", "`200`"],
        ["Same key, different body", "`request_hash` differs. Hashing the canonical body means reordered keys still count as the same body.", "`409 idempotency_conflict`"],
        ["Same key after 24 hours", "The old row is cleared, so it is a new request.", "`200`, a new action"],
      ] } },
      { h3: "Surviving your own crash" },
      { p: "`warg.check()` makes one key per call and keeps it across that call's retries. That covers a lost response. It cannot cover your process dying between the check and the action, because the next process makes a new key. If your agent can restart mid-action, derive the key from your own durable id:" },
      { code: 'const result = await warg.check(params, { idempotencyKey: `refund:${order.id}` });', title: "A key that survives a restart" },
      { h2: "A worked race" },
      { seq: { caption: "An agent times out and retries while its first attempt is still running. One action, two identical answers.", actors: ["Agent", "Attempt 1", "Attempt 2", "Postgres"], steps: [
        { from: 0, to: 1, label: "check, key K" },
        { from: 1, to: 3, label: "INSERT key K" },
        { from: 0, to: 2, label: "timeout; retry, key K" },
        { from: 2, to: 3, label: "INSERT key K: blocks", accent: true },
        { from: 1, to: 3, label: "action, events, response; COMMIT" },
        { from: 3, to: 2, label: "conflict; read stored response", back: true, accent: true },
        { from: 2, to: 0, label: "same answer, Idempotent-Replayed", back: true },
      ] } },
      { h2: "Pagination under writes" },
      { p: "A cursor is the id of the last row returned, not an offset. Ids sort by creation time, so new rows arriving cannot shift the page and make you read one twice. Since ids carry only millisecond precision followed by random characters, rows created in the same millisecond have an arbitrary but stable order." },
    ],
  },
  {
    slug: "architecture/failure-modes",
    group: "Operating it",
    title: "Failure modes",
    description: "What happens when the network, the database, the agent's process or Warg itself fails, and what your agent should do in each case.",
    blocks: [
      { p: "Warg is in the path of actions, so its outage is your decision to make in advance. This page is the list of what can fail and what happens when it does." },
      { h2: "Warg is unreachable" },
      { p: "The SDK makes three attempts by default, each with a 5-second timeout, using the same idempotency key. After that:" },
      { table: { head: ["`onUnreachable`", "Behaviour", "Choose it when"], rows: [
        ["`\"hold\"` (default)", "Throws `WargUnreachableError`. The action does not happen.", "An unchecked action costs more than a stalled agent. This is right for money."],
        ["`\"allow\"`", "Answers `approve`, with `unrecorded: true`, `id: null` and `hash: null`. Calls `onUnrecorded` with the params.", "A stopped agent costs more than an unchecked action, such as low-value replies. Nothing reaches the record, so log it yourself in `onUnrecorded`."],
      ] } },
      { h3: "Retry timing" },
      { code: "wait = random() * min(2000, 200 * 2^attempt)   // milliseconds, full jitter", title: "Between attempts" },
      { p: "Full jitter means many agents failing together do not all return at the same instant. A `Retry-After` header overrides this. `429`, `500`, `502`, `503`, `504` and network errors are retried. Every other status is thrown as a `WargError` immediately, because retrying a `400` cannot help." },
      { note: "A `WargError` for a `400`, `401` or `403` is not an outage, and `onUnreachable: \"allow\"` does not swallow it. A revoked key must stop your agent, not wave it through.", tone: "warning" },
      { h2: "The table" },
      { table: { head: ["Failure", "What happens", "What you see"], rows: [
        ["Network drops the request", "Nothing reached Warg. The retry is a first attempt.", "A normal answer, a little late."],
        ["Network drops the response", "The check committed. The retry replays it.", "The same answer, and `Idempotent-Replayed: true` at the HTTP level."],
        ["Warg's process dies mid-request", "Postgres rolls the transaction back. No action, no event, no key.", "A retry starts clean."],
        ["The database is down", "The request fails before anything is promised.", "`500` or `503`, retried, then `onUnreachable`."],
        ["Warg's database is not configured", "Every endpoint refuses.", "`503 service_unavailable`."],
        ["An unexpected error in a handler", "Logged with the request id. The caller learns nothing internal.", "`500 server_error`, safe to retry with the same key."],
        ["Your process dies after an approval, before acting", "Warg has `approved`, but nothing was carried out.", "Use your own id as the key, so the restarted process gets the same answer. Compare against what really ran with [money checks](/docs/money-checks)."],
        ["Your process dies while waiting for a person", "The decision still happens.", "Call `waitForDecision` again with the same action id. It holds no state."],
        ["Nobody decides", "It escalates once, then rejects.", "`rejected`, decided by `timeout`. Silence never approves."],
        ["The timeout sweep stops running", "Waiting actions stay waiting past `timeout_at`. Nothing gets approved.", "They settle when it resumes. A failure here delays a rejection and cannot cause an approval."],
        ["A rate limit is hit", "`429`, and the request does no work.", "The SDK waits for `Retry-After` and retries."],
      ] } },
      { h2: "How to wrap an action" },
      { p: "The check belongs right next to the side effect, in the tool the model calls, not in the prompt. A model can be argued out of an instruction. It cannot be argued out of a function that throws." },
      { code: 'import { Warg, WargUnreachableError } from "@trywarg/sdk";\n\nconst warg = new Warg();\n\nexport async function refundTool(input: { orderId: string; cents: number; customer: string; reasoning: string }) {\n  const check = await warg.check(\n    { agent: "agt_support", action: "refund", amount: input.cents, customer: input.customer, metadata: { order: input.orderId, reasoning: input.reasoning } },\n    { idempotencyKey: `refund:${input.orderId}` },\n  );\n\n  let cents = input.cents;\n  if (check.outcome === "send_to_person") {\n    const wait = await warg.waitForDecision(check.id!, { timeoutMs: 15 * 60_000 });\n    if (wait.status === "waiting") return { done: false, tell: "This needs a person, and they have not decided yet." };\n    if (wait.status !== "approved") return { done: false, tell: wait.decision.reason };\n    if (wait.decision.instead?.amount) cents = wait.decision.instead.amount;\n  } else if (check.outcome === "block") {\n    return { done: false, tell: check.reason };\n  } else if (check.outcome === "safer") {\n    return { done: false, tell: check.instead!.description };\n  }\n\n  await payments.refund(input.orderId, cents, { idempotencyKey: check.id! });\n  return { done: true, tell: "Refund sent." };\n}', title: "A tool, guarded" },
      { list: [
        "**Pass Warg\'s action id to your payment system** as its idempotency key, so a retried tool cannot pay twice either.",
        "**Change the amount if a person did.** With a change, `decision.instead` is what was approved. The original request was not.",
        "**Let `WargUnreachableError` propagate,** so your framework reports a failed tool. The model should not decide what an outage means.",
      ] },
    ],
  },
  {
    slug: "architecture/tenancy",
    group: "Security",
    title: "Tenant isolation",
    description: "How one workspace is kept from another's data by the database itself, and how test data is kept from live data.",
    blocks: [
      { p: "The usual way to separate tenants is a `WHERE workspace_id = ?` in every query, which means one forgotten filter leaks a customer's data. Warg still writes those filters, but they are not what protects you. Postgres row level security does, under a role the application cannot step out of." },
      { h2: "How a request gets its view" },
      { code: "CREATE FUNCTION warg_workspace() RETURNS text LANGUAGE sql STABLE AS\n  $$ SELECT current_setting('warg.workspace_id', true) $$;\n\nALTER TABLE actions ENABLE ROW LEVEL SECURITY;\nCREATE POLICY tenant ON actions TO warg_app\n  USING (workspace_id = warg_workspace() AND mode = warg_mode());", title: "server/db/migrations/001_core.sql" },
      { p: "Each request's work runs inside `asCaller`, which opens a transaction, runs `SET LOCAL ROLE warg_app`, and sets those two values from the authenticated key. The rest follows from how Postgres applies policies:" },
      { list: [
        "**Reads** see only matching rows. A query for someone else's action id finds nothing, and gets a `404`, the same as an id that does not exist.",
        "**Writes** are checked too. With no separate `WITH CHECK`, Postgres applies the `USING` expression to new rows, so an insert for another workspace fails.",
        "**A missing setting fails closed.** `current_setting(..., true)` returns null, and `workspace_id = null` is never true.",
        "**Nothing leaks across a pooled connection.** `SET LOCAL` and a local `set_config` end with the transaction.",
      ] },
      { h2: "What the request role may do" },
      { p: "Grants are column-level where they can be, so even a request that reaches `UPDATE agents` cannot change an agent's `owner_id`." },
      { table: { head: ["Table", "Visible rows", "Allowed"], rows: rlsTable.map((r) => [`\`${r.table}\``, r.sees === "workspace" ? "One workspace" : "One workspace and mode", r.canDo]) } },
      { p: `It has no privileges at all on ${unreachableTables.map((t) => `\`${t}\``).join(", ")}. It cannot list keys or sessions, even hashed, and cannot read another key's rate counters.` },
      { h2: "The narrow doors" },
      { p: "A few things must happen before a workspace is known, or across workspaces. Each is one `SECURITY DEFINER` function with a pinned `search_path`, doing one narrow thing:" },
      { table: { head: ["Function", "Does", "Returns"], rows: [
        ["`warg_authenticate(hash)`", "Finds a key by its hash, if not revoked or past its overlap.", "That key's id, workspace, mode and scopes."],
        ["`warg_list_keys(hash)`", "Lists keys in the calling key's workspace and mode. Needs `keys:write`.", "Ids, hints and dates. Never a key or a hash."],
        ["`warg_rotate_key(hash, ...)`", "Replaces a key in the calling key's workspace and mode. Needs `keys:write`.", "The new key's details."],
        ["`warg_revoke_key(hash, id)`", "Stops a key in the calling key's workspace and mode. Needs `keys:write`.", "Its id, hint and when it stopped."],
        ["`warg_record_chains()`", "Lists each record chain, across workspaces, for the export.", "Ids and head positions only."],
        ["`warg_session(hash)`", "Finds a session by its hash, if live.", "That session's person and workspace."],
        ["`warg_end_session(hash)`", "Revokes a session, given its token's hash.", "Nothing."],
        ["`warg_rate_hit(key, bucket)`", "Counts one request in the current second.", "The count."],
        ["`warg_due_timeouts(batch)`", "Lists actions past their timeout, across workspaces.", "Ids only. The work runs per workspace."],
        ["`warg_add_lead(...)`", "Saves a contact form. The login can add a lead, never read one.", "Nothing."],
      ] } },
      { h2: "Test and live" },
      { p: "Modes share configuration and separate activity. A `wk_test_` key sees the same agents, policies and people, so a test exercises your real setup. Actions, decisions, questions, idempotency keys and the record are filtered by mode too, by the same policies, and each mode has its own hash chain. A test key cannot read a live action, and a test event can never appear in a live chain." },
      { h2: "Two logins, in production" },
      { p: "The login the server runs under has no rights beyond `warg_app`, and it can never read or change keys, sessions or leads directly. Row level security is what contains a query that forgets its filter. It would not contain arbitrary injected SQL, which could call `set_config` and name another workspace, so injection is kept out at the source: every query is parameterized. Migrations and administration, such as creating a workspace or a key, use a separate owner login that the API never holds." },
      { p: "The owner role is not subject to these policies, because the tables do not use `FORCE ROW LEVEL SECURITY`. That is what lets administration work, and it is why that login stays out of the request path." },
    ],
  },
  {
    slug: "architecture/authentication",
    group: "Security",
    title: "Keys and sessions",
    description: "The two kinds of caller, how each credential is made and stored, and the separation that keeps an agent from approving its own actions.",
    blocks: [
      { p: "Warg has two kinds of caller, and they can do different things by design. An agent uses an API key. A person uses a session. There is no key that can do what a person does." },
      { table: { head: ["", "API key", "Session"], rows: [
        ["Form", "`wk_live_` or `wk_test_`, then 32 alphanumerics", "`ws_`, then 32 alphanumerics"],
        ["Randomness", "About 190 bits", "About 190 bits"],
        ["Stored as", "SHA-256 only", "SHA-256 only"],
        ["Sent as", "`Authorization: Bearer`", "`HttpOnly` cookie, or `Authorization: Bearer`"],
        ["Lifetime", "Until revoked", "12 hours, or until signed out"],
        ["Can propose actions", "With `checks:write`", "No"],
        ["Can decide actions", "Never", "Within that person's authority"],
      ] } },
      { h2: "How a credential is made" },
      { p: "Characters come from `crypto.randomBytes` by rejection sampling: bytes of 248 and above are discarded before taking the remainder modulo 62, so every character is exactly equally likely. A plain modulo would favour the first few letters of the alphabet." },
      { h2: "Why SHA-256, and not a password hash" },
      { p: "Password hashes such as bcrypt or Argon2 are slow on purpose, because passwords have little entropy and an attacker with the hash can guess them. These credentials have about 190 bits of randomness, which no amount of guessing covers, so a slow hash would add latency to every check and no safety. A fast hash still means a copy of Warg's database does not contain a single working key." },
      { p: "It also removes timing as a concern: lookup is by hash, so a timing difference in the comparison could reveal only something about a hash the attacker can compute anyway." },
      { h2: "Scopes" },
      { table: { head: ["Scope", "Allows", "Held by"], rows: [
        ["`checks:write`", "Create checks. Read and answer questions.", "Keys"],
        ["`records:read`", "Read actions, decisions, agents and the record.", "Keys, sessions"],
        ["`agents:write`", "Change limits, Watch only and status.", "Keys"],
        ["`keys:write`", "List, rotate and revoke keys in its own workspace and mode.", "Keys created with it"],
        ["`people:decide`", "Decide, undo, ask, delegate.", "Sessions only"],
      ] } },
      { p: "An agent's key should hold only `checks:write`, plus `records:read` if it uses `waitForDecision`. A key holding only `checks:write` that leaks can propose actions, each of which still goes through every policy and limit. It cannot read your record or raise a limit." },
      { h2: "Sessions in the browser" },
      { list: [
        "**The session cookie is `HttpOnly`,** so a script on the page cannot read it, and `SameSite=Lax` and `Secure`. A second, non-secret cookie tells the page to expect one.",
        "**Cross-site requests are refused.** A browser attaches cookies to requests other sites trigger, so anything that changes data with a cookie must carry an `Origin` matching the host.",
        "**Signing out ends the session on the server,** so a copied cookie stops working too.",
      ] },
      { h2: "Rate limits" },
      { p: "Counted in Postgres, per credential, bucket and second, using an atomic upsert, so the limit holds across any number of server instances. Requests refused for a bad key do not count, and so cannot be used to lock out a real key. Old counters are cleared probabilistically as requests arrive, so no scheduled job is needed." },
    ],
  },
  {
    slug: "architecture/data-model",
    group: "Reference",
    title: "Data model",
    description: "The tables behind Warg, how they relate, and the indexes that keep the hot paths fast.",
    blocks: [
      { p: "Every tenant table's primary key starts with `workspace_id`, and foreign keys include it. A row cannot reference a row in another workspace, by construction, whatever row level security is doing." },
      { h2: "Configuration" },
      { table: { head: ["Table", "Holds", "Notes"], rows: [
        ["`workspaces`", "Name and id", "Not visible to the request role."],
        ["`people`", "Name, email, groups, chain position, delegation", "A null `chain_position` means not in the chain."],
        ["`authority`", "The most one person may approve, per action type", "A null `max_amount` means no limit. No row means no authority."],
        ["`agents`", "Vendor, model, status, Watch only, limits", "`limits` is `jsonb`, keyed by action type, in the action's measure."],
        ["`policies`", "Name, type, action types, agents", "Empty `agent_ids` means every agent."],
        ["`policy_versions`", "The steps, the sentence, who published it", "Append only. The latest version is the one in force."],
        ["`workspace_settings`", "`approval_timeout_minutes`", "Constrained to 60 through 1,440."],
      ] } },
      { h2: "Activity" },
      { table: { head: ["Table", "Holds", "Notes"], rows: [
        ["`actions`", "What was proposed, its status, who it is with, when it times out", "`amount` is `bigint` cents, with a `CHECK` that it is positive. `decision_id` says which decision stands."],
        ["`decisions`", "Outcome, who decided, why, policy version, `final_at`, the event hash", "Append only. An action can have several if decisions were undone."],
        ["`decision_undos`", "Who took back which decision, and when", "Append only."],
        ["`questions`", "A person's question and the agent's answer", "The answer is set once."],
        ["`record_events`", "The chain", "Append only. Primary key `(workspace_id, mode, seq)`."],
        ["`idempotency_keys`", "The key, the request's hash, the stored response", "Rows older than 24 hours are replaced on next use."],
      ] } },
      { h2: "Credentials and counters" },
      { table: { head: ["Table", "Holds", "Notes"], rows: [
        ["`api_keys`", "Hash, hint, scopes, mode, revocation", "The hint is the last four characters, for telling keys apart."],
        ["`sessions`", "Hash, person, mode, expiry, revocation", "Reached only through narrow functions."],
        ["`rate_buckets`", "Count per credential, bucket and second", "Cleared as it goes."],
      ] } },
      { h2: "Indexes" },
      { table: { head: ["Index", "Serves"], rows: [
        ["`actions_list (workspace_id, mode, id DESC)`", "Listing actions, newest first. Ids sort by time, so this is the time order."],
        ["`actions_due (timeout_at) WHERE status = 'waiting'`", "The sweep. Partial, so it stays as small as the number of waiting actions, however long the history grows."],
        ["`decisions_list (workspace_id, mode, id DESC)`", "Listing decisions."],
        ["`decisions_by_action (workspace_id, action_id)`", "An action's decisions."],
        ["`record_events_by_subject (workspace_id, mode, subject)`", "Everything the record holds about one thing."],
        ["`questions_open (workspace_id, mode, id) WHERE answer IS NULL`", "An agent polling for open questions."],
      ] } },
      { h2: "Money" },
      { p: "Amounts are integers of cents in the API and `bigint` in the database, never floating point. Policies state money in dollars because people write them, and the engine converts at the boundary, in one place." },
      { h2: "Migrations" },
      { p: "Each file in `server/db/migrations` runs once, in name order, in its own transaction, and `schema_migrations` notes that it ran. A migration that fails leaves nothing behind." },
    ],
  },
  {
    slug: "architecture/testing",
    group: "Reference",
    title: "How it is tested",
    description: "What the test suite exercises, why it runs against real Postgres, and how the documentation is held to the code.",
    blocks: [
      { p: "Run `npm test`. It needs no services, and starts its own Postgres in-process." },
      { h2: "What runs" },
      { table: { head: ["File", "Covers"], rows: [
        ["`tests/decide.test.ts`", "The decision engine, rule by rule, with no database."],
        ["`tests/record.test.ts`", "Canonical form and the chain: each kind of tampering, and that each is caught."],
        ["`tests/api.test.ts`", "The API over real Postgres: authentication, scopes, validation, isolation, idempotency, races, append-only rules."],
        ["`tests/approvals.test.ts`", "People deciding: authority, undo, delegation, questions, timeouts."],
        ["`tests/sdk.test.ts`", "The SDK against the real API: retries, holding when unreachable, waiting for a decision."],
        ["`tests/docs-contract.test.ts`", "The API reference against the running API."],
        ["`tests/docs-engineering.test.ts`", "These pages against the code."],
      ] } },
      { h2: "Real Postgres, every time" },
      { p: "Row level security, triggers, advisory locks and `ON CONFLICT` waits are the mechanism here, so a mock would test nothing that matters. Tests run on PGlite, which is Postgres compiled to WebAssembly, with the same migration files as production. Isolation is tested by attempting the violation: reading another workspace's row, changing a row in an append-only table as its owner." },
      { h2: "Documentation that cannot drift" },
      { list: [
        "**The API reference is data.** Each built endpoint's parameters and example response are called against the real API, and the test fails if they stop matching.",
        "**The error table** is compared with the list of errors the server can return, and the stated rate limits with the constants the server enforces.",
        "**The decision table** on [the engine page](/docs/architecture/decision-engine) runs through `decide()`.",
        "**The worked hash** on [the record page](/docs/architecture/record) is recomputed, and the verifier printed there is executed against a real chain and against tampered copies.",
        "**The tables of grants and policies** on [tenant isolation](/docs/architecture/tenancy) are compared with `pg_policies` and the role's real privileges.",
      ] },
      { h2: "What the tests do not cover" },
      { list: [
        "**PGlite runs one connection at a time,** so true parallel contention is not exercised. Races are reasoned through on [this page](/docs/architecture/concurrency) and rely on documented Postgres behaviour, and need a load test on a real server before general availability.",
        "**The Neon connection path** has the same interface and is not yet run in the suite.",
        "**Load.** No throughput or latency figure is published here, because none has been measured on production infrastructure.",
      ] },
    ],
  },
  {
    slug: "architecture/status",
    group: "Reference",
    title: "What is built",
    description: "Exactly what runs today, what is designed and not yet built, and what still stands between this and production.",
    blocks: [
      { p: "These docs describe a system in preview. Where a page describes something not yet built, it says so at the top and the sidebar marks it Soon. This page is the whole list in one place." },
      { h2: "Running code, tested" },
      { list: [
        "Checks, with the full decision engine, Watch only, limits, policies and approval chains.",
        "The hash-chained record, its verification, and the API to read it.",
        "People deciding: authority, change, reject, undo, delegation, questions to the agent, timeouts with escalation.",
        "Row level security, append-only enforcement, keys, sessions, scopes and rate limits.",
        "The TypeScript SDK, including retries and hold-or-allow.",
        "The dashboard's Approvals and Decisions screens, on real data for a signed-in person.",
        "Money checks against Stripe: refunds arrive through signed webhooks, are kept once, matched to the approval they carry out, and their exceptions explained on the record.",
      ] },
      { h2: "Not built yet" },
      { list: [
        "**Vendor connectors.** Decagon, Sierra, Intercom and the others have integration pages, and no running connector. Custom agents through the SDK work.",
        "**Money checks against Shopify, NetSuite, Adyen and bank feeds.** Stripe refunds are checked. Store credit and discounts in Stripe are not yet.",
        "**Slack approvals, webhooks, the Python and Go SDKs, the CLI and the MCP server.**",
        "**Other dashboard screens on real data:** Audits runs on demo data. Replay works from the record or an uploaded file, and fetching history from a vendor is not built. A customer is known by the id your agent sends, with promises, messages and data access still to come. In Settings, Notifications, Integrations, Controls and Health are not connected, and roles and invitations wait for sign-in.",
        "**Publishing head hashes** somewhere outside Warg. See [the record](/docs/architecture/record#what-it-proves-and-what-it-does-not).",
      ] },
      { h2: "Between this and production" },
      { list: [
        "Provisioning the production database and the two logins, and running the suite's API scenarios against it.",
        "Single sign-on, which replaces the laptop-only sign-in.",
        "Scheduling the timeout sweep.",
        "Publishing `@trywarg/sdk` to npm, and hosting the API at `api.trywarg.com`.",
        "A load test, for the reasons on [the testing page](/docs/architecture/testing).",
      ] },
    ],
  },
];
