# Security

Sign-in, access and how Warg protects your data.

## Single sign-on

Sign-in through WorkOS is next on the build list and needs an account. Google and SAML sign-in, with your identity provider, come with it. Until then the hosted service does not take sign-ins.

## Sessions

A session cookie is `HttpOnly`, `SameSite=Lax` and, in production, `Secure`. Warg stores only a hash of the token, so a copy of the database holds no usable session. Inactivity expiry and admins ending other people's sessions are planned.

## Encryption

Records are hash-chained, so a change after the fact shows, and you can [verify them yourself](https://trywarg.com/docs/api/record). Traffic uses HTTPS. Encryption at rest comes from the database provider, and is confirmed here once the hosted service is live.

## Sub-processors

The current list is available on request from [our team](/contact?source=security).

## In depth

- [Tenant isolation](https://trywarg.com/docs/architecture/tenancy): Row level security, the request role, and exactly what it may touch.
- [Keys and sessions](https://trywarg.com/docs/architecture/authentication): How credentials are made and stored, and why agents cannot approve.
- [What the record proves](https://trywarg.com/docs/architecture/record#what-it-proves-and-what-it-does-not): What tampering is detected, and what is not.

## What protects your data today

| Protection | What it does | What it does not do |
| --- | --- | --- |
| Workspace isolation | Every request runs in a database role limited to one workspace and mode, by row level security. A query that forgets a filter still returns only your rows. | It contains mistakes, not arbitrary SQL. Every query is parameterized, and no injection path is known. |
| API keys | Only a SHA-256 hash is stored, so a copy of the database holds no usable keys. The request's role cannot read the keys table at all. | A key you leak still works until you rotate it. Give each agent its own, with the least it needs. |
| Separation of powers | Only a signed-in person can decide. Nobody can change their own authority, and publishing needs authority over what the policy covers. | Roles say who may administer a workspace: an owner or admin may manage its API keys from the dashboard, a member may not. |
| The record | The database refuses to change or delete events, and each hash covers the one before. | The database owner could switch that off, which is why you should keep your own export. See [what the chain does not prove](https://trywarg.com/docs/api/record#what-the-chain-does-not-prove). |
| Browser | Pages may load only Warg's own files, and only Warg can frame them. HTTPS is enforced on every subdomain. | Inline scripts are allowed, because static pages need them, so React's escaping is what stops an injected script. |

## How production is reached

- Nobody connects to the production database from a laptop. The owner login is held only by a deployment workflow, which applies migrations.
- The API uses a separate login that cannot create tables or roles, cannot read keys or sessions, and has time limits on its queries.
- API keys are made on your own computer, and only their hash ever reaches production or a log.

## Not done yet

- An independent security review of authentication, isolation and these database functions.
- SOC 2. Warg is not certified, and this page will say so until it is.
- A signed data processing agreement and a published sub-processor list. [Ask us](/contact?source=security) for where these stand.
