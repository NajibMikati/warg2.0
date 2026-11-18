/**
 * The shape of Warg's documentation: tabs, groups and pages. Written pages come from content/docs.ts; every other
 * page is a draft with its planned sections, so the full structure is in place while the details are decided.
 * Integration pages are generated from content/integrations.ts.
 */
import type { Block } from "@/components/landing/prose";
import { written, type DocPage as WrittenPage } from "./docs";
import { agentQuestionEndpoints, errorCodes, peopleEndpoints, personSample, RATE_LIMITS_DOC, recordEndpoints, resourceBlocks, resources, samples, webhookEvents } from "./api-spec";
import type { TourName } from "@/components/landing/tours";
import { deepen } from "./docs-deep";
import { rewrites } from "./docs-3";
import { engineeringPages } from "./docs-engineering";
import { guides } from "./docs-guides";
import { categories, integrations } from "./integrations";

export type DocEntry = {
  /** Path under the docs root: "" is the home page, "api/checks" is /api/checks. */
  slug: string;
  title: string;
  description: string;
  blocks: Block[];
  /** A page still being written: its planned sections are shown as a frame. */
  draft?: boolean;
  /** Written, but describing something not built yet. The page says so at the top and in the sidebar. */
  planned?: boolean;
  /** Works in the demo, and is not connected for a real workspace yet. The page says so at the top. */
  demoOnly?: boolean;
  /** A Warg 2.0 page inside a current group: it answers at its address, and the sidebar and search leave it out. */
  hidden?: true;
  /** For API pages: the method and path the page documents. */
  endpoint?: { method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; path: string };
};
/** `hidden`: Warg 2.0's guides, set aside. Their pages still build and answer at their addresses, with a note, but the sidebar and search leave them out. */
export type DocGroup = { title: string; pages: DocEntry[]; hidden?: true };
export type DocTab = { id: string; label: string; groups: DocGroup[] };

const w = (slug: string): DocEntry => {
  const p = written.find((x: WrittenPage) => x.slug === slug);
  if (!p) throw new Error(`No written docs page "${slug}"`);
  return { slug: p.slug, title: p.title, description: p.description, blocks: p.blocks };
};

const page = (slug: string, title: string, description: string, blocks: Block[]): DocEntry => ({ slug, title, description, blocks });

/** A page describing something not built yet. */
const planned = (slug: string, title: string, description: string, blocks: Block[]): DocEntry => ({ ...page(slug, title, description, blocks), planned: true });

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
  description: `Connect ${i.name} to Warg: what Warg reads from it, what it ${i.kind === "system" ? "checks" : "can approve or send"}, and how to set it up.`,
  blocks: [
    { p: i.sub },
    ...("still" in i.shot ? [{ still: i.shot.still, label: i.shot.label, tone: i.tone } as Block] : []),
    { h2: i.kind === "sdk" ? "What your agent sends" : `What Warg reads from ${i.name}` },
    { list: i.reads },
    { h2: i.acts.heading },
    { list: i.acts.items },
    { h2: "Set it up" },
    { steps: i.setup.map((s, n) => ({ title: `Step ${n + 1}`, body: s })) },
    { note: i.kind === "sdk" ? "The TypeScript SDK is built. Other languages are planned. See [what is built](/docs/architecture/status)." : `This connection runs in the demo today, and is not connected for a real workspace yet. See [what is built](/docs/architecture/status). To talk about ${i.name}, [contact us](/contact?source=integrations).`, tone: "warning" },
  ],
}));

/** Warg 3.0's quickstart: from last month's closed cases to a first verdict, with the endpoints that exist today. */
const firstVerdict: DocEntry = page("first-verdict", "Quickstart: your first verdict", "Find out whether AI can take over a recurring task: import last month's closed cases, and Warg grades the AI by what really happened.", [
  { p: "Warg answers one question per task: can AI take it over? It runs your AI on real cases beside your team, grades both against what actually happened, and gives the task a verdict: go, or not yet. Nothing the AI does reaches a customer or a live system." },
  { h2: "With no code" },
  { p: "Open Past cases in Warg and drop a CSV of last month's closed cases, one row per case: columns starting team_ hold the team's answer, ai_ the AI's, and outcome_ what really happened. Warg works out what the task is graded on from the outcome columns and shows the verdict in your browser before anything is imported. A sample file is on the page." },
  { code: `id,team_decision,team_amount,ai_step,ai_decision,ai_amount,outcome_decision,outcome_amount
ord_48213,refund,42.00,issue_refund,refund,42.00,refund,42.00
ord_48214,refund,118.50,issue_refund,refund,128.50,refund,118.50`, title: "cases.csv" },
  { h2: "With the SDK" },
  { p: "Wrap the tools you already give your agent. Writes are captured and answered as the real system would, and never run; reads run as they do today. A retry after a timeout is recorded once." },
  { code: `import { Warg } from "@trywarg/sdk";

const warg = new Warg(); // WARG_API_KEY

// Last month first: closed cases, outcomes known. Any number; split for you.
await warg.tasks.importCases(taskId, pastCases);

// Then live cases, beside your team.
const tools = warg.shadow(caseId, { lookupOrder, issueRefund }, { writes: ["issueRefund"] });
await agent.run({ tools }); // issueRefund is captured, never sent

// When the case closes, what really happened:
await warg.cases.setOutcome(caseId, { fields: { decision: "refund", amount: 4200 } });`, title: "Shadow an agent" },
  { h2: "With the API" },
  { h2: "1. Name the task and its bar" },
  { p: "A task is one kind of recurring work, such as refund requests. Its bar is the success rate you require before handing it over, and its fields are what each case is graded on. Amounts match within a tolerance, in the field's own unit. Create it from Past cases in the app, or with a signed-in session:" },
  { code: `POST /v1/tasks
{
  "name": "Refund requests",
  "bar": 0.98,
  "fields": [
    { "name": "decision", "kind": "exact" },
    { "name": "amount", "kind": "amount", "tolerance": 0 }
  ]
}`, title: "Create a task" },
  { h2: "2. Import last month's closed cases" },
  { p: "Each case holds the team's steps, the AI's steps from running it on the same case, and the outcome: what the business ended up with once the case closed. Their outcomes are already known, so the verdict comes back with the import. A case already imported, by its id in your system, is skipped." },
  { code: `POST /v1/tasks/{task_id}/cases
{
  "source": "past",
  "cases": [{
    "id": "ord_48213",
    "team": [{ "action": "issue_refund", "fields": { "decision": "refund", "amount": 4200 } }],
    "ai":   [{ "action": "issue_refund", "fields": { "decision": "refund", "amount": 4200 } }],
    "outcome": { "fields": { "decision": "refund", "amount": 4200 } }
  }]
}`, title: "Import cases" },
  { h2: "3. Read the verdict" },
  { p: "GET /v1/tasks/{task_id} returns the verdict: cases graded, how often the AI and the team were right by the same outcomes, the lowest rate the evidence supports, and go when that clears the bar. Not yet comes with how many more cases at this rate would clear it, or, when the AI is below the bar, that more cases will not, and the steps where it fails." },
  { h2: "4. Shadow live cases" },
  { p: "On new cases, the AI's tool calls go to Warg instead of the real system. POST /v1/cases/{case_id}/actions records the action on the case's AI track and answers it as the real system would, marked captured and never sent. Send a key with each step, the same on every retry, and it is recorded once. When the case closes, POST /v1/cases/{case_id}/outcome adds what really happened. A later outcome replaces an earlier one, so a reversed refund changes the grade at once, and both stay on the record." },
  { note: "Grades and verdicts are computed from the cases, never stored. The lowest supported rate comes from a 95% confidence sequence (a beta-binomial mixture), so it stays valid however often the verdict is read. A fixed-sample interval read after every case would say go wrongly far more often than it claims." },
]);

