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

`.github/workflows/test.yml` runs them on every push to main and every pull request.

## Deploying to Neon

The rule: nobody connects to the production database from a laptop. The owner login lives in one GitHub secret, and only
the **Database** workflow uses it. It applies migrations whenever a change to `server/db/migrations/` reaches main, and by
hand from the Actions tab.

**The first setup:**

1. Create a Neon project in a US region. This one is `sparkling-wave-48712591`, in AWS US East 1.
2. Run `bash scripts/connect-production.sh` from a folder linked to Vercel. It reads production's connection strings from
   Neon's API and passes them to GitHub and Vercel, without connecting to the database, printing a secret or writing a file.
   The owner's direct URL goes only to GitHub as `WARG_OWNER_DATABASE_URL`, and never to Vercel. Vercel's `DATABASE_URL` is
   the pooled string as `warg_api`. `WARG_CRON_SECRET` goes to both. Preview deployments get no database, and answer 503.
3. In the Actions tab, run **Database** with the task `setup`, or `gh workflow run database.yml -f task=setup`. It applies the
   migrations and creates `warg_api`, a login that can do nothing except become `warg_app`, so a query that forgets its filter
   stays inside row level security, and nothing it runs can read keys. It then connects as that login, proves it is that
   limited, and fails the run if it is not.
4. Redeploy on Vercel, so the new values take effect. Node must be 22 or later (`engines` in package.json): the Neon driver
   needs its built-in WebSocket.
5. Point `api.trywarg.com` at the deployment, once trywarg.com is connected.
6. Schedule the timeout sweep, every minute, or nothing times out. Set `WARG_CRON_SECRET` in Vercel, and have Inngest or
   any scheduler call it. It is safe to run at any interval and from two places at once:
   ```bash
   curl -X POST https://api.trywarg.com/internal/sweep -H "Authorization: Bearer $WARG_CRON_SECRET"
   ```

**Changing the passwords:** run steps 2 to 4 again straight away. The API cannot connect in between, so its callers hold.

**Migrations and deploys race.** A push to main starts this workflow and Vercel's deploy at the same moment, and either
can finish first. So a migration must work with the code before it and after it: add first, and remove in a later change.

## The first workspace

No key reaches the database or a log. It is made on your own computer, touching no database, and only its hash goes through the
workflow. Keep the key from the first command in your password manager.

```bash
npm run warg -- mint-key live
```

```bash
gh workflow run database.yml -f task=first-workspace -f name="Acme" -f owner="Ada Owner" -f email=ada@acme.com -f key_hash=<hash> -f "key_hint=<hint>"
```

It saves all or nothing, and refuses to run on a database that already has a workspace. The run's log has the workspace's id,
and the owner's email, because a run's log shows its inputs. The owner can approve anything. Add the first agent, since a check
needs one to name:

```bash
gh workflow run database.yml -f task=agent -f workspace=<id> -f agent_id=agt_support -f name="Support agent" -f vendor=custom
```

For another key, mint it the same way, then run `register-key` with `-f scopes=agent`, which can check and read, or
`-f scopes=manager`, which can also change limits and rotate keys. The first key cannot rotate keys.

`setup` without `WARG_API_PASSWORD`, `key`, `seed`, `session` and `leads` are for a laptop's own database. `key` and `mint-key`
refuse to run in CI, where what they print would land in a log.

## Neon on a laptop

This project is linked with `neon.ts` and a gitignored `.neon`. The rule above still applies, and Neon's commands make it easy
to break, because they default to the production branch:

- `neon.ts` declares only Postgres. Auth stays with WorkOS, and Neon's Data API stays off, so the database has no way in but the API.
- `neon deploy` pulls production's owner login into `.env.local` unless you pass `--no-env-pull`.
- `neon env pull` needs `--branch dev`. It also replaces `DATABASE_URL` with the owner's login, so point it back at `warg_api`
  afterwards, or the app runs with rights it should not have. `DATABASE_URL_UNPOOLED` stays the owner's, for migrations.
- With `DATABASE_URL` in `.env.local`, `next dev` uses Neon and not the embedded Postgres. Without it, it uses `.data/`.

To migrate the `dev` branch, with its owner URL: `DATABASE_URL="$DATABASE_URL_UNPOOLED" npm run warg -- migrate`.

`.env.example` lists every variable you set by hand.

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
