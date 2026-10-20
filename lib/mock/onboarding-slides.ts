/**
 * The onboarding carousel (ADDENDUM-02 A6). Copy and the illustrative product data each slide shows.
 * These are marketing mockups built from real components, so their figures live here, not in the record.
 */
export type SlideId = "approvals" | "customers" | "audits" | "learning" | "policies" | "slack";

export type Slide = {
  id: SlideId;
  name: string;
  headline: string;
  line: string;
  /** Which text color reads on the slide's background. */
  ink: "light" | "dark";
};

export const slides: Slide[] = [
  { id: "approvals", name: "Approvals", headline: "Decide in two keys.", line: "Every action that needs a person, with the agent's case and the policy that held it.", ink: "light" },
  { id: "customers", name: "Customers", headline: "One story per customer.", line: "Every agent, every vendor, every promise and payment, in one timeline.", ink: "light" },
  { id: "audits", name: "Audits", headline: "Close the month with proof.", line: "Money and customer checks run on their own. You review the exceptions.", ink: "light" },
  { id: "learning", name: "Learning", headline: "Approve less every week.", line: "Warg learns from your decisions and suggests safer, higher limits with the evidence.", ink: "light" },
  { id: "policies", name: "Policies", headline: "Rules in plain English.", line: "Write the policy as a sentence. See its effect on last month before you publish.", ink: "light" },
  { id: "slack", name: "Slack", headline: "Approve from where you work.", line: "Decide from Slack or email. Every decision lands on the record.", ink: "light" },
];

export const approvalsSlide = {
  actionId: "act_8NC3T",
  toast: { title: "Approved.", body: "Refund of $2,000.00 to Grace Liu is on its way." },
};

export const customersSlide = {
  customerId: "cus_7HX2Q",
  banner: "1 promise to this customer is overdue: ship replacement was due Fri, Oct 16.",
};

export const auditsSlide = {
  money: { moved: 412870.55, actions: 1280, matched: 1271, exceptions: 4, pending: 5 },
  customers: { checked: 3577, flagged: 2 },
  commitments: { open: 38, overdue: 1 },
  exception: { label: "Refund executed twice", amount: 2370.18, customer: "Theo Laurent", system: "Stripe" },
  signedOff: { by: "Priya Raman", title: "Controller", at: "Sat, Oct 3 at 10:12 AM", period: "September 2026" },
};

export const learningSlide = {
  /** Weekly autonomy: share of actions decided by policy. */
  weeks: [0.41, 0.43, 0.46, 0.45, 0.49, 0.52, 0.58, 0.6, 0.63, 0.62, 0.66, 0.68],
  labels: ["Jul 27", "Aug 3", "Aug 10", "Aug 17", "Aug 24", "Aug 31", "Sep 7", "Sep 14", "Sep 21", "Sep 28", "Oct 5", "Oct 12"],
  marker: { week: 6, label: "Refund limit raised to $500.00" },
  suggestion: { from: 500, to: 1000, approved: 94, total: 96 },
};

export const policiesSlide = {
  sentence: "When the support agent proposes a refund over $500.00 for a customer of under one year, send it to Support leads.",
  nodes: [
    { kind: "trigger", text: "Support agent proposes a refund" },
    { kind: "condition", text: "Amount is over $500.00 and customer tenure is under 1 year" },
    { kind: "outcome", text: "Send to Support leads" },
  ] as const,
  impact: { automatic: 212, people: 31, blocked: 0 },
};

export const slackSlide = {
  workspace: "Fieldstone",
  agentId: "agt_support",
  action: "Refund $2,000.00 to Grace Liu",
  why: "Over the $500.00 refund limit. Damage confirmed in four photos.",
  reply: { by: "Maya Chen", text: "approved it", reason: "Photos confirm the split seam. Long-term customer." },
};