/** How a case is graded and how a verdict is reached, in the words a risk team reads. */
const gradingDoc: DocEntry = page("grading", "How grading works", "Each case is graded against what really happened. A task's verdict is the lowest rate the evidence supports against the bar you set.", [
  { p: "Warg answers one question per task: can AI take it over? The answer rests on three things: real cases, graded by their outcome, and a rate that is honest about how much evidence there is." },
  { h2: "Two tracks, one outcome" },
  { p: "Every case has two tracks: the steps the team took, and the steps the AI took on the same case. The AI's steps were captured and answered, and never sent. Neither track is the right answer. The outcome is: what the business ended up with once the case closed." },
  { p: "A task is graded on fields you choose, such as the decision and the amount. A side is right when each graded field matches the outcome; an amount matches within its tolerance. A refund later reversed, or a claim reopened, changes the outcome, so it counts against whichever side got it wrong. Cases where the team was wrong and the AI right are counted on their own: they are often the most useful finding." },
  { h2: "Where the AI fails" },
  { p: "When the AI is wrong, Warg records the first of its steps that set a graded field to a wrong value, or the field it never set. The task's page lists these steps, most common first, and each opens the cases that failed there. This is what goes back to the team that built the AI." },
  { h2: "The lowest supported rate" },
  { p: "The same rate on 300 cases and on 30,000 is a different claim, so a verdict never rests on the rate seen. It rests on the lowest rate the evidence supports." },
  { p: "A verdict is read again every time a case closes. A fixed-sample confidence interval read that way says go wrongly far more often than it claims: simulated at a true rate exactly at the bar and read after every case, a standard interval said go in about 30% of runs. Warg uses a 95% confidence sequence instead, a beta-binomial mixture whose prior is centred on the task's bar, which holds however often it is read. The same simulation says go wrongly in under 5% of runs, and it runs in Warg's tests." },
  { h2: "The verdict" },
  { list: [
    "Go: the lowest supported rate is at or above the bar.",
    "Not yet, with about how many more cases at the current rate would clear the bar.",
    "Not yet, when the rate seen is below the bar: more cases will not help, and the steps where the AI fails say what to fix.",
  ] },
  { note: "Grades are computed when a case's tracks or outcome change and kept with the case, so a verdict is one count however many cases a task has. Verdicts themselves are never stored." },
]);

/** The live half: shadowing an agent on new cases, beside the team. */
const shadowDoc: DocEntry = page("shadow", "Shadowing live cases", "Run the AI on new cases beside the team. Reads pass through; writes are captured, answered as the real system would, and never sent.", [
  { p: "After a first verdict on past cases, the AI works new cases as they arrive, alongside the people who do the work today. Nothing it does reaches a customer or a live system." },
  { h2: "Reads pass through, writes stop at Warg" },
  { p: "Your agent keeps its code and its model. Its reads, such as looking up an order, run as they do today, against current data. Its writes, such as issuing a refund, go to Warg instead: Warg records the step on the case's AI track and answers it the way the real system would, so the agent carries on as it would live." },
  { code: `import { Warg } from "@trywarg/sdk";

const warg = new Warg();
const tools = warg.shadow(caseId, { lookupOrder, issueRefund }, {
  writes: ["issueRefund"],
});
await tools.issueRefund({ order: "ord_48213", amount: 4200 }); // captured, never sent`, title: "Shadow a case" },
  { h2: "Retries count once" },
  { p: "A naive shadow copy of an agent can issue the same refund twice when a request times out and is retried. Each captured step carries a key, the same on every retry, and a step already captured is answered again without being recorded twice. The SDK sends one key per call for you." },
  { h2: "Outcomes" },
  { p: "When a case closes, send what really happened. A later outcome replaces an earlier one, so a reversal changes the grade at once, and both stay on the record." },
  { code: `await warg.cases.setOutcome(caseId, {
  fields: { decision: "deny" },
  changed: "Refund reversed: the order was never returned",
});`, title: "Send an outcome" },
  { h2: "On the record" },
  { p: "Creating a task, importing cases, each captured step and each outcome is an event on Warg's tamper-evident record, so the evidence behind every grade can be checked later." },
]);

