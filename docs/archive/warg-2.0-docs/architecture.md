# Architecture

How a check moves through Warg, which guarantees hold where, and why they are enforced in the database rather than in application code.

Warg sits in the path of an action: an agent asks before it acts, and acts only on the answer. So the system has two jobs that pull against each other. It must answer fast, because an agent is waiting. And it must never be wrong in the dangerous direction, because the answer moves money.

The design follows from one question, asked of each guarantee: what happens if the code above it has a bug? Where the answer is "the guarantee breaks", the guarantee moves down a layer, into Postgres, where a bug above cannot reach it.

The path of a check. Everything from the outlined step to the commit happens in one transaction, or not at all.

- **Agent** Your code, or a vendor's, through the SDK or HTTP.

- **Edge of the API** Key shape, SHA-256 lookup, scope, rate limit, body size, strict schema. No tenant data touched yet.

- **Transaction, as `warg_app`** Row level security on, scoped to one workspace and mode.

- **Idempotency claim** Waits on a concurrent retry.

- **Load** Agent, policies at their latest version, approval chain.

- **`decide()`** Pure. No database, no clock.

- **Write** Action, decision and hash-chained events.

- **Commit, then answer** An answer the agent receives is always already on the record.

## The four layers

| Layer | Lives in | What it holds | Why there |
| --- | --- | --- | --- |
| Decision | `server/core/decide.ts` | Every rule about what the answer is. | Pure functions, so each rule is tested alone, and the answer is the same in a test, a replay and production. |
| Record | `server/core/record.ts`, `canonical.ts` | The format and the verifier. | No dependencies, so anyone can reimplement and check it. See [the record](https://trywarg.com/docs/architecture/record). |
| API | `server/api/*` | Authentication, validation, transactions, the order of writes. | Thin. It should be possible to read one handler top to bottom. |
| Database | `server/db/migrations/*` | Tenant isolation, append-only rules, who may change what. | A forgotten filter or a bad deploy cannot break these. See [tenancy](https://trywarg.com/docs/architecture/tenancy). |

## Design rules

### When Warg cannot be sure, it never approves

Every path through `decide()` that lacks positive evidence ends at a person, or at a block if no person can decide. There is no default-approve branch to reach by accident. [The decision engine](https://trywarg.com/docs/architecture/decision-engine) lists each case, and a test runs that list.

### An answer and its record are one write

The action, the decision, the events and the idempotency key commit in a single transaction. There is no queue, no outbox and no background writer between them, so there is no window in which an agent holds an answer the record does not. A crash at any point rolls everything back, and the agent's retry starts clean.

### Agents cannot approve themselves

Deciding needs the `people:decide` scope, which API keys cannot hold: it is granted only to a signed-in session, in code, and it is not in the list of scopes a key can be created with. An agent holding its own key has no path to approving what it proposed.

### The record shows change, and says what it cannot show

A hash chain detects edits, removals and reordering. It does not, alone, detect the newest events being cut off, or a full rewrite by someone with owner access to the database. [What the chain proves](https://trywarg.com/docs/architecture/record#what-it-proves-and-what-it-does-not) is stated exactly, along with what closes each gap.

## What the stack is, and why

| Choice | Reason |
| --- | --- |
| Postgres | Row level security, triggers, advisory locks and transactional DDL do real work here. One datastore means one transaction boundary, which is what makes the answer and the record atomic. |
| Plain SQL migrations | The schema is a security boundary, so it is reviewed as written, with no ORM between the reader and the policy. Each file runs once, in its own transaction, in name order. |
| An embedded Postgres in tests | Tests run the same migrations, triggers and policies as production on PGlite, which is real Postgres compiled to WebAssembly. A test of row level security that used a mock would prove nothing. |
| Time-sorted ids | Ten characters of milliseconds and twelve random ones, so lists page on the id alone, and two servers mint ids without coordinating. |
| No dependencies in the SDK | It sits in the path of a payment in someone else's process. It has less to audit, and nothing to break it from upstream. |

## Read on

- [The life of a check](https://trywarg.com/docs/architecture/check-lifecycle): Every step of `POST /v1/checks`, in order, with the failure at each.
- [The decision engine](https://trywarg.com/docs/architecture/decision-engine): The precise semantics of `decide()`, as a table that a test runs.
- [The record](https://trywarg.com/docs/architecture/record): The format, byte for byte, and what it can and cannot prove.
- [Failure modes](https://trywarg.com/docs/architecture/failure-modes): What happens when each part of this goes down.
