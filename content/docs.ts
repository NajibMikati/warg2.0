/**
 * Warg's documentation (/docs). Every page describes what the app does today, with its real screens.
 * DRAFT COPY: awaiting the owner's approval before trywarg.com goes live.
 */
import type { Block } from "@/components/landing/prose";

export type DocPage = { slug: string; group: string; title: string; description: string; blocks: Block[] };

/** Pages written in full. content/docs-nav.ts places them, with the drafts, into tabs and groups. */
export const written: DocPage[] = [
  {
    slug: "",
    group: "Get started",
    title: "Introduction",
    description: "Warg controls the money your AI agents move: it approves, checks and records every action they take.",
    blocks: [
      { p: "Warg sits between your AI agents and the systems they act on. Before an agent refunds a customer, discounts a deal or grants someone access, it asks Warg. Warg answers with a decision: go ahead, wait for a person, or stop. Afterwards, Warg checks that what really happened matches what was approved, and keeps all of it on one record." },
      { clip: "queue", label: "The approvals queue: an action over its limit, why it needs a person, and the decision." },
      { h2: "What Warg does" },
      {
        cards: [
          { title: "Approvals", body: "Each risky action reaches someone allowed to decide it, with the whole case.", href: "/docs/approvals" },
          { title: "Policies", body: "Rules written as sentences, turned into steps you can check.", href: "/docs/policies" },
          { title: "Money checks", body: "Every payment matched against what Stripe, Shopify or NetSuite really did.", href: "/docs/money-checks" },
          { title: "Reports", body: "A month's record, written as it happens, signed by two people.", href: "/docs/reports" },
        ],
      },
      { h2: "Where to start" },
      { p: "Most teams start in shadow: connect your agents and let Warg record what it would have decided, while every action runs as it does today. When the record looks right, turn Watch only off, one agent at a time. The [quickstart](/docs/quickstart) takes you through it." },
    ],
  },
  {
    slug: "quickstart",
    group: "Get started",
    title: "Quickstart",
    description: "Connect your first agent, run Warg in shadow, read what it would have decided, then turn it on.",
    blocks: [
      { p: "This takes about ten minutes. Nothing about your agents changes until the last step." },
      {
        steps: [
          { title: "Create your workspace", body: "Sign up with your work email and name your workspace. Warg opens with an empty record and a short guided setup." },
          { title: "Connect an agent", body: "Open **Agents**, choose **Connect agent**, and pick where it runs: Decagon, Sierra, Intercom, Zendesk, Salesforce, or **Custom API** for an agent you built. Authorize Warg, choose which actions Warg decides, and set a limit for each." },
          { title: "Leave Watch only on", body: "New agents start in Watch only. Warg records what it would decide and lets every action through." },
          { title: "Read the shadow report", body: "Open **Agents**, then **Shadow report**. It shows, for the period you pick, how many actions Warg would have decided on its own, sent to a person or blocked, and how much money would have waited for review." },
          { title: "Turn it on", body: "On the agent's **Settings** tab, switch off Watch only and save. From the next action on, the agent waits for Warg's answer." },
        ],
      },
      { clip: "agents", label: "Connect agent: choose where the agent runs, authorize Warg, choose its actions, set its limits, review." },
      { note: "Running Warg in shadow on your own data is free. Nothing is held and no agent waits." },
    ],
  },
  {
    slug: "how-warg-works",
    group: "Get started",
    title: "How Warg works",
    description: "An action, a policy, a limit, a person if needed, and a record afterwards: the path every agent action takes through Warg.",
    blocks: [
      { p: "Every action an agent proposes takes the same path." },
      {
        steps: [
          { title: "The agent proposes", body: "The agent tells Warg what it wants to do: who it is, the kind of action, the amount and the customer." },
          { title: "Policies decide", body: "Warg runs the action through the policies that apply to that agent and that kind of action. The first step that matches decides: approve, send to a person, approve a safer version, or block." },
          { title: "Limits apply", body: "Under the agent's limit for that action, an approved action runs on its own. Over it, the action goes to a person." },
          { title: "A person decides", body: "The action reaches the first person whose approval authority covers it, with the case: why it needs a person, what happens if it is approved, and similar past decisions." },
          { title: "The record keeps it", body: "The decision, who made it and why, the policy version in force and what the payment system really did, all land on one record. Each record has a hash, so a later change shows, and you can [check that yourself](/docs/api/record)." },
        ],
      },
      { note: "When Warg cannot be sure, it never approves. An action no rule covers, or a policy step depending on a fact Warg was not given, goes to a person. If no one has the authority to decide, the action is blocked." },
      { h2: "The words Warg uses" },
      {
        table: {
          head: ["Word", "Meaning"],
          rows: [
            ["Action", "One thing an agent proposes to do: a refund, a discount, a promise, an access grant."],
            ["Decision", "The answer to an action, with who or what decided it and why."],
            ["Limit", "The amount under which an agent may act on its own, per kind of action."],
            ["Approval authority", "The most a person may approve, per kind of action."],
            ["Watch only", "Warg records what it would decide and lets every action through."],
          ],
        },
      },
    ],
  },
  {
    slug: "approvals",
    group: "Use Warg",
    title: "Approvals",
    description: "How actions reach a person, what the person sees, and how to decide quickly and safely.",
    blocks: [
      { p: "**Approvals** is the queue of actions waiting for a person. Each item shows the action, the agent, how far over its limit it is and when it times out." },
      { clip: "queue", label: "The queue with a purchase order open: why it needs a person, what happens if approved, and the details." },
      { h2: "What you see" },
      { list: ["**Why this needs you**: the limit or policy step that sent it to you.", "**If approved**: whether it can be reversed, through which system, and what happens if nobody decides.", "**Details**: the fields of the action, and the agent's reasoning.", "**Similar past decisions**, so the same case gets the same answer."] },
      { h2: "Deciding" },
      { p: "Approve, reject or change an action. Changing approves a different version, such as a smaller amount, and records both. You can also **Ask** the agent a question before deciding; its answer is added to the case." },
      {
        table: {
          head: ["Key", "Does"],
          rows: [
            ["`J` / `K`", "Next and previous item"],
            ["`A`", "Approve"],
            ["`R`", "Reject"],
            ["`E`", "Change"],
            ["`X`", "Tick an item to decide several at once"],
          ],
        },
      },
      { h2: "Timeouts" },
      { p: "If nobody decides in time, the action goes once to the next person in the chain able to decide it. If they do not decide either, it is rejected and the agent is told. Silence never approves. You set the timeout for the workspace, from one hour to a day. Items close to timing out are marked in the queue and can reach you in Slack." },
      { note: "A decision can be undone for 10 seconds after it is made, and an agent is told not to act until then. After that, reversing it is its own action, with its own approval and record." },
    ],
  },
  {
    slug: "policies",
    group: "Use Warg",
    title: "Policies",
    description: "Write a rule as a sentence; Warg turns it into steps, checks them for conflicts and shows what they would have done.",
    blocks: [
      { p: "A policy is a list of steps for one kind of action. Each step has conditions and an outcome. Warg checks the steps from top to bottom, and the first one that matches decides." },
      { clip: "policySteps", label: "A refund policy: the sentence, and the steps Warg reads from it." },
      { h2: "Outcomes" },
      {
        table: {
          head: ["Outcome", "What happens"],
          rows: [
            ["Approve", "The action runs within the agent's limits and is recorded."],
            ["Send to a person", "The action waits for someone with the authority to decide it."],
            ["Approve a safer version", "A version you are comfortable with runs instead, such as store credit in place of cash."],
            ["Block", "The action never runs, and the agent is told why."],
          ],
        },
      },
      { h2: "Write a rule in a sentence" },
      { p: "Type a rule, such as `Refunds over $2,000 from customers under a year go to the Controller`, and Warg drafts its steps. A new rule is placed above the first step that would otherwise catch it, so it can run. Anything Warg could not read is listed, so nothing is silently dropped." },
      { h2: "Before you publish" },
      { list: ["**Impact on the last 30 days**: how many actions the draft would have decided, sent to people or blocked, against the published version.", "**Test the policy** on a recent action or one you describe.", "**Warnings** for a step that can never run, or two steps that can both match with different outcomes."] },
      { p: "Publishing creates a new version. Actions waiting in Approvals are checked again against it. Every version is kept, with who published it and what changed." },
      { h2: "Customer checks" },
      { p: "Customer checks are policies about what agents say: every refund message must include your return terms, or an agent may only promise a delivery date the order system confirmed. A check flags a message for review, or stops it." },
    ],
  },
  {
    slug: "agents-and-limits",
    group: "Use Warg",
    title: "Agents and limits",
    description: "Connect agents from any vendor, set what each may do alone, and let limits follow the record.",
    blocks: [
      { p: "Every agent Warg watches has a page: its vendor, owner and model, how much of its work runs without a person, and its limits." },
      { clip: "approvals", label: "A Decagon support agent: autonomy by week, approved unchanged, bad outcomes and a suggested higher limit." },
      { h2: "Limits" },
      { p: "A limit is set per kind of action, such as $500.00 per refund. Under it, an approved action runs. Over it, a person decides. Set a limit to 0 to send every one to a person." },
      { h2: "Limit suggestions" },
      { p: "When people have approved the same kind of action, unchanged, many times, Warg suggests a higher limit and shows the evidence. A person accepts it; Warg never raises a limit on its own." },
      { h2: "Model changes" },
      { p: "When a vendor changes the model behind an agent, Warg tightens its limits the same minute, so more of its actions go to a person. After enough clean decisions on the new model, the limits return." },
      { h2: "Pause" },
      { p: "Pause an agent from its page, or pause every agent at once in an incident. While paused, its actions wait in Approvals." },
    ],
  },
  {
    slug: "approval-authority",
    group: "Use Warg",
    title: "Approval authority",
    description: "Who may approve which kinds of actions, up to how much, and where an action goes when it is above someone's authority.",
    blocks: [
      { p: "In **Settings**, **Approval authority**, each person has the kinds of actions they may approve and the most they may approve. An action goes to the first person in the chain whose authority covers it." },
      { clip: "authority", label: "Approval authority: each person's actions and the most they may approve." },
      { note: "If an action is above everyone's authority, it does not go ahead: it is blocked, with the reason that no one here can approve it. Raise someone's authority if it should be possible. No one can approve beyond what they are allowed." },
    ],
  },
  {
    slug: "money-checks",
    group: "Use Warg",
    title: "Money checks",
    description: "Every money action is matched against the payment system it ran through, the same day, with five checks.",
    blocks: [
      { p: "Warg reads what Stripe, Shopify, NetSuite and your bank recorded for each money action your agents take, and compares it with what was approved. Warg never moves money itself." },
      { clip: "money", label: "Audits: money, customers and commitments for the month, with the exceptions on top." },
      {
        table: {
          head: ["Check", "Means"],
          rows: [
            ["Matches", "Amount, recipient and approval agree with what ran."],
            ["Amount differs", "The system moved a different amount than was approved."],
            ["Recipient differs", "The money went to someone else."],
            ["No valid approval", "Money moved with no decision behind it."],
            ["Executed twice", "One approval, two payments."],
          ],
        },
      },
      { h2: "Closing an exception" },
      { p: "Open the exception to see what Warg approved beside what the system did. Assign it to a person, or mark it explained with a reason. Either way it stays on the month's report. **Download evidence pack** gives one PDF with the decision, the approval chain, the policy version, the system record and the resolution." },
    ],
  },
  {
    slug: "customers",
    group: "Use Warg",
    title: "Customers",
    description: "One history per customer across every agent and system, with promises tracked and every read of personal data recorded.",
    blocks: [
      { p: "Each customer has one page: every action, message and payment from every agent and system, in order, with a short summary at the top." },
      { clip: "history", label: "A customer's page: an overdue promise, money to the customer, and open items." },
      { h2: "Promises" },
      { p: "When an agent promises something, such as a replacement by a date, Warg records it as a commitment and tracks it until it is kept. A late one is flagged." },
      { h2: "Personal data" },
      { p: "Every read and change of a customer's personal data is recorded with who made it. A read with no action behind it is flagged for review. **Export history** answers a privacy request with one file." },
    ],
  },
  {
    slug: "reports",
    group: "Use Warg",
    title: "Reports and sign-off",
    description: "Every month's report writes itself as the month happens; two people close it, and an auditor can read it.",
    blocks: [
      { p: "The report for each month fills in as checks run. At month end, what is left is the open items and two signatures." },
      { clip: "report", label: "October's report: the summary, money exceptions and their resolutions." },
      { h2: "Sign-off" },
      { p: "One person prepares the month and another signs it; the person who prepares cannot sign. Signing locks the report with a hash. A later change is recorded as an amendment." },
      { h2: "Share with an auditor" },
      { p: "Create a read-only link to one month for an auditor's email, until a date you choose. Every view is logged and shown to the workspace admins." },
    ],
  },
  {
    slug: "shadow-mode",
    group: "Use Warg",
    title: "Shadow mode",
    description: "Run Warg's policies over your agents' real actions without holding anything, and read what it would have decided.",
    blocks: [
      { p: "In shadow, every action runs as it does today. Warg records what it would have decided, so you can judge your policies and limits on your own data before turning them on." },
      { p: "Two names, two things. **Shadow** is the free plan and the way every workspace starts. **Watch only** is the switch that puts one agent, or the whole workspace, in shadow. To see what your rules would have done before you connected anything, use **Replay**, below." },
      { clip: "watchOnly", label: "An agent's settings: Watch only switched on." },
      { list: ["**Watch only** is a setting for the whole workspace or for each agent.", "The **shadow report** shows, for any period, what Warg would have decided automatically, sent to people or blocked, and the money that would have waited, agent by agent.", "Export the report as a PDF to share it."] },
    ],
  },
  {
    slug: "notifications-and-slack",
    group: "Use Warg",
    title: "Notifications and Slack",
    description: "Hear about the actions that need you, where you already work, and decide them there.",
    blocks: [
      { p: "In **Settings**, **Notifications**, choose what reaches you: approvals assigned to you, approvals close to timing out, limit suggestions, published policies and audit exceptions." },
      { still: "slack", label: "An approval request in Slack, with the limit and the policy, approved in the thread.", tone: "ink" },
      { p: "Connect Slack to decide in the thread. The message carries the case; Warg replies with what happened and where it is recorded. A decision made in Slack is recorded like any other." },
    ],
  },
  {
    slug: "sdks",
    group: "Build",
    title: "TypeScript SDK",
    description: "Ask Warg before your own agent acts, and act on its answer.",
    blocks: [
      { p: "Agents you build call Warg before each action. The answer tells the agent whether to go ahead, wait for a person or stop. The SDK has no dependencies, and runs anywhere with `fetch` and Web Crypto: Node 20 and later, Bun, Deno and edge runtimes." },
      { note: "The SDK is built and tested, and is not on npm yet. Until it is, the Warg team will share it with you directly.", tone: "warning" },
      { code: "npm install @trywarg/sdk", title: "Install" },
      {
        code: `import { Warg } from "@trywarg/sdk";

// Reads WARG_API_KEY from the environment. Give an agent a key with only the checks:write scope.
const warg = new Warg();

const result = await warg.check({
  agent: "agt_support",
  action: "refund",
  amount: 86000, // in cents
  customer: "cus_7HX2Q",
  metadata: { order: "1042" },
});

switch (result.outcome) {
  case "approve":
    await issueRefund();
    break;
  case "safer":
    await offer(result.instead.description);
    break;
  case "send_to_person":
    await tellCustomer(\`\${result.to} is reviewing this.\`);
    break;
  case "block":
    await tellCustomer(result.reason);
    break;
}`,
        title: "Check before acting",
      },
      { h2: "Outcomes" },
      {
        table: {
          head: ["outcome", "What to do"],
          rows: [
            ["`approve`", "Go ahead."],
            ["`send_to_person`", "Do not act yet. `to` is the person deciding. Wait for the answer."],
            ["`safer`", "Go ahead only with the version in `instead`."],
            ["`block`", "Do not act. `reason` says why, in a sentence you can show the customer."],
          ],
        },
      },
      { p: "Treat anything else as `block`, so a future outcome cannot make your agent act by accident. [How Warg decides](/docs/api/checks) explains each step, and what happens when Warg cannot be sure." },
      { h2: "When a person decides" },
      { p: "After `send_to_person`, wait for the answer. See [Approvals](/docs/api/approvals)." },
      {
        code: `const answer = await warg.waitForDecision(result.id, { timeoutMs: 5 * 60_000 });

if (answer.status === "approved") await carryOut(answer.decision.instead ?? params);
else if (answer.status !== "waiting") await tellCustomer(answer.decision.reason);`,
        title: "Needs a key with records:read",
      },
      { p: "It returns only once the decision can no longer be undone. If your own time runs out first, `status` is `waiting`: the action is undecided, so do not carry it out." },
      { h2: "Options" },
      {
        table: {
          head: ["Option", "Default", "Meaning"],
          rows: [
            ["`apiKey`", "`WARG_API_KEY`", "The workspace key."],
            ["`baseUrl`", "`https://api.trywarg.com`", "Where the API is."],
            ["`timeoutMs`", "`5000`", "How long one attempt may take."],
            ["`maxRetries`", "`2`", "Retries after the first attempt."],
            ["`onUnreachable`", "`\"hold\"`", "What `check` does when Warg stays unreachable."],
            ["`onUnrecorded`", "None", "Called when `\"allow\"` lets an action through unchecked."],
          ],
        },
      },
      { h2: "Retries" },
      { p: "The SDK retries lost connections, timeouts, `429` and `5xx`, with growing random delays, and waits for `Retry-After` when told to. It does not retry a mistake, such as `400` or `404`. Each `check` has one [idempotency key](/docs/api/idempotency) across all its attempts, so a retry can never create a second action." },
      { h2: "When Warg cannot be reached" },
      {
        code: `import { Warg, WargUnreachableError } from "@trywarg/sdk";

try {
  const result = await warg.check(params);
} catch (e) {
  if (e instanceof WargUnreachableError) {
    await holdForLater(params); // The default: no answer means no action.
  } else {
    throw e;
  }
}`,
        title: "Hold, the default",
      },
      { p: "With `onUnreachable: \"allow\"`, the check answers `approve` with `unrecorded: true`, and calls `onUnrecorded`. Nothing reaches Warg's record, so keep your own note of it. Mistakes such as a wrong agent id still throw: `allow` applies only to outages." },
      { h2: "Errors" },
      { p: "A refused call throws `WargError`, with `status`, `code`, `param`, and `requestId` to quote to support. See [Errors](/docs/api/errors)." },
      { h2: "Reading" },
      {
        code: `const action = await warg.actions.retrieve(result.id);
const decision = await warg.decisions.retrieve(result.decision);

for await (const a of warg.actions.iterate({ status: "waiting" })) {
  console.log(a.summary);
}

await warg.agents.update("agt_support", { limits: { refund: 75000 } });

const { valid, head_hash } = await warg.record.verify();`,
        title: "With a records:read or agents:write key",
      },
    ],
  },
  {
    slug: "glossary",
    group: "Reference",
    title: "Glossary",
    description: "The words Warg uses, in one place.",
    blocks: [
      {
        table: {
          head: ["Word", "Meaning"],
          rows: [
            ["Action", "One thing an agent proposes to do."],
            ["Autonomy", "The share of an agent's actions decided by policy, without a person."],
            ["Approved unchanged", "Actions people approved exactly as proposed. Limit suggestions are based on them."],
            ["Bad outcome", "An approved action later found wrong: a dispute, a repeat contact, a reversal."],
            ["Commitment", "A promise an agent made to a customer, tracked until kept."],
            ["Evidence pack", "One PDF per exception: the decision, its approvals, the policy, the system record and the resolution."],
            ["Exception", "A money action whose check did not match."],
            ["Approval authority", "The most a person may approve, per kind of action. Anything above it goes up the chain."],
            ["Approval chain", "The order in which people are asked, and who an action goes to when nobody decides."],
            ["Check", "The call an agent makes before acting. Warg answers `approve`, `send_to_person`, `safer` or `block`."],
            ["Delegation", "Sending your approvals to someone else while you are away, up to the lower of your authority and theirs."],
            ["Incident mode", "Every agent, or every action of one type, paused until someone resumes and says why it is safe."],
            ["Limit", "The most an agent may do alone for one kind of action. Over it, a person decides."],
            ["Live and test", "Two separate sets of actions, decisions and record in one workspace. A key belongs to one."],
            ["Policy", "Ordered steps that decide an action. The first step that matches decides, and every version is kept."],
            ["Record", "Every action, answer and change, each event's hash covering the one before, so a change shows."],
            ["Safer version", "An approval of something less risky than was asked, such as store credit instead of cash."],
            ["Sign-off", "Closing a month: one person prepares, a different person signs, and the report locks with a hash."],
            ["Watch only", "Shadow mode for one agent or the workspace."],
          ],
        },
      },
    ],
  },
  {
    slug: "faq",
    group: "Reference",
    title: "FAQ",
    description: "Short answers to the questions teams ask first.",
    blocks: [
      { h3: "Does Warg move money?" },
      { p: "No. Your agents and payment systems move money. Warg approves, checks and records it." },
      { h3: "Does shadow mode change anything?" },
      { p: "No. Every action runs exactly as it does today. Warg records what it would have decided." },
      { h3: "Do I need to write code?" },
      { p: "No, for agents from Decagon, Sierra, Intercom, Zendesk or Salesforce. For agents you build, it is one call before each action." },
      { h3: "Can a signed report change?" },
      { p: "No. Any later change is recorded as an amendment." },
      { h2: "Why did Warg answer this?" },
      { h3: "Why did this go to a person when no rule says it should?" },
      { p: "Because nothing said it could go ahead. An action with no policy and no limit goes to a person. So does one whose policy step needs a fact your agent did not send, because that step might have been the one that blocks it." },
      { h3: "Two policies disagree. Which wins?" },
      { p: "The strictest. Block beats sending to a person, which beats a safer version, which beats approve." },
      { h3: "The action is under the limit. Why was it blocked?" },
      { p: "Limits apply only to what policies would let through. A policy that blocks or sends to a person stands, whatever the limit is." },
      { h3: "Why was it blocked with no policy involved?" },
      { p: "Either the agent is paused, or nobody's approval authority covers that action at that size, so there is no one to ask." },
      { h3: "What happens if nobody decides?" },
      { p: "It goes once to the next person able to decide it. If they do not decide either, it is rejected. Silence never approves. See [when nobody decides](/docs/api/approvals#when-nobody-decides)." },
      { h2: "Trust and safety" },
      { h3: "Can an agent approve its own action?" },
      { p: "No. Only a signed-in person can decide. No API key can, whatever its scopes. See [a key cannot approve](/docs/api/authentication#a-key-cannot-approve)." },
      { h3: "Can someone raise their own approval authority?" },
      { p: "No, not even someone with no limit. You can give or take away only what you could approve yourself. See [who may change it](/docs/approval-authority#who-may-change-it)." },
      { h3: "What if Warg goes down?" },
      { p: "With the SDK's default, the action does not happen. You can choose otherwise, and then nothing reaches the record for those actions. See [when Warg is unreachable](/docs/api/errors#when-warg-is-unreachable)." },
      { h3: "How do I know the record was not changed?" },
      { p: "Each event's hash covers the one before it, so you can [check it yourself](/docs/api/record#verify-it-yourself), with your own code and your own copy." },
      { h2: "Getting started" },
      { h3: "What is built today?" },
      { p: "[This page](/docs/architecture/status) is kept up to date. Pages about something that only runs in the demo say so at the top." },
      { h3: "Can I try it without touching production?" },
      { p: "Yes, in three ways. [Replay](/docs/shadow-mode#replay-your-history) shows what your rules would have done over past actions, and nothing runs. Watch only lets every action run and records what Warg would have decided. A `wk_test_` key uses your real agents and rules, and keeps its own actions and record." },
    ],
  },
];