/** Shadow runs: days of real work, and what Warg learns from them. */
const runsDoc: DocEntry = page("runs", "Shadow runs and what Warg learns", "Let the agent work real cases beside your team for days, read what happened as it happens, and take away what your team does better.", [
  { p: "A verdict on last month's cases says whether the agent could have done the work. A shadow run shows it doing the work: for a window you choose, usually three days, the agent handles every new case beside the people who handle it today. Nothing changes for your customers or your team." },
  { h2: "Start a run" },
  { p: "On a workflow's **Runs** view, choose **New run**, pick how long, and start. Every case opened in the window is part of the run. Outcomes that arrive after it ends still count, so a case that closes on day five is still graded." },
  { code: `const run = await warg.runs.create(taskId, { days: 3 });`, title: "Or from code" },
  { h2: "Read it as it happens" },
  { list: ["**Each day**: cases opened, scored, and how many the agent and the team got wrong, day by day.", "**Activity**: every case opened, every step the agent tried and how Warg answered it, and every outcome, newest first. A running run's page refreshes on its own.", "**Read these first**: the run's cases where either side was wrong.", "**On this run's cases**: proven accuracy on the run alone, against your target."] },
  { h2: "What Warg learns" },
  { p: "The **Learned** view reads every scored case where the outcome shows your team was right and the agent was not, and says how the agent's work differs, in sentences: which step, which field, which way and by how much, with the cases that show it. It also counts the cases where the agent was right and your team was not." },
  { p: "Warg trains no model. What it learns is yours: a note to give whoever builds the agent, and two datasets of outcome-checked cases to tune it with." },
  { table: { head: ["Dataset", "One line per", "Use it for"], rows: [["`team`", "Case the outcome shows your team got right: its steps and the outcome", "Examples, evaluations, fine-tuning"], ["`corrections`", "Case only your team got right: the agent's steps beside your team's", "The most useful rows for tuning: each is a mistake and its fix"]] } },
  { code: `const fixes = await warg.learned.dataset(taskId, "corrections");
// [{ kind: "correction", case: "CLM-55453", agent: [...], corrected: [...], outcome: {...}, first_error: "set_reserve" }]`, title: "Download a dataset" },
  { p: "Each export goes on the record as `dataset.exported`. Cases where your team was wrong are never in a dataset: the outcome decides what counts as right, not the team." },
]);

/** Shadow with no code: Warg as an MCP server in front of the agent's own. */
const mcpProxyDoc: DocEntry = page("mcp-proxy", "Shadow with no code, over MCP", "Point your agent's MCP client at Warg instead of at your MCP server. Reads pass through; writes follow the workflow's autonomy level. No code changes.", [
  { p: "Most agents reach the systems they work in through MCP servers. Warg can sit in front of one: the agent connects to Warg's address for a workflow, Warg connects to your real server, and every tool call passes through Warg on its way." },
  { steps: [
    { title: "Point the workflow at your MCP server", body: "On the workflow's page, under **Connect**, enter your MCP server's https address and the header it needs, such as `Authorization`. Warg seals the header before it is stored and shows only its last characters afterwards. Or call `POST /v1/tasks/{id}/mcp` with `upstream_url` and `headers`." },
    { title: "Point the agent at Warg", body: "Replace your MCP server's address in the agent's configuration with the workflow's Warg address, `/v1/mcp/{id}`, and send a Warg API key as `Authorization: Bearer wk_live_...`. Nothing else changes." },
    { title: "Name the case", body: "Send the ticket or order the agent is working on as a `Warg-Case` header, so its actions land on that case beside your team's. Without it, each MCP session is one case." },
  ] },
  { h2: "Which tools are writes" },
  { p: "A tool is a read when you list it under `reads`, or when your server marks it `readOnlyHint` and you do not list it under `writes`. Every other tool is a write. When Warg cannot tell, it treats a tool as one that changes something." },
  { table: { head: ["Level", "A read", "A write"], rows: [
    ["Shadow", "Runs on your server", "Answered as your server would, recorded, never run"],
    ["Approve each", "Runs on your server", "Waits for a person; runs once approved"],
    ["Under a limit", "Runs on your server", "Runs when its amount is at or under the limit; otherwise waits for a person"],
    ["On its own", "Runs on your server", "Runs on your server"],
  ] } },
  { h2: "Waiting for a person" },
  { p: "A held write waits inside the call for a short while. If nobody has decided yet, the agent gets a tool error saying it is waiting, and calling the tool again with the same arguments continues: the same call on the same case is one step, never two. A rejected write tells the agent not to retry." },
  { h2: "What Warg does not do" },
  { list: ["Keep a stream open: every answer comes back on its own request.", "Reach a private address: the server must be public and https.", "Put reads on the record: only writes, and how each was answered, become steps on the case."] },
]);

/** The ladder: how far an agent may act without a person, earned by the evidence. */
const autonomyDoc: DocEntry = page("autonomy", "The autonomy ladder", "From shadow to acting on its own, one rung at a time: each level is earned by proven accuracy on real cases, and lost when the evidence stops holding.", [
  { p: "A verdict says whether an agent is good enough. The ladder is what you do with it: how far the agent may act without a person, set per workflow, and never further than the evidence supports." },
  { table: { head: ["Level", "What happens to the agent's actions", "Needs"], rows: [
    ["Shadow", "Captured and answered as the real system would. Never sent.", "Nothing. Every workflow starts here."],
    ["Approve each", "Each waits for a person, who approves or rejects it in Warg.", "Nothing: a person sees every action first."],
    ["Under a limit", "Actions at or under the limit run. The rest wait for a person.", "Proven accuracy at or above the target on the cases under the limit."],
    ["On its own", "Every action runs.", "Proven accuracy at or above the target on the whole workflow."],
  ] } },
  { h2: "A verdict per slice" },
  { p: "Small refunds are not large refunds. A limit is set on one scored amount, and Warg grades the cases whose real outcome falls under it on their own. A workflow can be proven under $200 long before it is proven everywhere, and the agent can take the small cases while people keep the rest." },
  { h2: "Earned, then kept" },
  { p: "Moving up is checked when you ask: a level the evidence does not support is refused with `409 not_earned`, and the message says what is missing. Moving down always works." },
  { p: "The check runs again every time a grade changes: an outcome arrives, a case is reopened, a refund is reversed. When the evidence no longer supports the level, Warg moves the workflow to Approve each in the same transaction and records why. It never drops to shadow on its own, so actions already flowing keep reaching a person instead of stopping without notice." },
  { h2: "When Warg cannot tell" },
  { p: "An action whose amount is missing, or is not a number, is held for a person under a limit. Warg sends nothing itself at any level: an allowed or approved action is carried out by the agent's own tool." },
  { code: `const tools = warg.shadow(caseId, { lookupOrder, issueRefund }, { writes: ["issueRefund"] });

// Shadow: captured and answered. Approve each: waits for a person, then runs.
// Under a limit: runs at once when small enough. On its own: runs at once.
await tools.issueRefund({ order: "ord_48213", amount: 4200 });`, title: "The same code at every level" },
  { code: `await warg.tasks.setAutonomy(taskId, "limit", { field: "amount", max: 20000 }); // $200, in cents`, title: "Move up, when the evidence allows" },
  { h2: "After go-live" },
  { p: "Once the agent acts, outcomes still arrive from the systems of record, so reversals, reopenings and corrections keep grading it. A drop shows on the workflow's page and in the record as `autonomy.stepped_down`." },
]);

