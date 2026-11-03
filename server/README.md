# Warg's backend

The API behind `/v1`: decisions, the record, keys and isolation.

```
server/core/     Pure logic: how a decision is made and how the record is hashed. No database, no framework.
server/db/       The SQL schema, and the small database interface over Neon and the local Postgres.
server/api/      The HTTP handlers. app/v1/**/route.ts only points at these.
server/admin.ts  What the dashboard will do: workspaces, keys, people, agents, policies.
packages/sdk/    The TypeScript SDK. No dependencies.
tests/           Unit, API, attack and docs-contract tests, on a real Postgres in memory.
```

## On a laptop

```bash
npm run warg -- seed     # The demo company, and prints a test key and a live key. Run with the dev server stopped.
npm run dev -- --port 3100
```

To use the real Approvals screen, open `http://localhost:3100/auth/dev?person=usr_maya`. It signs you in as that seeded
person, with test data unless you add `&mode=live`, and a deployed server answers it with 404. Other seeded people:
`usr_priya`, `usr_jonah`, `usr_daniel`. Sign out from the account menu to get the public demo back.

```bash
curl -X POST http://localhost:3100/v1/checks \
  -H "Authorization: Bearer $WARG_API_KEY" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H "Content-Type: application/json" \
  -d '{"agent":"agt_support","action":"refund","amount":86000,"customer":"cus_7HX2Q"}'
```

The data lives in `.data/pglite`, which git ignores. Delete that folder to start again. The embedded Postgres takes one
process at a time, so stop the dev server before using `npm run warg` against it.

## Tests

```bash
npm test
```

To run them on every push to GitHub, move `server/ci-workflow.yml` to `.github/workflows/test.yml` and commit it. That
needs a GitHub login with the `workflow` permission.

## Deploying to Neon

1. Create a Neon project in a US region. Copy its connection string with pooling turned off, and run:
   ```bash
   DATABASE_URL="<owner url>" npm run warg -- setup
   ```
   This applies the migrations and creates `warg_api`, a login that can do nothing except become `warg_app`, so even
   injected SQL could not step outside row level security or read keys. It then connects as that login, proves it is that
   limited, and prints its connection string once. `--rotate` gives it a new password.
2. Keep the owner URL out of Vercel. It is only for migrations and admin work.
3. In Vercel, set `DATABASE_URL` to the printed string. Without it, `/v1` answers `503 service_unavailable`, by design.
   Node must be 22 or later (`engines` in package.json): the Neon driver needs its built-in WebSocket.
4. Point `api.trywarg.com` at the deployment, once trywarg.com is connected.
5. Schedule the timeout sweep, every minute, or nothing times out. Set `WARG_CRON_SECRET` in Vercel, and have Inngest or
   any scheduler call it. It is safe to run at any interval and from two places at once:
   ```bash
   curl -X POST https://api.trywarg.com/internal/sweep -H "Authorization: Bearer $WARG_CRON_SECRET"
   ```
6. Check it, from a machine holding the owner URL:
   ```bash
   DATABASE_URL="<owner url>" npm run warg -- key <workspace> test "First key"
   ```

## Known limits at this stage

- **Not yet run on Neon.** `tests/production-roles.test.ts` runs production's logins on the embedded Postgres, but it runs
  queries one at a time, so real concurrency (idempotency races, chain ordering under load) and the Neon driver have
  not been exercised. `npm run warg -- setup` is the first real test of the driver and locks; the races need a load test.
- **One writer at a time per chain.** Each workspace's writes take turns, which keeps the record simple and correct and
  caps one workspace's sustained rate. Measure on Neon before relying on the documented 100 checks per second.
- **Rate limit counting costs a database write per request.** Fine for now; move it to Redis if it shows up in latency.
- **Facts come from the agent.** Warg records what the agent asserts in `metadata`. Comparing it with the system of
  record comes with money checks.
- **Limits per day are not enforced yet.** Only limits per action are.
- **Sign-in is not connected.** `createSession` is the seam: WorkOS calls it once it has checked who someone is. Until
  then `/auth/dev` signs a seeded person in on a laptop, and `npm run warg -- session <workspace> <person> <mode>` prints
  a token for testing the API directly.
- **Only Approvals and Decisions read real data so far.** For a signed-in person, every other screen says it is not connected rather
  than show sample records. Decisions loads the newest 1,000 actions into the browser, so larger workspaces will need
  server-side filtering. `WIRED` in `components/live/live-provider.tsx` lists what is. Slack is not built.
