/**
 * The depth of the guide pages: exact behaviour, taken from the engine and the API, added after each page's overview.
 * content/docs-nav.ts appends these to the page with the same slug. `sdkReference` replaces the SDK page's second half.
 */
import type { Block } from "@/components/landing/prose";
import { deepGuides } from "./docs-deep-guides";
import { deepReference } from "./docs-deep-reference";

export const deepen: Record<string, Block[]> = {
  quickstart: [
    { h2: "If you are building the agent" },
    { p: "The steps above connect an agent from a vendor. An agent you build calls the API directly, and the whole integration is one call in front of each side effect. Use a `wk_test_` key while you do this: it runs your real agents, limits, policies and people, and writes to a separate record." },
    { h3: "1. Ask, from the command line" },
    { code: 'curl -i https://api.trywarg.com/v1/checks \\\n  -H "Authorization: Bearer $WARG_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -H "Idempotency-Key: quickstart-1" \\\n  -d \'{"agent":"agt_support","action":"refund","amount":86000,"customer":"cus_7HX2Q"}\'', title: "A first check" },
    { p: "Send it twice. The second response is identical and carries `Idempotent-Replayed: true`, and there is still one action. Send it again with a different `amount` and the same key, and you get `409 idempotency_conflict`." },
    { h3: "2. Handle all four answers" },
    { code: 'const check = await warg.check({ agent: "agt_support", action: "refund", amount: 86000, customer: "cus_7HX2Q" });\n\nswitch (check.outcome) {\n  case "approve":\n    return issueRefund(86000);\n  case "safer":\n    return tellCustomer(check.instead!.description);\n  case "send_to_person": {\n    const wait = await warg.waitForDecision(check.id!, { timeoutMs: 15 * 60_000 });\n    if (wait.status === "waiting") return tellCustomer("Someone is reviewing this.");\n    if (wait.status !== "approved") return tellCustomer(wait.decision.reason);\n    return issueRefund(wait.decision.instead?.amount ?? 86000);\n  }\n  default:\n    return tellCustomer(check.reason); // block, and anything added later\n}', title: "The whole integration" },
    { p: "The `default` branch matters. An outcome your code does not recognize must not be treated as permission." },
    { h3: "3. Read it back" },
    { code: 'const { valid, events, head_hash } = await warg.record.verify();\nconsole.log(valid, events, head_hash);', title: "Check the record" },
    { p: "Then read [how to wrap an action properly](/docs/architecture/failure-modes#how-to-wrap-an-action), and [what your code should do when Warg is down](/docs/architecture/failure-modes#warg-is-unreachable)." },
  ],
  "how-warg-works": [
    { h2: "Under the hood" },
    { cards: [
      { title: "The life of a check", body: "Every step of the request, and where the transaction starts and ends.", href: "/docs/architecture/check-lifecycle" },
      { title: "The decision engine", body: "The exact rules, as a table that a test runs.", href: "/docs/architecture/decision-engine" },
      { title: "The record", body: "The hash chain, byte for byte, and how to check it yourself.", href: "/docs/architecture/record" },
    ] },
  ],
  concepts: [
    { h2: "How they are stored" },
    { p: "Each concept is a real object with a real boundary. An action and its decision commit in one transaction with their events. Decisions and policy versions can never be changed, by anyone going through the application, because the database refuses it. See [the data model](/docs/architecture/data-model) and [action states](/docs/architecture/action-lifecycle)." },
  ],
  "agents-and-limits": [
    { h2: "Exactly how a limit applies" },
    { list: [
      "**The comparison is strictly over.** A limit of $500.00 lets $500.00 through, and sends $500.01 to a person.",
      "**Limits come after policies.** A limit can stop what a policy allows. It can never allow what a policy stopped.",
      "**A limit applies only to an `approve`.** A policy's `send_to_person`, `block` or `safer` stands, whatever the limit.",
      "**Within the limit with no policy, the limit approves.** With no limit and no policy, a person decides.",
    ] },
    { table: { head: ["Action", "A limit measures", "If it cannot be measured"], rows: [
      ["`refund`, `store_credit`, `goodwill_payment`, `discount`, `purchase_order`", "`amount`, in cents", "`amount` is required for these, so the request is refused."],
      ["`email_send`", "`metadata.audience`, the number of recipients", "It goes to a person."],
      ["`access_grant`, `customer_promise`", "Nothing", "It goes to a person, every time, if a limit is set."],
    ] } },
    { h2: "Changing a limit in code" },
    { code: 'await warg.agents.update("agt_support", { limits: { refund: 100000 } }); // $1,000.00, in cents', title: "Needs a key with agents:write" },
    { p: "The change takes effect on the next check, and is an `agent.updated` event on the record, holding what changed. Keep `agents:write` out of the agent's own key: an agent should not be able to raise its own limit." },
    { p: "The full order of evaluation is in [the decision engine](/docs/architecture/decision-engine)." },
  ],
  "shadow-mode": [
    { h2: "What Watch only does, precisely" },
    { p: "Watch only is applied last, after the real answer has been worked out. Every policy runs and every limit applies, so what you read in the report is what would really have happened. Then the answer returned to the agent is replaced with `approve`." },
    { code: '{\n  "outcome": "approve",\n  "reason": "This agent is in Watch only, so Warg records and does not hold.",\n  "watch_only": true,\n  "would_have": {\n    "outcome": "send_to_person",\n    "reason": "Over the $500.00 limit.",\n    "to": "Daniel Okafor"\n  }\n}', title: "A check in Watch only" },
    { list: [
      "**Nothing waits.** No person is asked and no queue item appears, even where `would_have` names someone.",
      "**It is on the record.** The decision is stored with `watch_only` true and `would_have` in full, in the same hash chain as everything else.",
      "**Your code does not change.** An agent written for real answers gets `approve` and carries on, so turning Watch only off is a setting and not a deploy.",
      "**A paused agent is still reported as blocked** in `would_have`, and still goes ahead while Watch only is on. Watch only never stops anything.",
    ] },
    { h2: "Turning it on from code" },
    { code: 'await warg.agents.update("agt_support", { watch_only: false });', title: "Needs a key with agents:write" },
  ],
  "approval-authority": [
    { h2: "Exactly how authority works" },
    { table: { head: ["Their authority for this action type", "Can approve", "Can reject"], rows: [
      ["No entry", "Nothing", "Nothing"],
      ["A maximum of $2,000.00", "Up to and including $2,000.00", "Anything of this type"],
      ["No maximum", "Anything of this type", "Anything of this type"],
    ] } },
    { list: [
      "**A change is judged at the changed amount.** Someone with a $2,000.00 maximum can approve a $5,000.00 request changed down to $2,000.00, and cannot approve one changed down to $2,000.01.",
      "**Anyone with the authority may decide,** not only the person it was assigned to. Assignment is who is asked.",
      "**The server checks,** on every decision. A dashboard that showed a button by mistake could not make it work.",
    ] },
    { h2: "Who gets asked" },
    { p: "The chain is everyone with a place in it, lowest position first. An action goes to the first person whose authority covers it at this size. A policy step can name a person or a group: the first able person matching it gets the action, and if nobody matching is able, it falls back to the first able person in the chain." },
    { note: "If nobody's authority covers an action, it is blocked with the reason `No one here can approve this.` It does not wait in a queue nobody can clear. Give someone authority above your largest expected action, or that action type will be blocked rather than reviewed.", tone: "warning" },
  ],
  "approvals/delegation": [
    { h2: "Exactly how delegation works" },
    { list: [
      "**The delegate stands in your place in the chain,** for what would have reached you.",
      "**They may decide up to the lower of your authority and theirs.** Handing over cannot raise anyone's power. Above that, the action skips your place and climbs the chain.",
      "**It applies to new actions.** It is checked when an action is routed, so an action already assigned to you stays with you.",
      "**Both names are recorded.** A decision made this way has `decided_by.on_behalf_of`, so the record shows who decided and whose place they stood in.",
      "**It ends by itself** at the time you set, with nothing to run. Ending it early and setting it are both events on the record.",
    ] },
    { code: 'curl -X PUT https://api.trywarg.com/v1/me/delegation \\\n  -H "Authorization: Bearer $WARG_SESSION" \\\n  -H "Content-Type: application/json" \\\n  -d \'{"to":"usr_daniel","until":"2026-11-09T09:00:00Z"}\'', title: "A session, not an API key" },
  ],
  "approvals/ask": [
    { h2: "How your agent receives a question" },
    { p: "Questions are polled, with the agent's own key, which needs only `checks:write`. A person's question does not stop the clock: they can still decide without an answer, and the action can still time out." },
    { code: 'const { data } = await warg.questions.open({ agent: "agt_procurement" });\n\nfor (const q of data) {\n  const answer = await model.answer(q.question, await contextFor(q.action));\n  await warg.questions.answer(q.id, answer);\n}', title: "Answering open questions" },
    { list: [
      "**An answer can be given once.** A second gets `409 already_decided`, so what the person read cannot be changed afterwards.",
      "**Questions close with the action.** Asking about an action no longer waiting is refused.",
      "**Both sides are on the record,** as `question.asked` and `question.answered`, so a reviewer later sees what was known when it was decided.",
      "**Limits:** a question is up to 1,000 characters, and an answer up to 4,000.",
    ] },
  ],
  "policies/steps": [
    { h2: "How a policy is evaluated" },
    { p: "Steps run top to bottom. A step's conditions must all hold, and the first step where they do gives the policy's answer. A step with no conditions always matches, so it belongs last. If no step matches, the policy approves." },
    { table: { head: ["Outcome in the editor", "Answer from the API"], rows: [
      ["Approve", "`approve`, then limits apply"],
      ["Approve a safer version", "`safer`, with the text in `instead`"],
      ["Send to a person", "`send_to_person`, to the step's target if it can decide"],
      ["Flag", "`send_to_person`"],
      ["Block", "`block`"],
    ] } },
    { h2: "A worked example" },
    { code: "Refunds over limit, version 4\n\n  Step 1  If amount is over $5,000             Block\n  Step 2  If amount is over $500\n          and customer tenure is under 1 year  Send to Support leads\n  Step 3  If amount is over $500               Approve a safer version: store credit", title: "A policy" },
    { table: { head: ["Request", "What happens", "Answer"], rows: [
      ["$6,000.00", "Step 1 matches.", "`block`"],
      ["$600.00, tenure 0.5", "Step 1 is ruled out. Step 2 matches.", "`send_to_person`"],
      ["$600.00, tenure 3", "Steps 1 and 2 are ruled out. Step 3 matches.", "`safer`"],
      ["$600.00, tenure not sent", "Step 1 is ruled out. Step 2 might match, and Warg cannot tell.", "`send_to_person`: tenure is a missing fact"],
      ["$100.00, tenure not sent", "Step 2's amount condition rules it out, so tenure never matters. Step 3 likewise.", "`approve`"],
    ] } },
    { p: "The last two rows are the important pair. A missing fact sends an action to a person only when it could change the answer." },
    { h2: "Several policies" },
    { p: "Each policy applying to an action runs separately. The strictest answer stands: `block`, then `send_to_person`, then `safer`, then `approve`. The decision records every reason in `why`, and the version and step of the policy that gave the answer." },
    { p: "Conditions, operators and the facts your agent needs to send are listed in [the decision engine](/docs/architecture/decision-engine#conditions)." },
  ],
  "policies/versions": [
    { h2: "What a version guarantees" },
    { list: [
      "**Versions are append-only.** The database refuses to change or delete one, so version 3 means the same thing forever.",
      "**The highest version is in force,** and is read inside each check's transaction.",
      "**Every decision names its version and step,** in `policy`, `policy_version` and `policy_step`. A question about why something was allowed in March has an exact answer, even if the policy has since changed.",
      "**Publishing is an event** on the record, `policy.published`.",
    ] },
  ],
  "admin/security": [
    { h2: "In depth" },
    { cards: [
      { title: "Tenant isolation", body: "Row level security, the request role, and exactly what it may touch.", href: "/docs/architecture/tenancy" },
      { title: "Keys and sessions", body: "How credentials are made and stored, and why agents cannot approve.", href: "/docs/architecture/authentication" },
      { title: "What the record proves", body: "What tampering is detected, and what is not.", href: "/docs/architecture/record#what-it-proves-and-what-it-does-not" },
    ] },
  ],
  sdks: [
    { h2: "Options" },
    { table: { head: ["Option", "Default", "Meaning"], rows: [
      ["`apiKey`", "`WARG_API_KEY`", "The key. The constructor throws if neither is set."],
      ["`baseUrl`", "`https://api.trywarg.com`", "Where to send requests."],
      ["`timeoutMs`", "`5000`", "How long one attempt may take."],
      ["`maxRetries`", "`2`", "Retries after the first attempt."],
      ["`onUnreachable`", "`\"hold\"`", "`\"hold\"` throws, so the action does not happen. `\"allow\"` answers `approve`, with `unrecorded: true`."],
      ["`onUnrecorded`", "None", "Called with the params when `\"allow\"` lets an action through unchecked. Write it down: it is not on the record."],
      ["`fetch`", "Global `fetch`", "Your own, for tests or a proxy."],
    ] } },
    { h2: "Methods" },
    { table: { head: ["Method", "Scope", "Returns"], rows: [
      ["`check(params, { idempotencyKey? })`", "`checks:write`", "`CheckResult`"],
      ["`waitForDecision(actionId, { timeoutMs?, intervalMs? })`", "`records:read`", "`WaitResult`"],
      ["`questions.open({ agent?, action? })`", "`checks:write`", "A page of open `Question`s"],
      ["`questions.answer(id, answer)`", "`checks:write`", "`Question`"],
      ["`actions.list(params)`, `.retrieve(id)`, `.iterate(params)`", "`records:read`", "`Action`s"],
      ["`decisions.list(params)`, `.retrieve(id)`, `.iterate(params)`", "`records:read`", "`Decision`s"],
      ["`agents.list(params)`", "`records:read`", "`Agent`s"],
      ["`agents.create(agent)`", "`agents:write`", "`Agent`"],
      ["`agents.retrieve(id)`", "`records:read`", "`AgentDetail`"],
      ["`agents.update(id, changes)`", "`agents:write`", "`Agent`"],
      ["`record.verify()`", "`records:read`", "`RecordVerification`"],
      ["`record.events(params)`", "`records:read`", "A page of events, oldest first"],
    ] } },
    { h2: "Retries" },
    { p: "Every call retries on a network error, a timeout, and `429`, `500`, `502`, `503` and `504`. Between attempts it waits a random time up to `min(2000, 200 * 2^attempt)` milliseconds, or the server's `Retry-After` if it sent one. Anything else is thrown at once." },
    { p: "`check` sends one idempotency key across all its attempts, so a lost response cannot create a second action. It makes a new key per call, so pass your own if your process can restart between the check and the action:" },
    { code: 'await warg.check(params, { idempotencyKey: `refund:${order.id}` });', title: "A key that survives a restart" },
    { h2: "Errors" },
    { table: { head: ["Class", "When", "Has"], rows: [
      ["`WargError`", "The API answered with an error, and retrying could not help, or retries ran out on a call other than `check`.", "`status`, `code`, `param`, `requestId`"],
      ["`WargUnreachableError`", "`check` ran out of retries with `onUnreachable: \"hold\"`. Do not take the action.", "`cause`"],
    ] } },
    { code: 'try {\n  const check = await warg.check(params);\n} catch (e) {\n  if (e instanceof WargUnreachableError) return holdAndAlert(e.cause);\n  if (e instanceof WargError) return logAndStop(e.code, e.requestId); // a bug, or a revoked key\n  throw e;\n}', title: "Telling them apart" },
    { h2: "Waiting for a person" },
    { p: "`waitForDecision` polls, every 2 seconds by default, holds no state, and survives a restart: call it again with the same action id. It returns only once a decision can no longer be undone." },
    { table: { head: ["`status`", "Meaning", "What to do"], rows: [
      ["`approved`", "A person approved or changed it.", "Go ahead. If `decision.instead` is set, carry out that and not the original."],
      ["`rejected`", "A person rejected it, or nobody decided in time.", "Do not act. `decision.reason` says why."],
      ["`blocked`", "Blocked.", "Do not act."],
      ["`waiting`", "Your own `timeoutMs` ran out first. The action is still undecided.", "Do not act. Come back to it later."],
    ] } },
    { h2: "Reading everything" },
    { code: 'for await (const action of warg.actions.iterate({ status: "waiting", agent: "agt_support" })) {\n  console.log(action.id, action.summary);\n}', title: "Pages are fetched as you go" },
    { h2: "Testing your integration" },
    { p: "Use a `wk_test_` key to run against your real configuration without touching the live record. To test how your code handles an outage, pass a `fetch` that fails:" },
    { code: 'const warg = new Warg({ apiKey: "wk_test_...", maxRetries: 0, fetch: () => Promise.reject(new Error("down")) });\n\nawait expect(myTool(input)).rejects.toThrow(WargUnreachableError);', title: "An outage in a unit test" },
    { h2: "Runtime" },
    { p: "No dependencies. It needs `fetch`, `AbortSignal.timeout` and Web Crypto, so it runs on Node 20 and later, Bun, Deno and edge runtimes." },
    { p: "For how to place the check in an agent's tools, see [how to wrap an action](/docs/architecture/failure-modes#how-to-wrap-an-action)." },
  ],
};

for (const [slug, blocks] of [...Object.entries(deepGuides), ...Object.entries(deepReference)]) deepen[slug] = [...(deepen[slug] ?? []), ...blocks];