/** The 3.0 endpoints, at the top of the API reference. */
const tasksApi: DocEntry[] = [
  page("api/tasks", "Tasks", "Create a task with its bar and graded fields, list tasks with their verdicts, and read one task with its recent cases.", [
    { p: "POST /v1/tasks creates a task: a name, a bar between 0 and 1, and the fields each case is graded on. It needs a signed-in person. GET /v1/tasks lists every task with its verdict. GET /v1/tasks/{id} returns one task, its verdict and its most recent cases." },
    { code: `POST /v1/tasks
{ "name": "Refund requests", "bar": 0.98,
  "fields": [{ "name": "decision", "kind": "exact" }, { "name": "amount", "kind": "amount", "tolerance": 0 }] }`, title: "Create a task" },
  ]),
  page("api/cases", "Cases", "Import cases into a task, read a case and its grade, capture the AI's actions, and send outcomes.", [
    { p: "POST /v1/tasks/{id}/cases imports up to 5,000 cases, past or live; a case already imported, by its id, is skipped. GET /v1/cases/{id} returns a case with both tracks and its grade. POST /v1/cases/{id}/actions records one step the agent tried and answers it by the workflow's autonomy level: captured with a reply, held for a person, or allowed; send a key to make retries safe. POST /v1/cases/{id}/outcome records what really happened." },
  ]),
];

