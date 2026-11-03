# 06. Copy

Every visible string on the landing page, in one place. Put these in `content/landing.ts` and import them; do not scatter strings through components.

## Rules

- Plain, declarative sentences. Short. No hype.
- No em dashes or en dashes anywhere (use a period, comma or "to"). The build check in `tools/check-copy.sh` fails on them.
- Never use: leverage, seamless, robust, unlock, ecosystem, synergy, transformative, innovative, cutting-edge, comprehensive, dynamic, bespoke, revolutionize, supercharge, empower, game-changer, next-gen, AI-powered.
- Sentence case for everything except product and company names.
- Feature titles end with a period, like Cursor's pause headline. Descriptions are one sentence.
- Numbers in mockups come from the mock data module, never retyped.
- Integrations are never called customers. No invented quotes, names, logos or metrics in marketing copy.

## Meta

- Title: Warg · The control layer for your AI agents
- Description: Warg approves, checks and records every action your AI agents take, across Decagon, Sierra, Intercom Fin and your own agents. Run a free audit on your own data.

## Header

- Nav: Product, Customers, Pricing, Resources
- Product menu: Approvals, Agents, Customers, Audits, Policies, Slack app, Developer API
- Resources menu: Docs, Changelog, Blog, Security, Help ↗, Status ↗, Careers, Contact
- Right: Sign in · Book a demo · Run free audit
- Signed in: Sign in becomes hidden; Run free audit becomes "Open Warg"
- Mobile bottom buttons: Run free audit · Book a demo

## Hero

- H1: Warg is the control layer for every AI agent your company runs.
- Buttons: Run a free audit · Book a demo →
- Mockup label (aria): Warg reviewing three AI agent actions: a $240 refund approved by a reviewer, a $60 store credit approved automatically, and a duplicate $1,200 refund blocked.

Alternatives for the H1 if we want to test later (keep the same two-line length):
1. Every action your AI agents take, approved, checked and on record.
2. Warg decides what your AI agents are allowed to do, and keeps the record.

## Integrations row

- Works with the agents and systems you already run

## Features

1. **Approvals that learn.** Warg sends each risky action to the right person with the whole case, then learns which ones are safe to let through. · Learn about approvals →
2. **Every agent, one place.** Decagon, Sierra, Intercom Fin and the agents you build yourself report to one place and follow one set of rules. · Learn about agents →
3. **Money that matches.** Every refund and credit your agents issue is matched against Stripe, Shopify and your bank, so a mistake shows up the same day, not at month end. · Learn about money audits →
4. **Every customer, every promise.** One history for each customer across every agent and channel, with every promise tracked until it is kept. · Learn about customers →
5. **In Slack and in your code.** Approve from Slack in one click. Add one call before any action your own agents take. · Learn about the Slack app and API → · `npm install @trywarg/sdk`
6. **Audits that write themselves.** Every month Warg assembles a signed report of every action, check and decision, ready for finance and your auditors. · Learn about audits →

## Pause headline

- The record for everything your agents do.

## Built for how you buy

- Section title: Built for how you buy
- Start read-only · Connect Stripe and your helpdesk. Get your first report in ten minutes. · Run a free audit →
- Works with every vendor · One record across Decagon, Sierra, Intercom Fin and your own agents. · See integrations →
- One call from your code · Check any action before your agent takes it. · Read the docs →

## Team

- Warg is built by engineers and economists in New York. · Join us →

## Final CTA

- Run your free audit.
- Button: Run free audit
- Below: or book a demo →

## Footer

- Product: Approvals, Agents, Customers, Audits, Policies, Slack app, Developer API, Pricing
- Resources: Docs, Changelog, Blog, Security, Status ↗
- Company: About, Careers, Contact
- Legal: Privacy, Terms, Data processing
- © 2026 Warg

## Mockup vocabulary

Running → done pairs used in traces:

| Running | Done |
|---|---|
| Checking refund policy | Checked refund policy |
| Matching order in Shopify | Matched order #FS-20418 |
| Checking Stripe for prior refunds | Checked Stripe / Found a refund of $1,200.00 on Oct 3 |
| Reading customer history | Read customer history |
| Checking store credit policy | Checked store credit policy |
| Matching October refunds | Matched 1,280 money actions |
| Checking Shopify for shipment | Checked Shopify |
| Connecting Stripe | Connected Stripe |
| Reading 90 days of refunds | Read 4,212 agent actions |
| Assembling | Ready to sign / Signed |

Decision outcomes, always worded the same way:
- Approved automatically
- Needs your approval
- Approved by {name}
- Changed to a safer version
- Sent to {name}
- Blocked: {reason}
