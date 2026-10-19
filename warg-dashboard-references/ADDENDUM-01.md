# ADDENDUM 01 TO BRIEF.md

It is part of the spec. Where it conflicts with BRIEF.md, this addendum wins. Same design system, same rules, same review process. Add every decision you make for it to DECISIONS.md.

## A. What changes in the product

Warg now stands on three pillars. Show them in the product, the copy, and the mock data.

1. **One place for every agent.** All agents from every vendor and every in-house team appear in one interface, under one set of policies and one record. A company never checks five vendor dashboards to know what its agents did.
2. **Complete oversight of money and customers.** Every action is visible: what was proposed, what was decided, who decided and why, what happened after, and which customer it affected.
3. **Automatic audits.** Warg checks every agent action on its own, continuously, and people only review the exceptions. Two kinds:
   - Money audits: every action that moved money is matched against the system that actually moved it (Stripe, Shopify, NetSuite, the bank).
   - Customer audits: every action and message that touched a customer is checked for promises kept, required disclosures, forbidden statements, escalations honored, repeat contacts, consistent treatment, and data access. Each period produces an audit report that finance and compliance sign off.

New pitch line, used on the sign-in floating card and anywhere the product describes itself: "Every action your agents take with your money and your customers, approved, checked, and on record."

## B. Scope and navigation changes

Add to the scope in BRIEF.md section 3:

- Customers: a list of every customer agents have acted on, and a full page per customer.
- Audits: money audits, customer audits, commitments, data access, and period reports with sign-off.

Sidebar main navigation becomes, in this order: Approvals, Decisions, Customers, Agents, Policies, Audits.

- Audits shows a count chip in the Rejected status colors when there are open exceptions.
- Customers has no chip.

New routes:

```
(app)/customers/page.tsx
(app)/customers/[id]/page.tsx
(app)/audits/page.tsx                 tabs via ?tab=
(app)/audits/reports/[period]/page.tsx
```

New component folders: `components/customers/` and `components/audits/`.

Build order changes: after Policies, build Customers, then Audits, then Settings, then Sign in and first-run setup. Run the full section 13 review after each.

## C. Customers

References: 03-decisions/178 (list table), 03-decisions/134 and 136 (person details and activity timeline, which this page expands into a full page), 04-agents/201 (detail header and metric strip), 03-decisions/159 and 168 (filters and display).

### C1. Customers list

- Header row: "Customers", divider, "4,812 customers".
- Toolbar row: search (name, email, customer ID), Filter (Has open commitments, Has audit flags, Agent, Vendor, Refunded more than an amount, Last agent action date), Display.
- Table built like Unify's People table in 178, two-line rows of 60px: Customer (circle avatar with initials, name, email under it), Last agent action (summary and time), Agents involved (stacked agent avatars, max 3 then "+2"), Money to customer (30 days, right aligned), Open commitments (count), Flags (count in the Rejected color, or empty), Customer since.
- Row click opens the customer page, not a drawer.

### C2. Customer page

This is Unify's person details drawer from 134 and 136 expanded into a full page. It must feel like one complete story of how your agents treated this person, across every vendor.

- Detail header: back chevron, 40px avatar, name in 18/500, email and customer ID (mono, with copy icon) under it, separated by vertical dividers. Right: outline "Export history" (PDF), and a menu with "Prepare data request".
- Metric strip on bg-sunken with metric cards: Money to customer (lifetime, with refunds and credits as sub-cards), Agent actions (count, with "by 3 agents from 2 vendors" under it), Open commitments, Audit flags, Repeat contacts (30 days).
- Banner when something needs attention, Waiting tint: "1 promise to this customer is overdue: replacement was due Fri, Oct 16." with an underlined "View commitment" link.
- Tabs: Timeline, Commitments, Money, Data access.

Timeline tab, exactly the pattern of 136, but full width and richer:

- Grouped by day under centered date separators.
- Every event is one sentence with linked objects underlined and the time in ink-tertiary. Events from every source are mixed into one stream: agent actions, Warg decisions, human approvals with their reasons, messages the agent sent (one-line summary with "Show message" to expand the full text inline), promises made, promises kept or broken, money movements confirmed by the payment system, data accessed, audit flags.
- Each event starts with the actor's avatar: agent rounded square or human circle. The vendor name appears after agent names.
- Filter pills above the stream: All, Actions, Messages, Money, Commitments, Flags, plus an Agent dropdown pill.
- Example sequence for the mock customer Dana Whitfield:
  - "Support agent (Decagon) told Dana Whitfield a replacement would ship by Fri, Oct 16. 2:14 PM"
  - "Warg recorded a commitment: Ship replacement, due Fri, Oct 16. 2:14 PM"
  - "Support agent proposed a refund of $2,000.00. 2:20 PM"
  - "Refunds over limit, version 4 sent it to Maya Chen. 2:20 PM"
  - "Maya Chen approved it: Long-term customer, damaged item confirmed in photos. 2:31 PM"
  - "Stripe confirmed the refund of $2,000.00. 2:31 PM"
  - "Phone agent (Sierra) read Dana Whitfield's order history. 9:02 AM"
  - "Commitment overdue: replacement has not shipped. Sat, Oct 17, 12:00 AM"
  - "Audit flag: customer contacted support again within 7 days about the same order. 10:15 AM"