export const docTabs: DocTab[] = [
  {
    id: "guides",
    label: "Guides",
    groups: [
      { title: "Get started", pages: [w(""), firstVerdict, gradingDoc, shadowDoc, mcpProxyDoc, runsDoc, autonomyDoc] },
      { title: "Warg 2.0", hidden: true, pages: [w("quickstart"), w("how-warg-works"), draft("concepts", "Core concepts", "Actions, decisions, limits, approval authority, policies and the record, and how they fit together.", ["Actions", "Decisions", "Limits", "Approval authority", "Policies", "The record"])] },
      {
        title: "Agents",
        hidden: true,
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
        hidden: true,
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
        hidden: true,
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
        hidden: true,
        pages: [
          w("money-checks"),
          draft("money/exceptions", "Exceptions", "Assign, explain and close a payment that did not match.", ["Assigning", "Explaining", "On the report"]),
          draft("money/evidence-packs", "Evidence packs", "One PDF per exception for finance and auditors.", ["What is in a pack", "Downloading"]),
          draft("money/systems", "Systems of record", "Connect Stripe, Shopify, NetSuite and your bank.", ["Connecting a system", "What Warg reads", "Health"]),
        ],
      },
      {
        title: "Customers",
        hidden: true,
        pages: [
          w("customers"),
          draft("customers/promises", "Promises", "Commitments agents make to customers, tracked until kept.", ["How promises are recorded", "Overdue promises"]),
          draft("customers/privacy", "Personal data and privacy", "Every read of personal data on the record, and answering privacy requests.", ["Data access", "Unlinked reads", "Privacy exports"]),
        ],
      },
      {
        title: "Audits",
        hidden: true,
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
      { title: "Reference", hidden: true, pages: [w("glossary"), w("faq")] },
    ],
  },
  {
    id: "architecture",
    label: "Architecture",
    groups: ["Overview", "Core", "Operating it", "Security", "Reference"].map((title) => ({
      // The architecture describes Warg 2.0's decision engine; set aside until it is rewritten for 3.0.
      hidden: true as const,
      title,
      pages: engineeringPages.filter((p) => p.group === title).map(({ slug, title: t, description, blocks }) => ({ slug, title: t, description, blocks })),
    })),
  },
  {
    id: "api",
    label: "API reference",
    groups: [
      {
        title: "Overview",
        pages: [
          page("api", "API reference", "Warg's HTTP API: tasks, cases, captured actions and outcomes, and the record behind every grade.", [
            { p: "The API accepts and returns JSON over HTTPS, uses standard verbs and status codes, and authenticates with a workspace key. Its center is one call, [`POST /v1/checks`](/docs/api/checks): your agent asks before it acts, and acts only on the answer." },
            { note: "The API is in preview and not yet hosted at the address below. Keys are issued by the Warg team while the dashboard is connected to it. Everything marked **Soon** in this section is planned and not built.", tone: "warning" },
            { h2: "Base URL" },
            { code: "https://api.trywarg.com", title: "Base URL" },
            { h2: "Your first call" },
            { tabs: [{ label: "cURL", code: 'curl -X POST https://api.trywarg.com/v1/checks \\\n  -H "Authorization: Bearer $WARG_API_KEY" \\\n  -H "Idempotency-Key: $(uuidgen)" \\\n  -H "Content-Type: application/json" \\\n  -d \'{"agent":"agt_support","action":"refund","amount":86000,"customer":"cus_7HX2Q"}\'' }, { label: "TypeScript", code: 'import { Warg } from "@trywarg/sdk";\n\nconst warg = new Warg();\n\nconst result = await warg.check({ agent: "agt_support", action: "refund", amount: 86000, customer: "cus_7HX2Q" });' }] },
            { h2: "What is built" },
            { table: { head: ["Area", "State"], rows: [["Checks, actions, decisions", "Built"], ["Agents: list and update", "Built"], ["The record: verify and export", "Built"], ["Keys, scopes, idempotency, rate limits", "Built"], ["TypeScript SDK", "Built, not yet on npm"], ["People deciding, undo, delegation, timeouts, questions", "Built"], ["Every screen but Audits, and most of Settings, on this data", "Built"], ["Sign-in through WorkOS", "Next, needs an account"], ["The other screens, on this data", "Next"], ["Slack", "Next"], ["Policies, customers, reconciliations, reports, webhooks", "Planned"], ["Python and Go SDKs, CLI, MCP server", "Planned"]] } },
            { h2: "Resources" },
            { cards: resources.map((r) => ({ title: r.title, body: r.description, href: `/docs/api/${r.slug}` })) },
            { h2: "Versioning" },
            { p: "The version is part of the path, `/v1`. Additive changes, such as new fields, ship without a new version, so your code should ignore fields it does not recognize. While the API is in preview, breaking changes are possible and will be announced in the [changelog](/changelog)." },
          ]),
          page("api/authentication", "Authentication", "Workspace API keys, scopes and rotation.", [
            { p: "Send a workspace key in the `Authorization` header of every request." },
            { code: "Authorization: Bearer wk_live_8fK2mQ...", title: "Header" },
            { p: "A key is shown once, when it is created. Warg keeps only its SHA-256 hash, so a key cannot be recovered, and a copy of Warg's database does not contain usable keys." },
            { h2: "Scopes" },
            { p: "Give each key the least it needs. An agent's key should have only `checks:write`, so a leaked key cannot read your record or raise a limit." },
            { table: { head: ["Scope", "Allows"], rows: [["`checks:write`", "`POST /v1/checks`, and reading and answering questions."], ["`records:read`", "Reading actions, decisions, agents and the record."], ["`agents:write`", "Changing limits, Watch only and status."], ["`keys:write`", "Listing, rotating and revoking keys in the key's own workspace and mode."]] } },
            { p: "A key without the scope a call needs gets `403 forbidden`." },
            { h2: "Test and live keys" },
            { p: "`wk_test_` keys use your real agents, limits, policies and people, but keep separate actions, decisions and their own record. A test key cannot read live data, and a live key cannot read test data; the database enforces this, not just the API." },
            { h2: "Rotating a key" },
            { p: "`POST /v1/keys/{id}/rotate` makes a replacement with the same name, mode and scopes, and returns it once, in `key`. By default the old key stops at once, which is what a leak calls for. For a routine rotation, send `{\"overlap_minutes\": 60}`, up to a week, so both work while you deploy." },
            { p: "`POST /v1/keys/{id}/revoke` stops a key on its next request, including one still in its overlap. Repeating it is safe. `GET /v1/keys` lists keys by id and hint, and never shows a key or its hash. Each rotation and revocation goes on the record." },
            { p: "These need the `keys:write` scope, which a key holds only if it was created with it. Holding it means being able to replace any key in that workspace and mode, and receive the new one, so keep it out of an agent's key. An owner or admin signed in to Warg can do the same from the dashboard; a member cannot. A rotated key cannot be rotated again: if the response is lost, use another key with the scope, or ask us." },
            { h2: "A key cannot approve" },
            { p: "Only a signed-in person can decide an action. No scope lets a key do it, so an agent holding its own key can never approve what it proposed. See [Approvals](/docs/api/approvals)." },
            { h2: "Separation between workspaces" },
            { p: "Every request runs in a database role that can see only its own workspace and mode, through Postgres row level security. A query that forgets a filter still returns only your rows. That role has no access to keys at all." },
          ]),
          page("api/errors", "Errors", "Error codes and what to do about each.", [
            { p: "Errors return a status code and a JSON body with a machine-readable `code`, and a sentence you can log. When a specific field is at fault, `param` names it." },
            { code: '{\n  "error": {\n    "code": "invalid_request",\n    "message": "amount must be a positive integer, in cents.",\n    "param": "amount"\n  }\n}', title: "Error body" },
            { h2: "Codes" },
            { table: { head: ["Status", "Code", "Meaning"], rows: errorCodes.map(([a, b, c]) => [a, `\`${b}\``, c]) } },
            { h2: "Request ids" },
            { p: "Every response, success or failure, has a `Warg-Request-Id` header. Include it when you contact us." },
            { h2: "Unknown fields" },
            { p: "A request with a field Warg does not recognize is refused with `invalid_request`, rather than ignored. A misspelled `ammount` must not look like an action with no amount." },
            { h2: "When Warg is unreachable" },
            { p: "Your agent has to decide what an outage means. With the SDK, `onUnreachable: \"hold\"`, the default, throws `WargUnreachableError` after its retries, so the action does not happen. `\"allow\"` answers `approve` with `unrecorded: true` and calls your `onUnrecorded`. Nothing reaches the record in that case, so choose it only where a stopped agent costs more than an unchecked action." },
          ]),
          page("api/idempotency", "Idempotency", "Retry safely with an idempotency key.", [
            { p: "A timeout does not tell you whether the server finished. Send an `Idempotency-Key` header with `POST /v1/checks`, and retrying with the same key returns the first answer instead of creating a second action. The TypeScript SDK sends one for every check and keeps it the same across its retries." },
            { code: "Idempotency-Key: 6f1c2e4a-9b07-4d1e-8a35-2f7c1b9e0d44", title: "Header" },
            { h2: "How it behaves" },
            { table: { head: ["Situation", "Result"], rows: [["Same key, same body", "The first answer, with the header `Idempotent-Replayed: true`."], ["Same key, same body in a different key order", "Treated as the same request."], ["Same key, different body", "`409 idempotency_conflict`."], ["Same key, while the first is still running", "Waits for the first, then returns its answer."], ["The first attempt failed", "Nothing was saved, so the retry runs as new."], ["More than 24 hours later", "The key is free again, and the request runs as new."]] } },
            { p: "The key and the action are saved in one transaction, so there is no moment when one exists without the other. Keys are 1 to 255 characters, and belong to one workspace and mode." },
          ]),
          page("api/pagination", "Pagination", "Cursor-based lists.", [
            { p: "List endpoints return a page and a cursor. Pass `next_cursor` back as `cursor` until `has_more` is false." },
            { code: '{\n  "object": "list",\n  "data": [ ... ],\n  "has_more": true,\n  "next_cursor": "cur_YWN0XzAxazd4"\n}', title: "A page" },
            { p: "Treat a cursor as opaque. Because a cursor marks a position rather than a page number, new actions arriving while you read cannot make you see one twice or miss one." },
            { h2: "Order" },
            { p: "Actions and decisions come newest first. Agents come by id. Record events come oldest first, because the chain is verified from its start." },
            { h2: "Page size" },
            { p: "`limit` from 1 to 100, default 20." },
            { h2: "In the SDK" },
            { code: 'for await (const action of warg.actions.iterate({ status: "waiting" })) {\n  console.log(action.summary);\n}', title: "Every page" },
          ]),
          page("api/rate-limits", "Rate limits", "Limits per key and what happens above them.", [
            { table: { head: ["Endpoint", "Limit"], rows: [["`POST /v1/checks`", `${RATE_LIMITS_DOC.checks} requests per second per key`], ["Everything else", `${RATE_LIMITS_DOC.other} requests per second per key`]] } },
            { p: "Each key is counted separately, in one-second windows. Requests refused for a bad key do not count." },
            { h2: "Retry-After" },
            { p: "Above the limit, Warg returns `429 rate_limited` with a `Retry-After` header in seconds. The TypeScript SDK waits that long and retries." },
          ]),
          page("api/approvals", "Approvals", "How people decide what agents cannot, and how an agent hears the answer.", [
            { p: "A check that returns `send_to_person` creates a waiting action. From there a person decides it, it times out, or the agent is asked a question first. The agent must not act until it has an answer." },
            { h2: "How an agent hears the answer" },
            { code: 'const result = await warg.check(params);\n\nif (result.outcome === "send_to_person") {\n  const answer = await warg.waitForDecision(result.id, { timeoutMs: 5 * 60_000 });\n\n  if (answer.status === "approved") {\n    await carryOut(answer.decision.instead ?? params); // A change says what to do instead.\n  } else if (answer.status === "waiting") {\n    await tellCustomer("We are still reviewing this.");\n  } else {\n    await tellCustomer(answer.decision.reason);\n  }\n}', title: "Waiting for a person" },
            { p: "`waitForDecision` needs a key with `records:read`, and it returns only once a decision can no longer be undone. If you read the API yourself, do not act on a person\'s decision before its `final_at`. Webhooks, so you need not poll, are planned." },
            { h2: "Signing in" },
            { p: "Everything below needs a person. It takes a session, from the dashboard\'s cookie or an `Authorization: Bearer ws_...` header, and an API key is refused whatever its scopes. A cookie is accepted only from Warg\'s own pages. Sign-in through WorkOS is not connected yet." },
            { h2: "What the agent can put on the case" },
            { p: "A person decides from what your agent sends in `metadata`. A string in `reasoning` shows as the agent\'s reasoning. An `evidence` array of `{ label, system, ref, kind }`, with `kind` as `order`, `photo`, `conversation`, `account`, `document` or `record`, shows as the evidence. Other strings and numbers show as details." },
            { code: '{\n  "agent": "agt_support",\n  "action": "refund",\n  "amount": 86000,\n  "customer": "cus_7HX2Q",\n  "metadata": {\n    "order": "1042",\n    "reasoning": "The order arrived damaged, and the customer sent photos.",\n    "evidence": [\n      { "label": "Order 1042", "system": "Shopify", "ref": "1042", "kind": "order" }\n    ]\n  }\n}', title: "A check with a full case" },
            { h2: "Who may decide" },
            { list: ["Anyone whose approval authority covers the kind of action at this size. It does not have to be the person it was assigned to.", "For a change, the check applies to the new amount, so no one can approve a version beyond their authority.", "Rejecting needs authority for the kind of action, at any size.", "Two people deciding at once get one decision. The second gets `409 already_decided`.", "Every decision needs a reason."] },
            ...peopleEndpoints.flatMap((e): Block[] => [{ h2: e.title }, { api: { method: e.method, path: e.path, desc: e.desc, fields: e.params, samples: personSample(e), response: JSON.stringify(e.response, null, 2) } }]),
            { h2: "When nobody decides" },
            { p: "Each waiting action has a `timeout_at`, four hours by default, and from one hour to a day per workspace. When it passes, the action goes once to the next person in the chain able to decide it, with a fresh timeout. If that person does not decide either, or there is no one else, it is rejected with `decided_by.kind` of `timeout`, and the reason `No one decided in time.` Silence never approves." },
            { h2: "Delegation" },
            { p: "While a delegation runs, actions that would reach you reach your delegate, up to the lower of your authority and theirs. Above that it climbs the chain past them. Decisions they make record both names, with yours in `decided_by.on_behalf_of`." },
            { h2: "Questions from a person" },
            { p: "A person can ask your agent something before deciding. Check for open questions and answer them with the agent\'s own key." },
            ...agentQuestionEndpoints.flatMap((e): Block[] => [{ h2: e.title }, { api: { method: e.method, path: e.path, desc: e.desc, fields: e.params, samples: samples(e), response: JSON.stringify(e.response, null, 2) } }]),
          ]),
          page("api/record", "The record", "How Warg's record shows a change, and how to check it without trusting Warg.", [
            { p: "Every action, answer, limit change and policy version is an event on the record. Each event's hash covers its content and the hash of the event before it, so changing one event breaks every hash after it. Each workspace has one chain for live and one for test." },
            { h2: "What protects it" },
            { list: ["**Append only.** The database refuses to update or delete events, decisions and policy versions, for every role including the owner.", "**One transaction.** An event and the change it describes are saved together or not at all.", "**The chain.** Someone with enough access to switch off that protection and edit a row still leaves a broken chain.", "**Your own copy.** The events are yours to export and verify yourself."] },
            ...recordEndpoints.flatMap((e): Block[] => [{ h2: e.title }, { api: { method: e.method, path: e.path, desc: e.desc, fields: e.params, samples: samples(e), response: JSON.stringify(e.response, null, 2) } }]),
            { h2: "Verify it yourself" },
            { p: "You do not have to take Warg's word for it. To check a chain:" },
            { steps: [{ title: "Read events from the first", body: "Page through `GET /v1/record/events`. `seq` must count up from 1 with no gap." }, { title: "Check the link", body: "Each `prev_hash` must equal the `hash` before it. The first event's `prev_hash` is 64 zeros." }, { title: "Recompute the hash", body: "Remove `object`, `hash` and `prev_hash` from the event, and write what is left as JSON with keys sorted at every level and no added space. The hash is the SHA-256, in hex, of `prev_hash`, a newline, and that text." }] },
            { code: 'import { createHash } from "node:crypto";\n\nconst canon = (v) =>\n  Array.isArray(v) ? `[${v.map(canon).join(",")}]`\n  : v && typeof v === "object" ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(",")}}`\n  : JSON.stringify(v);\n\nlet prev = "0".repeat(64);\nlet seq = 1;\nfor await (const e of events) {\n  const { object, hash, prev_hash, ...content } = e;\n  if (e.seq !== seq++ || prev_hash !== prev) throw new Error(`Broken at ${e.seq}`);\n  const digest = createHash("sha256").update(`${prev}\\n${canon(content)}`).digest("hex");\n  if (digest !== hash) throw new Error(`Altered at ${e.seq}`);\n  prev = hash;\n}', title: "verify.js" },
            { h2: "What the chain does not prove" },
            { p: "A chain shows that what exists has not been altered. On its own it cannot show that the newest events were not cut off the end, because a shorter chain is still valid. To close that gap, keep `head_hash` and `events` from `GET /v1/record/verify` somewhere outside Warg, on a schedule. If a later chain does not contain the hash you kept at that position, it was rewritten." },
            { p: "The record also shows what your agents told Warg, not that it was true. Comparing what was approved to what the payment system really did is the job of money checks, which are planned." },
          ]),
        ],
      },
      { title: "Tasks and cases", pages: tasksApi },
      { title: "Resources", hidden: true, pages: resources.map((r) => ({ slug: r.slug === "checks" ? "api/checks" : `api/${r.slug}`, title: r.title, description: r.description, blocks: resourceBlocks(r), planned: !r.built, endpoint: { method: r.endpoints[0]!.method, path: r.endpoints[0]!.path } })) },
      {
        title: "Webhooks",
        hidden: true,
        pages: [
          planned("api/webhooks", "Webhooks", "Hear about decisions and exceptions as they happen.", [
            { p: "Add an endpoint in **Settings**, **Webhooks**. Warg sends a `POST` with a JSON event for each event type you choose." },
            { code: '{\n  "id": "evt_1QK8",\n  "type": "decision.made",\n  "created_at": "2026-10-18T13:44:02Z",\n  "data": { "object": { "id": "dec_DVD88", "outcome": "approve", "action": "act_40H9C" } }\n}', title: "An event" },
            { h2: "Retries" },
            { p: "Respond with any 2xx within 10 seconds. Otherwise Warg retries with backoff for up to three days." },
            { h2: "Testing" },
            { p: "**Send test event** on an endpoint delivers a sample of each type." },
          ]),
          planned("api/webhooks/events", "Event types", "Every event Warg can send.", [{ table: { head: ["Type", "Sent when"], rows: webhookEvents.map(([a, b]) => [`\`${a}\``, b]) } }]),
          planned("api/webhooks/signatures", "Signatures", "Verify that an event came from Warg.", [
            { p: "Each delivery has a `Warg-Signature` header: a timestamp and an HMAC-SHA256 of the timestamp and body, signed with your endpoint's secret." },
            { code: 'import { verifyWebhook } from "@trywarg/sdk";\n\nconst event = verifyWebhook(body, req.headers["warg-signature"], process.env.WARG_WEBHOOK_SECRET);', title: "Verify a delivery" },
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
          planned("sdks/python", "Python SDK", "Check actions from agents written in Python.", [
            { code: "pip install warg", title: "Install" },
            { h2: "Check before acting" },
            { code: 'import os\nfrom warg import Warg\n\nwarg = Warg(api_key=os.environ["WARG_API_KEY"])\n\nresult = warg.check(agent="agt_support", action="refund", amount=86000, customer="cus_7HX2Q")\n\nif result.outcome == "approve":\n    issue_refund()\nelif result.outcome == "send_to_person":\n    tell_customer(f"{result.to} is reviewing this.")\nelse:\n    tell_customer(result.reason)', title: "agent.py" },
            { h2: "Async" },
            { code: "from warg import AsyncWarg\n\nwarg = AsyncWarg()\nresult = await warg.check(agent=\"agt_support\", action=\"refund\", amount=86000)", title: "Async" },
          ]),
          planned("sdks/go", "Go SDK", "Check actions from agents written in Go.", [
            { code: "go get github.com/warg/warg-go", title: "Install" },
            { h2: "Check before acting" },
            { code: 'client := warg.New(os.Getenv("WARG_API_KEY"))\n\nres, err := client.Check(ctx, warg.CheckParams{\n\tAgent:  "agt_support",\n\tAction: warg.Refund,\n\tAmount: 86000,\n})\nif err != nil {\n\treturn err\n}\nif res.Outcome == warg.Approve {\n\tissueRefund()\n}', title: "main.go" },
          ]),
        ],
      },
      {
        title: "Tools",
        pages: [
          planned("sdks/cli", "CLI", "Test policies and send test actions from your terminal.", [
            { code: "npm install -g @trywarg/cli\nwarg login", title: "Install" },
            { h2: "Send a test action" },
            { code: "warg check --agent agt_support --action refund --amount 860.00", title: "Terminal" },
            { h2: "Run a policy test" },
            { code: "warg policies test pol_refunds --amount 760 --customer-tenure 4", title: "Terminal" },
          ]),
          planned("sdks/mcp", "MCP server", "Give an agent Warg as a tool it must call before acting.", [
            { p: "For agents built on the Model Context Protocol, Warg's MCP server exposes one tool, `check_action`, with the same inputs and outputs as the API." },
            { code: '{\n  "mcpServers": {\n    "warg": {\n      "command": "npx",\n      "args": ["-y", "@trywarg/mcp"],\n      "env": { "WARG_API_KEY": "wk_live_..." }\n    }\n  }\n}', title: "MCP config" },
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
        title: "Overview", hidden: true,
        pages: [
          {
            slug: "integrations",
            title: "Integrations",
            description: "The agent platforms, payment systems and tools Warg works with, and what it reads from each.",
            blocks: [{ cards: integrations.map((i) => ({ title: i.name, body: i.seoTitle, href: `/docs/integrations/${i.slug}` })) }],
          },
        ],
      },
      ...categories.map((c) => ({ title: c, hidden: true as const, pages: integrationPages.filter((p) => integrations.find((i) => `integrations/${i.slug}` === p.slug)?.category === c) })).filter((g) => g.pages.length),
    ],
  },
];

/** Pages that describe a workflow show it being done in the real app, under their opening paragraph. */
const clips: Record<string, { clip: TourName; label: string }> = {
  "agents/limit-suggestions": { clip: "approvals", label: "A suggested limit, reviewed with its evidence and accepted in two clicks." },
  "agents/model-changes": { clip: "model", label: "A model change: the banner, and the limit tightening and coming back on the autonomy chart." },
  "approvals/ask": { clip: "ask", label: "Asking the agent a question before deciding. The item waits for its answer." },
  "policies/steps": { clip: "policies", label: "A rule written as a sentence, its steps added, and the new version published." },
  "policies/versions": { clip: "versions", label: "Every published version of a policy, with who published it and what changed." },
  "money/evidence-packs": { clip: "evidence", label: "A payment with no valid approval behind it, opened and its evidence pack downloaded." },
  "audits/auditor-links": { clip: "report", label: "Sharing a month's report with an auditor as a read-only link." },
  "customers/privacy": { clip: "dataRequest", label: "A privacy request answered with one export of everything recorded about a customer." },
  "agents-and-limits": { clip: "limitEdit", label: "A limit edited in place and saved." },
  "shadow-mode": { clip: "shadow", label: "The shadow report: what Warg would have decided, where money would have waited, and the PDF to forward." },
  "notifications-and-slack": { clip: "slackSettings", label: "Connecting Slack from notification settings, then choosing which approvals are sent there." },
};

for (const tab of docTabs) {
  for (const group of tab.groups) {
    for (const p of group.pages) {
      const shown = clips[p.slug];
      if (shown && !p.draft) p.blocks = [...p.blocks.slice(0, 1), shown, ...p.blocks.slice(1)];
    }
  }
}

for (const tab of docTabs) {
  for (const group of tab.groups) {
    for (const p of group.pages) {
      if (!deepen[p.slug]) continue;
      // The SDK page's reference is replaced whole; every other page keeps its overview and gains the detail after it.
      const end = p.slug === "sdks" ? p.blocks.findIndex((b) => "h2" in b && b.h2 === "Options") : -1;
      p.blocks = [...(end === -1 ? p.blocks : p.blocks.slice(0, end)), ...deepen[p.slug]!];
    }
  }
}

/** Screens that still run on the demo's data. A reader must be able to tell this from what a real workspace does. */
const demoOnly = new Set(["agents/limit-suggestions", "agents/model-changes", "approvals/similar", "policies/customer-checks", "money-checks", "money/exceptions", "money/evidence-packs", "money/systems", "customers/promises", "customers/privacy", "reports", "audits/auditor-links", "audits/controls", "notifications-and-slack", "admin/billing"]);
for (const tab of docTabs) for (const group of tab.groups) for (const p of group.pages) if (demoOnly.has(p.slug)) p.demoOnly = true;

/** Warg 2.0 pages that sit inside groups still current in 3.0. */
const HIDDEN_PAGES = new Set(["api/approvals", "sdks/python", "sdks/go", "sdks/cli"]);
for (const t of docTabs) for (const g of t.groups) for (const p of g.pages) if (HIDDEN_PAGES.has(p.slug)) p.hidden = true;

/**
 * Warg 3.0's text for the pages that stay current from 2.0 (content/docs-3.ts). It replaces 2.0's whole, including the
 * detail docs-deep adds; 2.0's words are kept in their sources and in docs/archive/warg-2.0-docs.
 */
for (const t of docTabs)
  for (const g of t.groups)
    for (const p of g.pages) {
      const r = rewrites[p.slug];
      if (!r) continue;
      Object.assign(p, { title: r.title, description: r.description, blocks: r.blocks });
      delete p.draft;
      delete p.planned;
      delete p.demoOnly;
    }
// Archived 2.0 pages link to sections the 3.0 text no longer has: they point at the page instead. Their original links
// are in docs/archive/warg-2.0-docs.
const GONE_SECTIONS = ["/docs/api/authentication#a-key-cannot-approve", "/docs/api/errors#when-warg-is-unreachable"];
for (const t of docTabs)
  for (const g of t.groups)
    for (const p of g.pages) {
      if (!(g.hidden || p.hidden || HIDDEN_PAGES.has(p.slug))) continue;
      let text = JSON.stringify(p.blocks);
      for (const s of GONE_SECTIONS) text = text.split(s).join(s.split("#")[0]!);
      p.blocks = JSON.parse(text);
    }
// The MCP server is still planned, and says so.
for (const t of docTabs) for (const g of t.groups) for (const p of g.pages) if (p.slug === "sdks/mcp") p.planned = true;

export const allDocs = docTabs.flatMap((t) => t.groups.flatMap((g) => g.pages.map((p) => ({ ...p, tab: t.id, group: g.title }))));
export const findDoc = (slug: string) => allDocs.find((d) => d.slug === slug);
export const tabOf = (slug: string) => docTabs.find((t) => t.groups.some((g) => g.pages.some((p) => p.slug === slug)))!;
