# Warg 2.0 documentation, archived

Every page of Warg 2.0's docs, exported from the `archive/warg-2.0` branch by the docs' own Markdown renderer, in the order the docs listed them. The product they describe is set aside; see `ARCHIVE.md` on that branch to run it.

## Guides

### Get started

- [Welcome](index.md)
- [Quickstart](quickstart.md)
- [How Warg works](how-warg-works.md)
- [Core concepts](concepts.md)

### Agents

- [Connect an agent](agents/connect.md)
- [Agents and limits](agents-and-limits.md)
- [Limit suggestions](agents/limit-suggestions.md)
- [Model changes](agents/model-changes.md)
- [Shadow mode](shadow-mode.md)
- [Pause and incident mode](agents/pause.md)

### Approvals

- [Approvals](approvals.md)
- [Approval authority](approval-authority.md)
- [Ask the agent](approvals/ask.md)
- [Similar decisions](approvals/similar.md)
- [Delegation](approvals/delegation.md)
- [Notifications and Slack](notifications-and-slack.md)

### Policies

- [Policies](policies.md)
- [Steps and outcomes](policies/steps.md)
- [Customer checks](policies/customer-checks.md)
- [Test and impact](policies/impact.md)
- [Versions](policies/versions.md)
- [Templates](policies/templates.md)

### Money

- [Money checks](money-checks.md)
- [Exceptions](money/exceptions.md)
- [Evidence packs](money/evidence-packs.md)
- [Systems of record](money/systems.md)

### Customers

- [Customers](customers.md)
- [Promises](customers/promises.md)
- [Personal data and privacy](customers/privacy.md)

### Audits

- [Reports and sign-off](reports.md)
- [Auditor links](audits/auditor-links.md)
- [Controls](audits/controls.md)
- [Activity log](audits/activity.md)

### Administration

- [Workspace](admin/workspace.md)
- [Team and roles](admin/team.md)
- [Security](admin/security.md)
- [Data retention](admin/data-retention.md)
- [Billing](admin/billing.md)

### Reference

- [Glossary](glossary.md)
- [FAQ](faq.md)

## Architecture

### Overview

- [Architecture](architecture.md)

### Core

- [The life of a check](architecture/check-lifecycle.md)
- [The decision engine](architecture/decision-engine.md)
- [Action states](architecture/action-lifecycle.md)
- [The record](architecture/record.md)
- [Idempotency and races](architecture/concurrency.md)

### Operating it

- [Failure modes](architecture/failure-modes.md)

### Security

- [Tenant isolation](architecture/tenancy.md)
- [Keys and sessions](architecture/authentication.md)

### Reference

- [Data model](architecture/data-model.md)
- [How it is tested](architecture/testing.md)
- [What is built](architecture/status.md)

## API reference

### Overview

- [API reference](api.md)
- [Authentication](api/authentication.md)
- [Errors](api/errors.md)
- [Idempotency](api/idempotency.md)
- [Pagination](api/pagination.md)
- [Rate limits](api/rate-limits.md)
- [Approvals](api/approvals.md)
- [The record](api/record.md)

### Resources

- [Checks](api/checks.md)
- [Actions](api/actions.md)
- [Decisions](api/decisions.md)
- [Agents](api/agents.md)
- [Policies](api/policies.md) (planned)
- [Customers](api/customers.md) (planned)
- [Reconciliations](api/reconciliations.md) (planned)
- [Reports](api/reports.md) (planned)

### Webhooks

- [Webhooks](api/webhooks.md) (planned)
- [Event types](api/webhooks/events.md) (planned)
- [Signatures](api/webhooks/signatures.md) (planned)

## SDKs

### Libraries

- [TypeScript SDK](sdks.md)
- [Python SDK](sdks/python.md) (planned)
- [Go SDK](sdks/go.md) (planned)

### Tools

- [CLI](sdks/cli.md) (planned)
- [MCP server](sdks/mcp.md) (planned)

## Integrations

### Overview

- [Integrations](integrations.md)

### Payments

- [Stripe](integrations/stripe.md)
- [Adyen](integrations/adyen.md)
- [PayPal](integrations/paypal.md)
- [Square](integrations/square.md)
- [Klarna](integrations/klarna.md)
- [Afterpay](integrations/afterpay.md)
- [Plaid](integrations/plaid.md)
- [Brex](integrations/brex.md)
- [Ramp](integrations/ramp.md)

### Commerce and finance

- [NetSuite](integrations/netsuite.md)
- [Shopify](integrations/shopify.md)
- [QuickBooks](integrations/quickbooks.md)
- [Xero](integrations/xero.md)

### Agent platforms

- [Decagon](integrations/decagon.md)
- [Sierra](integrations/sierra.md)
- [Intercom Fin](integrations/intercom-fin.md)
- [Zendesk](integrations/zendesk.md)
- [Salesforce](integrations/salesforce.md)
- [Ada](integrations/ada.md)
- [Kustomer](integrations/kustomer.md)
- [Gorgias](integrations/gorgias.md)
- [Freshdesk](integrations/freshdesk.md)

### Agents you build

- [Your own agents (SDK)](integrations/sdk.md)

### Notifications

- [Slack](integrations/slack.md)
- [Microsoft Teams](integrations/microsoft-teams.md)
- [PagerDuty](integrations/pagerduty.md)

### CRM and messaging

- [HubSpot](integrations/hubspot.md)
- [Klaviyo](integrations/klaviyo.md)
- [Braze](integrations/braze.md)
- [Mailchimp](integrations/mailchimp.md)
- [Twilio](integrations/twilio.md)
- [Aircall](integrations/aircall.md)

### People and IT

- [Okta](integrations/okta.md)
- [Rippling](integrations/rippling.md)
- [Gusto](integrations/gusto.md)
- [Jira](integrations/jira.md)

### Data

- [Snowflake](integrations/snowflake.md)
- [Segment](integrations/segment.md)
- [Datadog](integrations/datadog.md)
