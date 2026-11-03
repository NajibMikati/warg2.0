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

`server/ci-workflow.yml` runs them on every push to main and every pull request, once it is in `.github/workflows/`. See the
next section: moving it needs a GitHub login with the `workflow` permission.

## Deploying to Neon

The rule: nobody connects to the production database from a laptop. The owner login lives in one GitHub secret, and only
the **Database** workflow uses it. It applies migrations whenever a change to `server/db/migrations/` reaches main, and by
hand from the Actions tab.

**First, put the workflows in place.** GitHub refuses workflow files from a login without the `workflow` permission, so they
wait in `server/`. With a login that has it:

```bash
mkdir -p .github/workflows
git mv server/ci-workflow.yml .github/workflows/test.yml
git mv server/database-workflow.yml .github/workflows/database.yml
git commit -m "Run tests and migrations from GitHub Actions"
git push
```

**The first setup**, from a browser:

1. Create a Neon project in a US region. Copy its connection string with pooling turned off. In GitHub, under Settings,
   Secrets and variables, Actions, save it as `WARG_OWNER_DATABASE_URL`. Keep it out of Vercel: it is only for migrations.
2. Have your password manager generate a password for the API's login: at least 32 characters, using only letters, digits,
   `-` and `_`. Save it as a second secret, `WARG_API_PASSWORD`.
3. Merge to main, then in the Actions tab run **Database** with the task `setup`. It applies the migrations and creates
   `warg_api`, a login that can do nothing except become `warg_app`, so a query that forgets its filter stays inside row
   level security, and nothing it runs can read keys. It then connects as that login, proves it is that limited, and fails
   the run if it is not. It prints no secret, and neither the password nor the owner's URL appears in the log.
4. In Vercel, set `DATABASE_URL` for Production to Neon's **pooled** connection string with the login and password
   replaced by `warg_api` and that password. Without it, `/v1` answers `503 service_unavailable`, by design. Node must be
   22 or later (`engines` in package.json): the Neon driver needs its built-in WebSocket.
5. Point `api.trywarg.com` at the deployment, once trywarg.com is connected.
6. Schedule the timeout sweep, every minute, or nothing times out. Set `WARG_CRON_SECRET` in Vercel, and have Inngest or
   any scheduler call it. It is safe to run at any interval and from two places at once:
   ```bash
   curl -X POST https://api.trywarg.com/internal/sweep -H "Authorization: Bearer $WARG_CRON_SECRET"
   ```

**Changing the API's password:** change `WARG_API_PASSWORD`, run the `setup` task, and update Vercel straight away. The
API cannot connect in between, so its callers hold.

**Migrations and deploys race.** A push to main starts this workflow and Vercel's deploy at the same moment, and either
can finish first. So a migration must work with the code before it and after it: add first, and remove in a later change.

**Not solved yet: creating a workspace and its first key in production.** `npm run warg -- key` needs the owner's URL, so
it breaks the rule, and a workflow would print the key into a log. Until the dashboard can do this, it needs a decision.
`docs/security/pre-launch-audit.md` has the options. `setup` without `WARG_API_PASSWORD` and the other commands are for a
laptop's own database.

## Neon on a laptop

This project is linked with `neon.ts` and a gitignored `.neon`. The rule above still applies, and Neon's commands make it easy
to break, because they default to the production branch:

- `neon deploy` pulls production's owner login into `.env.local` unless you pass `--no-env-pull`.
- `neon env pull` needs `--branch dev`. It also replaces `DATABASE_URL` with the owner's login, so point it back at `warg_api`
  afterwards, or the app runs with rights it should not have. `DATABASE_URL_UNPOOLED` stays the owner's, for migrations.
- With `DATABASE_URL` in `.env.local`, `next dev` uses Neon and not the embedded Postgres. Without it, it uses `.data/`.

To migrate the `dev` branch, with its owner URL: `DATABASE_URL="$DATABASE_URL_UNPOOLED" npm run warg -- migrate`.

## Known limits at this stage

- **Run on a Neon dev branch, not yet in production or on Vercel.** Migrations, the restricted login's checks, 30 checks at
  once on one chain and a six-way idempotency race all passed there. That is a smoke test and not a load test.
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
