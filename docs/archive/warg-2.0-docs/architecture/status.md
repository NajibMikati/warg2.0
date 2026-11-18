# What is built

Exactly what runs today, what is designed and not yet built, and what still stands between this and production.

These docs describe a system in preview. Where a page describes something not yet built, it says so at the top and the sidebar marks it Soon. This page is the whole list in one place.

## Running code, tested

- Checks, with the full decision engine, Watch only, limits, policies and approval chains.
- The hash-chained record, its verification, and the API to read it.
- People deciding: authority, change, reject, undo, delegation, questions to the agent, timeouts with escalation.
- Row level security, append-only enforcement, keys, sessions, scopes and rate limits.
- The TypeScript SDK, including retries and hold-or-allow.
- The dashboard's Approvals and Decisions screens, on real data for a signed-in person.
- Money checks against Stripe: refunds arrive through signed webhooks, are kept once, matched to the approval they carry out, and their exceptions explained on the record.

## Not built yet

- **Vendor connectors.** Decagon, Sierra, Intercom and the others have integration pages, and no running connector. Custom agents through the SDK work.
- **Money checks against Shopify, NetSuite, Adyen and bank feeds.** Stripe refunds are checked. Store credit and discounts in Stripe are not yet.
- **Slack approvals, webhooks, the Python and Go SDKs, the CLI and the MCP server.**
- **Other dashboard screens on real data:** Audits runs on demo data. Replay works from the record or an uploaded file, and fetching history from a vendor is not built. A customer is known by the id your agent sends, with promises, messages and data access still to come. In Settings, Notifications, Integrations, Controls and Health are not connected, and roles and invitations wait for sign-in.
- **Publishing head hashes** somewhere outside Warg. See [the record](https://trywarg.com/docs/architecture/record#what-it-proves-and-what-it-does-not).

## Between this and production

- Provisioning the production database and the two logins, and running the suite's API scenarios against it.
- Single sign-on, which replaces the laptop-only sign-in.
- Scheduling the timeout sweep.
- Publishing `@trywarg/sdk` to npm, and hosting the API at `api.trywarg.com`.
- A load test, for the reasons on [the testing page](https://trywarg.com/docs/architecture/testing).