Commitments tab: the commitments table from section D4, filtered to this customer. Money tab: the money audit table from D2, filtered to this customer. Data access tab: the data access table from D5, filtered to this customer.

Prepare data request: opens a side sheet that builds a full export of everything Warg recorded about this customer (actions, messages, decisions, money, data access), with a format select (PDF, JSON) and a "Prepare export" button. Toast: "Export ready. Dana Whitfield's history is in Downloads." This supports privacy access requests.

Also add customer context to existing screens:

- Approvals review card: add a section "This customer" between "Why this needs you" and "Evidence": money to customer in 90 days, open commitments, audit flags, and the last 3 timeline events in compact form, with an underlined "Open customer" link.
- Decisions table: add a Customer column after Action. The record drawer gets an underlined customer link in its identity block.

## D. Audits

References: 04-agents/201 (metric strip), 03-decisions/178 and 107 (tables and grouped rows), 03-decisions/134 and 136 (drawer and timeline), 03-decisions/233 (export toast), 05-policies/212 and 213 (confirm and toast), 08-later-phase/229 (period selector and summary above a table).

Audits runs on its own. Nobody builds an audit. Warg keeps every check current; people review exceptions and sign off periods.

### D1. Audits page layout

- Header row: "Audits", divider, the period ("October 2026"). Right: a period select pill (This month, Last month, This quarter, Custom range) and an outline "Export report".
- Metric strip with grouped metric cards: Money: Money moved by agents, Matched, Exceptions, Pending. Customers: Customer actions checked, Passed, Flagged. Commitments: Open, Kept on time, Overdue, Broken.
- Banner, Rejected tint, when anything blocks sign-off: "7 items need review before October 2026 can be signed off: 4 money exceptions, 2 customer flags, 1 overdue commitment." with an underlined "Review" link that jumps to the first open item.
- Tabs: Money, Customer service, Commitments, Data access, Reports.

### D2. Money tab

For every decision that moved money, Warg checks four things against the system of record: the amount matches, the recipient matches, the action had a valid approval (by policy or by a person with that authority), and it executed exactly once. Status: Matched, Exception, Pending, Explained.

- Table columns: Action (agent avatar and summary), Customer, Record (mono), Warg amount, System amount, System, Check ("Matched", "Amount differs", "Recipient differs", "No valid approval", "Executed twice"), Status chip, Time.
- Group by Check, using the grouped row style of 107.
- Row opens the record drawer with an extra "Reconciliation" tab: Warg's side and the system's side as two columns of field rows, the mismatched field highlighted in the Rejected tint. Actions: "Mark as explained" (requires a note), "Assign" (person picker).

### D3. Customer service tab

Warg checks every customer-facing action and message automatically. Checks, each configurable in Policies as a rule type called "Customer check":

- Promise kept: a commitment the agent made was fulfilled on time.
- Required disclosure: messages that must include specific terms (refund terms, call recording notice) included them.
- Forbidden statement: the agent did not make guarantees, give legal, medical, or financial advice, or say things the company prohibits.
- Escalation honored: when a customer asked for a person, they were handed to one within the policy time.
- Repeat contact: the customer did not come back about the same issue within 7 days.
- Consistent treatment: customers with the same issue got similar outcomes. Flag decisions that fall far outside the usual range, such as a refund 4 times larger than the median for the same issue.
- Table columns: Check, Customer, Agent, What happened (one sentence, for example "Promised a callback within 24 hours. No callback recorded."), Evidence (link to the message or action), Result chip (Passed, Flagged, Pending, Explained), Time.
- Row opens a side sheet showing the exact message or action with the relevant sentence highlighted in the Rejected tint, the rule that was checked, and actions "Mark as explained" (note required), "Assign", "Open customer".

### D4. Commitments tab

A ledger of every promise an agent made to a customer, extracted from the agent's messages and actions.

- Table columns: Commitment ("Ship replacement", "Call back", "Apply credit"), Customer, Made by (agent avatar), Made on, Due, Status chip (Open, Kept, Overdue, Broken), Linked action.
- Overdue rows show the due date in the Waiting text color. Broken rows show it in the Rejected text color.
- Toolbar pills: Open, Overdue, Kept, Broken.

### D5. Data access tab

Every time an agent read or changed customer data.

