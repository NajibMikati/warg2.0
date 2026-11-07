/**
 * Warg's data model. Generic by design: nothing here assumes refunds, a vendor, or an agent.
 * BRIEF section 9 plus ADDENDUM-01 section F, made generic per DECISIONS section 11 and 14.
 */

export type Id = string;
export type ISODate = string;

/* ------------------------------------------------------------------ */
/* Registries                                                          */
/* ------------------------------------------------------------------ */

export type VendorId = string;

export type Vendor = {
  id: VendorId;
  name: string; // "Decagon"
  kind: "vendor" | "in_house";
};

export type ActionDomain = "money" | "customer" | "access" | "communication";

export type FieldKind = "money" | "count" | "text" | "date" | "person" | "reference" | "percent";

export type ActionFieldDef = { key: string; label: string; kind: FieldKind };

export type ActionTypeId = string;

export type ActionTypeDefinition = {
  id: ActionTypeId; // "refund"
  label: string; // "Refund"
  noun: string; // "refund"
  domain: ActionDomain;
  icon: string; // lucide icon name, resolved in components/icons
  fields: ActionFieldDef[];
  limitKind: "amount" | "count" | "none";
  reversibility: Reversibility;
  /** Most common reason people give when deciding this type, used to prefill the reason row. */
  defaultReasons: { approve: string; reject: string };
};

/* ------------------------------------------------------------------ */
/* People and agents                                                   */
/* ------------------------------------------------------------------ */

export type Role = "admin" | "approver" | "auditor";

export type User = {
  id: Id;
  name: string;
  email: string;
  role: Role;
  title: string;
  team: string;
  location?: string;
  timeZone?: string;
  avatarUrl?: string;
  delegateTo?: { userId: Id; until: ISODate; note?: string };
};

export type Limit = {
  actionTypeId: ActionTypeId;
  kind: "amount" | "count";
  value: number;
  currency?: string;
  period?: "action" | "day";
};

export type Agent = {
  id: Id;
  name: string; // "Support agent"
  vendorId: VendorId;
  modelVersion: string; // "2026-09-30"
  ownerId: Id;
  status: "active" | "paused";
  /** On the server, for a signed-in person. The demo keeps Watch only in the browser. */
  watchOnly?: boolean;
  connectedAt: ISODate;
  watching: boolean;
  description: string;
  limits: Limit[];
  /** In the demo, the first action seen when the agent was connected, kept so its page can show it. */
  firstAction?: { summary: string; reason: string; at: ISODate };
};

/** Who did something. One shape everywhere: avatars, timelines, "decided by". */
export type ActorRef =
  | { kind: "agent"; agentId: Id }
  | { kind: "user"; userId: Id }
  | { kind: "policy"; policyId: Id; version: number }
  | { kind: "system"; name: string };

/* ------------------------------------------------------------------ */
/* Actions and decisions                                               */
/* ------------------------------------------------------------------ */

export type SubjectKind = "customer" | "supplier" | "employee" | "audience";

export type Subject = { kind: SubjectKind; id: Id; name: string };

export type Reversibility = { reversible: boolean; windowDays?: number; via?: string };

export type Action = {
  id: Id; // "act_9F2K1"
  agentId: Id;
  type: ActionTypeId;
  summary: string; // "Refund $2,000.00 to Dana Whitfield"
  amount?: number;
  currency?: string;
  subject: Subject;
  customerId?: Id;
  fields: { key: string; label: string; value: string }[];
  reasoning: string;
  evidence: { label: string; system: string; ref: string; kind: "order" | "photo" | "conversation" | "account" | "document" | "record" }[];
  reversibility: Reversibility;
  /** Safer versions a person can approve instead. `effect` states what the change saves, in the option's own measure. */
  saferOptions?: { label: string; description: string; amount?: number; effect?: { measure: string; before: number; after: number } }[];
  requestedAt: ISODate;
  timesOutAt?: ISODate;
  assignedTo?: Id;
  team: string;
  policyId: Id;
  policyVersion: number;
  whyNeedsYou: string;
};

export type DecisionStatus = "waiting" | "approved" | "approved_with_changes" | "rejected" | "blocked" | "reversed";

export type TimelineEventType = "action" | "decision" | "message" | "money" | "commitment" | "data_access" | "flag";

export type TimelineEvent = {
  id: Id;
  customerId?: Id;
  decisionId?: Id;
  at: ISODate;
  actor: ActorRef;
  type: TimelineEventType;
  subtype?: "proposed" | "routed" | "assigned" | "decided" | "changed" | "executed" | "confirmed" | "kept" | "broken" | "overdue" | "outcome" | "reversed" | "authority";
  text: string;
  message?: string;
  links?: { label: string; href: string }[];
};

export type OutcomeCheck = { source: string; result: "matched" | "mismatch" | "pending"; note: string };

