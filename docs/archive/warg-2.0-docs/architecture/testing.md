# How it is tested

What the test suite exercises, why it runs against real Postgres, and how the documentation is held to the code.

Run `npm test`. It needs no services, and starts its own Postgres in-process.

## What runs

| File | Covers |
| --- | --- |
| `tests/decide.test.ts` | The decision engine, rule by rule, with no database. |
| `tests/record.test.ts` | Canonical form and the chain: each kind of tampering, and that each is caught. |
| `tests/api.test.ts` | The API over real Postgres: authentication, scopes, validation, isolation, idempotency, races, append-only rules. |
| `tests/approvals.test.ts` | People deciding: authority, undo, delegation, questions, timeouts. |
| `tests/sdk.test.ts` | The SDK against the real API: retries, holding when unreachable, waiting for a decision. |
| `tests/docs-contract.test.ts` | The API reference against the running API. |
| `tests/docs-engineering.test.ts` | These pages against the code. |

## Real Postgres, every time

Row level security, triggers, advisory locks and `ON CONFLICT` waits are the mechanism here, so a mock would test nothing that matters. Tests run on PGlite, which is Postgres compiled to WebAssembly, with the same migration files as production. Isolation is tested by attempting the violation: reading another workspace's row, changing a row in an append-only table as its owner.

## Documentation that cannot drift

- **The API reference is data.** Each built endpoint's parameters and example response are called against the real API, and the test fails if they stop matching.
- **The error table** is compared with the list of errors the server can return, and the stated rate limits with the constants the server enforces.
- **The decision table** on [the engine page](https://trywarg.com/docs/architecture/decision-engine) runs through `decide()`.
- **The worked hash** on [the record page](https://trywarg.com/docs/architecture/record) is recomputed, and the verifier printed there is executed against a real chain and against tampered copies.
- **The tables of grants and policies** on [tenant isolation](https://trywarg.com/docs/architecture/tenancy) are compared with `pg_policies` and the role's real privileges.

## What the tests do not cover

- **PGlite runs one connection at a time,** so true parallel contention is not exercised. Races are reasoned through on [this page](https://trywarg.com/docs/architecture/concurrency) and rely on documented Postgres behaviour, and need a load test on a real server before general availability.
- **The Neon connection path** has the same interface and is not yet run in the suite.
- **Load.** No throughput or latency figure is published here, because none has been measured on production infrastructure.
