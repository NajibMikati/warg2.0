/**
 * Guide pages written in full, keyed by slug. content/docs-nav.ts uses these in place of drafts.
 * DRAFT COPY: awaiting the owner's approval before trywarg.com goes live.
 */
import type { Block } from "@/components/landing/prose";

export type Guide = { description: string; blocks: Block[] };

export const guides: Record<string, Guide> = {
  concepts: {
    description: "Actions, decisions, limits, approval authority, policies and the record, and how they fit together.",
    blocks: [
      { p: "Six ideas carry everything in Warg. Each one maps to a screen in the app and an object in the API." },
      { h2: "Actions" },
      { p: "An action is one thing an agent proposes to do: a refund, a discount, a promise, an access grant. It has a type, an amount or other measure, the agent that proposed it, and usually a customer. Every action gets an id like `act_40H9C` and is kept forever." },
      { h2: "Decisions" },
      { p: "A decision is the answer to an action: approve, send to a person, approve a safer version, or block. It records who or what decided (a policy step, or a person), why, and the policy version in force." },
      { h2: "Limits" },
      { p: "A limit is the most an agent may do on its own for one type of action, in that type's measure. Under it, an approved action runs. Over it, a person decides." },
      { h2: "Approval authority" },
      { p: "Authority is the most a person may approve, per type of action. An action over its agent's limit goes to the first person whose authority covers it." },
      { h2: "Policies" },
      { p: "A policy is an ordered list of steps for one or more action types. The first step that matches decides. Policies are versioned; every decision records the version that made it." },
      { h2: "The record" },
      { p: "Everything above lands on one record, along with what the payment system really did, what the agent told the customer, and every read of personal data. The record is what reports, evidence packs and auditor links are built from." },
      { table: { head: ["Concept", "In the app", "In the API"], rows: [["Action", "Approvals, Decisions", "`/v1/actions`"], ["Decision", "Decisions", "`/v1/decisions`"], ["Limit", "Agent, Limits tab", "`/v1/agents/{id}/limits`"], ["Authority", "Settings, Approval authority", "Not yet exposed"], ["Policy", "Policies", "`/v1/policies`"], ["Record", "Audits, Reports", "`/v1/reports`"]] } },
    ],
  },
  "agents/connect": {
    description: "Connect an agent from any vendor, or one you built, and choose what Warg decides for it.",
    blocks: [
      { p: "Open **Agents** and choose **Connect agent**. The wizard has five steps; nothing changes for the agent until you finish, and new agents start in Watch only." },
      { still: "w-connect", label: "Connect agent: choose where the agent runs.", tone: "stone" },
      { h2: "1. Choose where it runs" },
      { p: "Pick the vendor: Decagon, Sierra, Intercom, Ada, Zendesk, Salesforce, Kustomer, Gorgias, Freshdesk, or **Custom API** for an agent you built." },
      { h2: "2. Authorize Warg" },
      { p: "Sign in to the vendor and approve Warg's access. Warg asks only to read the actions the agent proposes and to answer them. For a custom agent, Warg creates an API key instead." },
      { h2: "3. Choose actions" },
      { p: "Tick the action types Warg decides for this agent. Anything you leave unticked runs as it does today and is not recorded." },
      { h2: "4. Set limits" },
      { p: "Enter a limit per action type. Under it the agent acts alone; over it a person decides. Enter 0 to send every one to a person. Start low: Warg suggests raising limits from the record." },
      { h2: "5. Review and connect" },
      { p: "Check the summary and connect. The agent appears in **Agents** with Watch only on, so you can read the [shadow report](/docs/shadow-mode) before turning it on." },
    ],
  },
  "agents/limit-suggestions": {
    description: "How Warg suggests a higher limit from the record, and what a person sees before accepting it.",
    blocks: [
      { p: "When people keep approving the same kind of action unchanged just above an agent's limit, the limit is too low. Warg notices and suggests a higher one." },
      { still: "w-agent", label: "A limit suggestion on an agent page, with its evidence.", tone: "petrol" },
      { h2: "When a suggestion appears" },
      { p: "Over the last 60 days, people approved enough actions of one type in the range above the current limit, almost all unchanged, with few bad outcomes. The thresholds are set per workspace." },
      { h2: "The evidence" },
      { p: "The suggestion states how many actions were in that range, how many were approved unchanged and how many had a bad outcome. **Review evidence** opens those decisions." },
      { h2: "Accepting or dismissing" },
      { p: "**Raise limit** asks for confirmation, then changes the limit and records who accepted it. **Dismiss** hides the suggestion until the evidence changes. Warg never raises a limit on its own." },
    ],
  },
  "agents/model-changes": {
    description: "What happens when a vendor changes the model behind an agent.",
    blocks: [
      { p: "Every limit was earned by a particular model. When the vendor changes it, Warg treats the agent as new until the record says otherwise." },
      { h2: "How Warg detects a change" },
      { p: "Agents report their model with each action. A new model identifier marks a change, shown as a banner on the agent page and a marker on its autonomy chart." },
      { h2: "Tightened limits" },
      { p: "The same minute, Warg lowers the agent's limits for affected action types, so more of its actions go to people." },
      { h2: "Earning limits back" },
      { p: "Once enough decisions on the new model were approved unchanged with no bad outcome, limits return to where they were. The default is 50 clean decisions; it can be changed per workspace." },
    ],
  },
  "agents/pause": {
    description: "Stop one agent or every agent at once, and resume safely.",
    blocks: [
      { h2: "Pause one agent" },
      { p: "On the agent page, switch **Active** off. New actions from that agent wait in Approvals instead of running." },
      { h2: "Pause every agent" },
      { p: "In an incident, **Pause agents** stops every agent, or every action of one type, at once. A banner shows across the app until you resume." },
      { h2: "What happens to waiting actions" },
      { p: "They stay in Approvals and are held: no one can approve or change them until someone resumes." },
      { h2: "Resuming" },
      { p: "Switch the agent back on, or choose **Resume** on the banner and say why it is safe. Waiting actions keep their place, and can be decided again." },
    ],
  },
  "approvals/ask": {
    description: "Ask the agent a question from an approval, and decide with its answer on the case.",
    blocks: [
      { p: "Sometimes the case is missing one fact. **Ask** sends the agent a question from the approval, such as \"Can the supplier split this into two orders?\"" },
      { still: "hero", label: "An approval with the agent's answer added to the case.", tone: "petrol" },
      { h2: "How the answer is recorded" },
      { p: "The agent's answer appears in the case above the decision buttons and stays on the record with the decision, so anyone reviewing it later sees what you knew." },
    ],
  },
  "approvals/similar": {
    description: "See how the same kind of case was decided, and decide a group at once.",
    blocks: [
      { h2: "How similar cases are found" },
      { p: "Warg matches on action type, agent, amount range and customer tenure. Up to five recent decisions appear beside the case, with who decided and how." },
      { h2: "Approve similar" },
      { p: "When several waiting actions look alike, Warg offers to decide them together, such as \"3 more refunds under $900.00 from long-term customers\". Each still gets its own record." },
    ],
  },
  "approvals/delegation": {
    description: "Hand your approvals to someone else while you are away.",
    blocks: [
      { h2: "Delegating" },
      { p: "In **Settings**, **Delegation**, choose a person and the dates. Actions that would reach you reach them instead." },
      { h2: "What the delegate can approve" },
      { p: "Up to the lower of your authority and theirs. Anything above that climbs the chain as usual." },
      { h2: "Ending a delegation" },
      { p: "It ends on the date you set, or when you end it. Decisions made during it record both names." },
    ],
  },
  "policies/steps": {
    description: "Conditions, outcomes and order: how a policy decides.",
    blocks: [
      { h2: "Conditions" },
      { table: { head: ["Field", "Compares", "Example"], rows: [["Amount", "Money", "Amount is over $500.00"], ["Discount", "Percent", "Discount is over 20%"], ["Audience", "Number", "Audience is over 50,000"], ["Customer tenure", "Years", "Customer tenure is under 1 year"], ["System", "Text", "System contains payroll"], ["Message", "Text", "Message does not contain 30-day return terms"]] } },
      { p: "A step with several conditions matches only when all of them hold." },
      { h2: "Outcomes" },
      { list: ["**Approve**: runs within the agent's limits.", "**Send to a person**: to a role or a person.", "**Approve a safer version**: such as store credit instead of cash.", "**Block**: never runs; the agent is told why."] },
      { h2: "Order and tiers" },
      { p: "The first step that matches decides. Put blocks first, then narrower steps above broader ones. Drag steps to reorder them." },
      { h2: "Warnings" },
      { p: "Warg warns when a step can never run because an earlier one always catches it, and when two steps can both match with different outcomes." },
    ],
  },
  "policies/customer-checks": {
    description: "Policies about what agents say to customers.",
    blocks: [
      { p: "Customer checks run on the messages agents send, not on actions. They live in **Policies** under **Customer checks**." },
      { h2: "Required wording" },
      { p: "Require a phrase in a kind of message, such as return terms in every refund message." },
      { h2: "Forbidden statements" },
      { p: "Stop statements an agent must never make, such as promising a delivery date the order system has not confirmed." },
      { h2: "Flag or stop" },
      { p: "A check either flags the message for review after it is sent, or stops it before it is sent. Flags appear in Audits under Customer service." },
    ],
  },
  "policies/impact": {
    description: "See what a draft would have done before you publish it.",
    blocks: [
      { h2: "Impact on the last 30 days" },
      { p: "Every change to a draft re-runs the last 30 days of actions through it and shows how many would have been decided automatically, sent to people or blocked, against the published version." },
      { still: "w-policy", label: "A draft policy with its impact on the last 30 days.", tone: "clay" },
      { h2: "Testing a single action" },
      { p: "**Test the policy** runs one recent action, or one you describe, through the draft and shows which step decides and why." },
    ],
  },
  "policies/versions": {
    description: "Every version of a policy, and what changed.",
    blocks: [
      { h2: "Publishing" },
      { p: "Publishing turns the draft into a new version. New actions use it immediately." },
      { h2: "Re-checking waiting actions" },
      { p: "A new version applies to new actions right away. Re-checking the actions already waiting when you publish is planned, so today they keep the answer they were given." },
      { h2: "Comparing versions" },
      { p: "The **Versions** tab lists every version with who published it, when, and a summary. Open two to see the sentence change word by word." },
    ],
  },
  "policies/templates": {
    description: "Start from a policy Warg already runs.",
    blocks: [
      { p: "Templates are complete policies you can copy into your workspace and change. Each is a sentence and its steps." },
      { h2: "Using a template" },
      { p: "Choose **New policy**, then **Start from a template**, or open one in the [template library](/templates) and choose **Use this template**." },
      { h2: "Available templates" },
      { list: ["[Refund approval](/templates/refund-approval)", "[Discounts and purchase orders](/templates/discount-and-purchase-order-approval)", "[Sensitive system access](/templates/sensitive-system-access)", "[Promises and mass email](/templates/promises-and-mass-email)", "[Return terms in refund messages](/templates/return-terms-in-refund-messages)", "[Only confirmed delivery dates](/templates/only-confirmed-delivery-dates)"] },
    ],
  },
  "money/exceptions": {
    description: "Assign, explain and close a payment that did not match.",
    blocks: [
      { p: "An exception is a money action whose check failed. Open it from **Audits** to see what Warg approved beside what the system did." },
      { still: "w-audits", label: "Audits with the month's exceptions first.", tone: "ink" },
      { h2: "Assigning" },
      { p: "Choose a person under **Assign**. They are notified and the exception shows as theirs until closed." },
      { h2: "Explaining" },
      { p: "**Mark as explained** asks for a reason, such as a fee kept by the carrier. The reason is kept with the exception." },
      { h2: "On the report" },
      { p: "Open exceptions block the month's sign-off. Explained ones are listed with their reasons." },
    ],
  },
  "money/evidence-packs": {
    description: "One PDF per exception for finance and auditors.",
    blocks: [
      { h2: "What is in a pack" },
      { list: ["The decision: action, agent, status and reason.", "The approval chain, step by step.", "The policy version in force.", "The system record: reference, amounts and recipients.", "The resolution, and the record hash."] },
      { h2: "Downloading" },
      { p: "Open an exception and choose **Download evidence pack**." },
    ],
  },
  "money/systems": {
    description: "Connect Stripe, Shopify, NetSuite and your bank.",
    blocks: [
      { h2: "Connecting a system" },
      { p: "In **Settings**, **Integrations**, connect each system with read-only access." },
      { h2: "What Warg reads" },
      { p: "Payments, refunds and orders: amount, recipient, reference and time. Warg never moves money or changes records." },
      { h2: "Health" },
      { p: "Each connection shows when it last reported. A connection that stops reporting is flagged, because missing data looks like matching data." },
    ],
  },
  "customers/promises": {
    description: "Commitments agents make to customers, tracked until kept.",
    blocks: [
      { h2: "How promises are recorded" },
      { p: "When an agent promises something with a date, such as a replacement by Friday, Warg records a commitment linked to the message it was made in." },
      { h2: "Overdue promises" },
      { p: "A commitment past its date is flagged on the customer page and in Audits, so someone acts before the customer has to chase it." },
    ],
  },
  "customers/privacy": {
    description: "Every read of personal data on the record, and answering privacy requests.",
    blocks: [
      { h2: "Data access" },
      { p: "Every read and change of a customer's personal data is recorded with the agent or person, the data and the time." },
      { h2: "Unlinked reads" },
      { p: "A read with no action behind it is flagged for review in Audits." },
      { h2: "Privacy exports" },
      { p: "**Export history** on a customer page produces one file with everything Warg recorded about them." },
    ],
  },
  "audits/auditor-links": {
    description: "Read-only access to one month for an auditor.",
    blocks: [
      { h2: "Creating a link" },
      { p: "On a month's report, choose **Share with an auditor**, enter their email and an end date." },
      { h2: "The view log" },
      { p: "Every view is logged and shown to workspace admins on the report." },
      { h2: "Revoking" },
      { p: "Revoke a link at any time; it stops working immediately." },
    ],
  },
  "audits/controls": {
    description: "Map Warg's checks to your control framework.",
    blocks: [
      { h2: "Control mapping" },
      { p: "In **Settings**, **Controls**, give each Warg check the id of the control it evidences, such as FIN-04 for amount checks." },
      { h2: "Evidence by control" },
      { p: "Exceptions and evidence packs show the control they relate to, so audit samples line up with your framework." },
    ],
  },
  "audits/activity": {
    description: "Every change people make to Warg itself.",
    blocks: [
      { h2: "What is logged" },
      { p: "Policy publishes, limit changes, authority changes, connections, sign-offs and settings, with who, when, before and after, and from where." },
      { h2: "Exporting" },
      { p: "**Export** in **Settings**, **Activity** downloads the log as a CSV." },
    ],
  },
  "admin/workspace": {
    description: "Name, timezone, currency and approval timeouts.",
    blocks: [
      { h2: "General settings" },
      { p: "Workspace name, timezone and currency apply to every screen, report and export." },
      { h2: "Approval timeouts" },
      { p: "How long an action waits for a person before it moves on, from one hour to a day." },
    ],
  },
  "admin/team": {
    description: "Who can do what in Warg.",
    blocks: [
      { h2: "Inviting people" },
      { p: "In **Settings**, **Team**, invite by email." },
      { h2: "Roles" },
      { table: { head: ["Role", "Can"], rows: [["Admin", "Everything, including settings and connections."], ["Approver", "Decide actions within their authority."], ["Auditor", "Read and export the record, and decide nothing."]] } },
      { h2: "Removing access" },
      { p: "Their past decisions stay on the record, under their name." },
    ],
  },
  "admin/security": {
    description: "Sign-in, access and how Warg protects your data.",
    blocks: [
      { h2: "Single sign-on" },
      { p: "Sign-in through WorkOS is next on the build list and needs an account. Google and SAML sign-in, with your identity provider, come with it. Until then the hosted service does not take sign-ins." },
      { h2: "Sessions" },
      { p: "A session cookie is `HttpOnly`, `SameSite=Lax` and, in production, `Secure`. Warg stores only a hash of the token, so a copy of the database holds no usable session. Inactivity expiry and admins ending other people's sessions are planned." },
      { h2: "Encryption" },
      { p: "Records are hash-chained, so a change after the fact shows, and you can [verify them yourself](/docs/api/record). Traffic uses HTTPS. Encryption at rest comes from the database provider, and is confirmed here once the hosted service is live." },
      { h2: "Sub-processors" },
      { p: "The current list is available on request from [our team](/contact?source=security)." },
    ],
  },
  "admin/data-retention": {
    description: "How long Warg keeps each kind of record.",
    blocks: [
      { h2: "Retention periods" },
      { p: "Decisions and record events are kept for the life of the workspace, and the database refuses to change or delete them. Setting a shorter period for other kinds of data is planned." },
      { h2: "Deletion requests" },
      { p: "How Warg removes a customer's personal data without breaking the record is still being designed. [Talk to us](/contact?source=security) before sending personal data you may need to delete." },
    ],
  },
  "admin/billing": {
    description: "Plans, usage and invoices.",
    blocks: [
      { h2: "Plans" },
      { p: "Running Warg in shadow is free. Paid plans are priced per workspace; see [Pricing](/pricing)." },
      { h2: "Invoices" },
      { p: "Admins find invoices in **Settings**, **Billing**." },
    ],
  },
};