export type Decision = {
  /** In Watch only, on a real workspace: what Warg recorded it would have decided, while the action ran anyway. */
  wouldHave?: string;
  id: Id; // "dec_4Q8M2"
  actionId: Id;
  status: DecisionStatus;
  decidedBy?: ActorRef;
  policyId: Id;
  policyVersion: number;
  reason?: string;
  changes?: string;
  decidedAt?: ISODate;
  customerId?: Id;
  outcome?: { status: "good" | "bad" | "pending"; note: string; checkedAt: ISODate; checks?: OutcomeCheck[] };
  timeline: TimelineEvent[];
  hash: string;
};

/* ------------------------------------------------------------------ */
/* Policies                                                            */
/* ------------------------------------------------------------------ */

export type ConditionOperator = "gt" | "gte" | "lt" | "lte" | "eq" | "neq" | "contains" | "not_contains";

export type PolicyNode =
  | { id: Id; kind: "trigger"; text: string }
  | { id: Id; kind: "condition"; field: string; operator: ConditionOperator; value: string }
  | {
      id: Id;
      kind: "outcome";
      outcome: "approve" | "safer" | "route" | "block" | "flag" | "block_message";
      target?: string;
    };

export type PolicyType = "action" | "customer_check";

export type Policy = {
  id: Id;
  name: string;
  type: PolicyType;
  actionTypeIds: ActionTypeId[];
  sentence: string;
  appliesTo: Id[]; // agent ids
  nodes: PolicyNode[];
  draftNodes?: PolicyNode[];
  publishedVersion: number;
  hasDraft: boolean;
  waitingAffected: number;
  versions: { version: number; publishedBy: Id; publishedAt: ISODate; summary: string; sentence: string }[];
  stats: { decidedAutomatically: number; sentToPeople: number; blocked: number };
  /** Who gets an item when nobody decides before it times out. */
  escalateTo?: Id;
};

export type LimitSuggestion = {
  id: Id;
  agentId: Id;
  actionTypeId: ActionTypeId;
  from: Limit;
  to: Limit;
  policyId: Id;
  evidence: { approved: number; total: number; badOutcomes: number; days: number };
};

/* ------------------------------------------------------------------ */
/* Customers and audits (ADDENDUM-01 F)                                */
/* ------------------------------------------------------------------ */

export type Customer = {
  id: Id; // "cus_7HX2Q"
  name: string;
  email: string;
  since: ISODate;
  moneyToCustomer: { lifetime: number; last30: number; refunds: number; credits: number; goodwill: number; currency: string };
  openCommitments: number;
  flags: number;
  repeatContacts30: number;
  agentIds: Id[];
  lastAction?: { summary: string; at: ISODate };
};

export type Commitment = {
  id: Id;
  customerId: Id;
  agentId: Id;
  text: string; // "Ship replacement"
  madeAt: ISODate;
  dueAt: ISODate;
  status: "open" | "kept" | "overdue" | "broken";
  kind?: "replacement" | "refund_timing" | "callback" | "credit" | "delivery_window" | "account_fix";
  resolvedAt?: ISODate;
  linkedDecisionId?: Id;
};

export type ReconciliationSystem = "Stripe" | "Shopify" | "NetSuite" | "Bank";

export type Reconciliation = {
  id: Id;
  decisionId: Id;
  customerId?: Id;
  system: ReconciliationSystem;
  systemRef: string;
  wargAmount: number;
  systemAmount?: number;
  wargRecipient?: string;
  systemRecipient?: string;
  currency: string;
  check: "matched" | "amount_differs" | "recipient_differs" | "no_valid_approval" | "executed_twice" | "not_paid";
  status: "matched" | "exception" | "pending" | "explained";
  explanation?: { note: string; by: Id; at: ISODate };
  assignedTo?: Id;
  /** What it was, where no decision on the record says: a payment with no approval behind it. */
  summary?: string;
  at: ISODate;
};

export type CustomerCheckRule =
  | "promise_kept"
  | "required_disclosure"
  | "forbidden_statement"
  | "escalation_honored"
  | "repeat_contact"
  | "consistent_treatment";

export type CustomerCheck = {
  id: Id;
  customerId: Id;
  agentId: Id;
  rule: CustomerCheckRule;
  summary: string;
  evidence: { kind: "message" | "action"; ref: string; text?: string; highlight?: string };
  result: "passed" | "flagged" | "pending" | "explained";
  explanation?: { note: string; by: Id; at: ISODate };
  at: ISODate;
};

export type DataAccess = {
  id: Id;
  agentId: Id;
  customerId: Id;
  data: string;
  access: "read" | "changed";
  linkedDecisionId?: Id;
  at: ISODate;
};

export type AuditPeriod = {
  period: string; // "2026-10"
  moneyMoved: number;
  moneyActions: number;
  customerActionsChecked: number;
  openItems: number;
  resolvedItems: number;
  signedOff?: { by: Id; at: ISODate; hash: string; preparedBy?: Id; preparedAt?: ISODate };
};

/* ------------------------------------------------------------------ */
/* Workspace and notifications                                         */
/* ------------------------------------------------------------------ */

export type Workspace = {
  id: Id;
  name: string;
  plan: string;
  website: string;
  currency: string;
  defaultTimeoutHours: number;
};

export type Notification = {
  id: Id;
  at: ISODate;
  actor: ActorRef;
  text: string;
  href: string;
  read: boolean;
};
