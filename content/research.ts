/**
 * Research (/research): publications from the Warg research team. Working papers that propose frameworks and
 * definitions; none reports findings, so none contains data. Findings from shadow reports will be published
 * separately, once collected and anonymized (see app/(marketing)/research/ai-agent-refunds).
 * DRAFT COPY: awaiting the owner's approval before trywarg.com goes live.
 */
import type { Block } from "@/components/landing/prose";
import type { PanelTone } from "@/components/landing/motion/panel";

export type Paper = {
  slug: string;
  date: string;
  kind: "Working paper" | "Technical note";
  title: string;
  abstract: string;
  topics: string[];
  tone: PanelTone;
  blocks: Block[];
};

export const papers: Paper[] = [
  {
    slug: "a-taxonomy-of-agent-actions",
    date: "2026-10-22",
    kind: "Working paper",
    title: "A taxonomy of actions AI agents take with money and customers",
    abstract:
      "We propose a taxonomy for the actions AI agents take inside companies, organized by what an action changes, whether it can be undone, and who bears the cost of a mistake. We argue that controls should be set per action class rather than per agent, and show how the taxonomy maps onto limits, approval authority and post-hoc checks.",
    topics: ["Governance", "Risk"],
    tone: "petrol",
    blocks: [
      { h2: "1. Introduction" },
      { p: "Discussions of AI agent safety tend to treat the agent as the unit of control: an agent is trusted, or supervised, or sandboxed. Inside a company the unit that matters is the action. The same support agent that may answer a shipping question without review should not issue an unlimited refund, and the risk in each case has little to do with the agent and much to do with what the action changes." },
      { p: "This paper proposes a taxonomy of agent actions intended to be practical: each class corresponds to a different control, and the controls compose into the policy an organization actually runs." },
      { h2: "2. Three dimensions" },
      { h3: "2.1 What the action changes" },
      { table: { head: ["Domain", "Examples", "What is at stake"], rows: [["Money", "Refunds, store credit, goodwill payments, discounts, purchase orders", "Funds leave the company or revenue is reduced."], ["Customer", "Promises, delivery dates, statements about policy", "The company takes on an obligation or a liability."], ["Access", "Granting access to internal systems", "Who can see or change data."], ["Communication", "Email campaigns, mass messages", "Reach, reputation and consent."]] } },
      { h3: "2.2 Whether it can be undone" },
      { p: "We distinguish actions that can be reversed within a window through the system they ran in (a refund reversed in a processor within 30 days), actions that can be compensated but not reversed (a goodwill payment, offset by a later charge only with the customer's agreement), and actions that cannot be undone at all (an email already sent). Reversibility determines how much an approval is worth after the fact: for irreversible actions, review must come before execution." },
      { h3: "2.3 Who bears the cost of a mistake" },
      { p: "Some mistakes cost the company (an overpayment), some cost the customer (a wrong statement about their rights), and some cost third parties (an email to people who did not consent). The bearer determines who must be able to see the record: finance, a compliance function, or an external regulator." },
      { h2: "3. From taxonomy to controls" },
      { list: ["**Limits** apply per action type and are expressed in that type's measure: an amount for money, an audience size for communication, a count for access grants.", "**Approval authority** is defined per person per action type, so an action above an agent's limit reaches someone allowed to decide that class.", "**Pre-execution review** is mandatory for irreversible classes above their limit; reversible classes may be approved with a shorter timeout.", "**Post-hoc checks** apply to every money action, comparing what was approved with what the system of record shows."] },
      { h2: "4. Open questions" },
      { list: ["How should composite actions be classified, such as a refund that also makes a promise?", "Where does an action's reversibility window belong when it depends on the payment method?", "Which classes need a second approver rather than a higher one?"] },
      { h2: "5. Conclusion" },
      { p: "Treating the action rather than the agent as the unit of control makes policies readable by the people accountable for them, and makes the record useful to the people who will audit it. We invite comments on the taxonomy and its gaps." },
    ],
  },
  {
    slug: "autonomy-as-a-measured-quantity",
    date: "2026-10-21",
    kind: "Working paper",
    title: "Autonomy as a measured quantity",
    abstract:
      "Agent autonomy is usually described qualitatively. We define it as a measured quantity, the share of an agent's actions decided by policy without a person, and pair it with two signals that make it safe to increase: the rate at which people approve actions unchanged, and the rate of bad outcomes. We describe how the three together can drive limit changes that a person accepts.",
    topics: ["Measurement", "Limits"],
    tone: "sage",
    blocks: [
      { h2: "1. Motivation" },
      { p: "Organizations want their agents to do more on their own over time, but rarely have a principled way to decide when. Limits are raised after an anecdote or a complaint about slow approvals, and lowered after an incident. We propose measuring autonomy directly and changing it only from the record." },
      { h2: "2. Definitions" },
      { table: { head: ["Quantity", "Definition"], rows: [["Autonomy", "Actions decided by policy without a person, divided by all actions, over a period."], ["Approved unchanged", "Actions people approved exactly as proposed, divided by actions people decided."], ["Bad outcome rate", "Approved actions later found wrong (a dispute, a repeat contact about the same issue, a reversal), divided by approved actions."]] } },
      { p: "All three are computed per agent and per action type, because a single figure across types hides the cases that matter." },
      { h2: "3. A rule for raising a limit" },
      { p: "We propose that a limit for one action type should be suggested for increase only when, over a recent window, people approved a large number of that type in the range just above the current limit, almost all of them unchanged, with few or no bad outcomes. The suggestion should state the evidence, and a person should accept it." },
      { note: "Warg's limit suggestions follow this rule. The thresholds are configuration, not constants, and the evidence is shown with every suggestion." },
      { h2: "4. A rule for lowering one" },
      { p: "Limits should fall automatically, without waiting for a person, when the conditions they were earned under no longer hold: the agent's model changes, or its bad outcome rate rises above a threshold. Lowering is cheap, since it only sends more actions to people; raising is the decision that needs evidence." },
      { h2: "5. Limitations" },
      { list: ["Bad outcomes are observed late; a dispute may arrive weeks after the action.", "Approved-unchanged rates can be inflated by reviewers who approve without reading. Time spent per decision is a useful check.", "Small action types may never accumulate enough evidence; for those, limits should be set by people and left alone."] },
    ],
  },
  {
    slug: "when-the-model-changes",
    date: "2026-10-20",
    kind: "Technical note",
    title: "When the model changes: resetting trust in AI agents",
    abstract:
      "Agent vendors update the models behind their agents, often without notice to the companies running them. We argue that a model change should be treated as a new agent for the purpose of limits, propose a procedure for tightening and restoring limits around a change, and note what a vendor could expose to make this easier.",
    topics: ["Limits", "Vendors"],
    tone: "clay",
    blocks: [
      { h2: "1. The problem" },
      { p: "Every limit an agent has was earned by a particular model behaving a particular way. When the vendor swaps the model, the behavior that justified the limit is no longer the behavior in production. Nothing in the agent's interface changes, so nobody notices until the outcomes do." },
      { h2: "2. Detecting a change" },
      { p: "The most reliable signal is the model identifier the agent reports with each action. Where a vendor does not expose it, shifts in the distribution of proposed actions (amounts rising, new action types appearing) are a weaker signal that a person should investigate." },
      { h2: "3. A procedure" },
      { steps: [{ title: "Tighten on detection", body: "The same minute the change is seen, lower the agent's limits for affected action types, so more actions go to people." }, { title: "Collect clean decisions", body: "Count decisions on the new model that people approved unchanged with no bad outcome." }, { title: "Restore after a threshold", body: "Once enough clean decisions have been recorded, return limits to where they were, and record that it happened." }] },
      { still: "w-agent", label: "An agent after a model change: the banner, and the limit tightening and returning on its autonomy chart.", tone: "clay" },
      { h2: "4. What vendors could expose" },
      { list: ["The model identifier with every action.", "Advance notice of model changes, with the date.", "A way to pin a model for a period while limits are re-earned."] },
      { h2: "5. Conclusion" },
      { p: "Trust in an agent is trust in a model's behavior. Making model changes visible, and resetting limits around them, keeps a company's controls tied to the behavior they were set for." },
    ],
  },
];

export const paperBySlug = (slug: string) => papers.find((p) => p.slug === slug);
