# DRAFT: /security

**Draft for your approval. Needs legal review. Not published. Do not publish before the service runs in production: this
describes the code, and much of it has not yet run on the production database.**

---

# Security at Warg

Warg decides whether AI agents may take actions, so what it records has to hold up. This page says what we do, and what we
do not do yet.

## Your data is kept apart from other customers'

Every request runs in a restricted database role, which can see only the rows of its own workspace, using Postgres row level
security. Test and live data are separated the same way. A query that forgets a filter still returns only your rows.

Our automated tests use the same database roles as production, and check this on every table that holds workspace data.

## The record shows if it has been changed

Decisions, policy versions and the record can be added to, and not changed or removed. The database refuses, for the role the
API uses and, through triggers, for the tables' owner.

Each event's SHA-256 hash covers its content and the hash before it, so changing or removing an event breaks every hash after
it. You can [check this yourself](/docs/api/record) without trusting our code. Someone with full control of the database could
disable those triggers and rewrite a chain, and only an earlier copy of a hash would reveal it. Keep the hashes you are given.

## Keys

API keys are shown once. We keep only a SHA-256 hash and the last four characters, so a copy of our database holds no usable
keys. You can limit each key to what it needs, rotate it, and revoke it, which takes effect on the next request. Each rotation
and revocation goes on your record.

An API key can never approve an action, so an agent cannot approve what it proposed.

Sign-in sessions last 12 hours at most, can be ended by signing out, and are stored only as hashes. [Sign-in with WorkOS: add
once connected.]

## If Warg cannot be reached

Our SDK fails closed by default: if it cannot get an answer from Warg, it returns no approval. You can choose otherwise per
agent. [Link the Failure modes page.]

## In the browser

We send HSTS, so browsers use HTTPS, and a Content-Security-Policy that allows pages to load only our own files and to connect
only to us. We use no third-party scripts or analytics. Pages cannot be framed by other sites.

## Connecting to the database

The login the API uses cannot read keys, sessions or contact requests, cannot create roles, and can add to the record but not change it. A
separate owner login runs migrations, from one automated workflow [true once the Database workflow is what you use: confirm].

## What we do not have yet

- No SOC 2 or ISO 27001 report. No external penetration test.
- [Encryption at rest: comes from the database provider. Confirm from Neon's documents before saying anything.]
- [An independent copy of the record: being built. Mention only when it runs.]
- [Backups and how long they are kept: confirm from your Neon settings.]

## Reporting a problem

[A security contact address. None exists in the code. Consider also publishing /.well-known/security.txt.]

---

**Left out on purpose:** uptime, response times, staff training, access reviews and incident response promises. Nothing in the
code supports them. Say only what you actually do. The site's Security docs page says some things that are not true yet: see
`../pre-launch-audit.md`.