- Table columns: Agent (avatar, vendor), Customer, Data ("Order history", "Payment method, last 4", "Address"), Access (Read or Changed), Reason (the linked action, or "No linked action" in the Rejected color, which is itself a flag), Time.
- Filter by agent, customer, data type, and "No linked action".

### D6. Reports tab and period report

- Table of periods: Period, Money moved, Customer actions checked, Exceptions resolved, Signed off by (avatar and name, or "Not signed off"), menu with "Download PDF".
- Period report page: a read-only statement centered in the panel, max width 760px: Warg mark and workspace name, period, generated time, then sections: Summary, Money exceptions and resolutions, Customer flags and resolutions, Commitments kept and broken, Approvals by person (who approved how much money and how many customer actions), Policy versions in force, Data access summary, Sign-off.
- "Sign off" is a black button, disabled while anything is open, with the reason under it. It opens a confirm dialog: "Sign off October 2026? This locks the report. Any later change is recorded as an amendment." Toast: "Signed off. October 2026 is locked." After sign-off, show the signer's avatar, name, time, and the report hash in mono.

## E. Policies changes

Add a second policy type next to action policies: "Customer check". The editor works the same way, with the plain-English sentence on top, for example: "Every refund message must include our 30-day return terms." or "Never promise delivery dates the order system has not confirmed." The node canvas shows: trigger (a customer-facing message or action), conditions, and the result (Flag for review, Block the message, Send to a person).

## F. Data model additions (lib/types.ts)

```ts
type Customer = {
  id: string; // "cus_7HX2Q"
  name: string;
  email: string;
  since: string;
  moneyToCustomer: { lifetime: number; last30: number; currency: string };
  openCommitments: number;
  flags: number;
};

type TimelineEvent = {
  id: string;
  customerId: string;
  at: string;
  actor: { kind: "agent"; agentId: string } | { kind: "user"; userId: string } | { kind: "system"; name: string };
  type: "action" | "decision" | "message" | "money" | "commitment" | "data_access" | "flag";
  text: string;
  message?: string; // full text for message events
  links?: { label: string; href: string }[];
};

type Commitment = {
  id: string;
  customerId: string;
  agentId: string;
  text: string; // "Ship replacement"
  madeAt: string;
  dueAt: string;
  status: "open" | "kept" | "overdue" | "broken";
  linkedDecisionId?: string;
};

type Reconciliation = {
  id: string;
  decisionId: string;
  customerId?: string;
  system: "Stripe" | "Shopify" | "NetSuite" | "Bank";
  systemRef: string;
  wargAmount: number;
  systemAmount?: number;
  currency: string;
  check: "matched" | "amount_differs" | "recipient_differs" | "no_valid_approval" | "executed_twice";
  status: "matched" | "exception" | "pending" | "explained";
  explanation?: { note: string; by: string; at: string };
  assignedTo?: string;
};

type CustomerCheck = {
  id: string;
  customerId: string;
  agentId: string;
  rule: "promise_kept" | "required_disclosure" | "forbidden_statement" | "escalation_honored" | "repeat_contact" | "consistent_treatment";
  summary: string;
  evidence: { kind: "message" | "action"; ref: string; highlight?: string };
  result: "passed" | "flagged" | "pending" | "explained";
  at: string;
};

type DataAccess = {
  id: string;
  agentId: string;
  customerId: string;
  data: string;
  access: "read" | "changed";
  linkedDecisionId?: string;
  at: string;
};

type AuditPeriod = {
  period: string; // "2026-10"
  moneyMoved: number;
  customerActionsChecked: number;
  openItems: number;
  resolvedItems: number;
  signedOff?: { by: string; at: string; hash: string };
};
```

Add `customerId?: string` to Action and Decision.

## G. Mock data additions

- Add a Phone agent (Sierra) that handles support calls, so customer timelines mix two vendors.
- 40 detailed customers with full timelines. The list page shows 4,812 in its count; only the 40 need to exist.
- Dana Whitfield is the showcase customer: actions from the Support agent (Decagon) and the Phone agent (Sierra), the $2,000.00 refund approved by Maya Chen, one overdue commitment, one repeat-contact flag, and data access events.
- Current period: about 1,280 money actions with 4 money exceptions (an amount that differs by $12.40, a recipient that differs, a refund executed twice, a discount with no valid approval) and 9 pending; about 6,900 customer actions checked with 2 flagged (a missing return-terms disclosure, a promised callback that never happened); 38 open commitments with 1 overdue; 1 data access with no linked action.
- Three past periods, all signed off by Priya Raman.

## H. Review

The Customers and Audits screens follow the same fidelity review as everything else in BRIEF.md section 13. The customer page must read as one clear story at a glance. The Audits page must let a controller see in five seconds whether the period can be signed off.
