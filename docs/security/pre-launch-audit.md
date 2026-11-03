# Pre-launch security audit

What was checked in the code on 2026-11-03, what it found, and what still needs a person. Every "tested" points at a test
that runs on `npm test`. The tests run on the embedded Postgres, so nothing here has been run on Neon yet.

## Tenant isolation

**Every path to the database from `server/`:**

| Where | Query | Inside `asCaller`? | Why that is right |
| --- | --- | --- | --- |
| `server/api/auth.ts` `authenticate` | `warg_session`, `warg_authenticate`, `warg_rate_hit` | No | They run before a workspace is known. Each takes a hash or an id and returns only its own row. |
| `server/api/approvals.ts` `sweepTimeouts` | `warg_due_timeouts` | No, then yes | Lists ids across workspaces. Each action is then settled inside `asCaller`, as its workspace. |
| `server/api/contact.ts` `submitLead` | `warg_add_lead` | No | A lead belongs to no workspace, and the login can add one but not read one. |
| `server/api/session-routes.ts` `signOut` | `warg_end_session` | No | Takes the token's hash and can end only that session. |
| `server/api/session-routes.ts` `devSignIn` | `createSession` | No, as the owner | A laptop only. A deployed server answers 404 before reaching it. |
| `server/admin.ts`, `server/seed.ts`, `server/provision.ts`, `scripts/warg.ts` | Direct | No, as the owner | Not reachable from a route, apart from the `devSignIn` line above. |
| `server/evidence-export.ts` `exportAll` | `warg_record_chains` | No, then yes | Lists chains. Each is then read inside `asCaller`. Nothing calls this yet. |
| Everything else in `server/api/` | | Yes | |

Nothing under `app/`, `components/` or `lib/` opens the database itself.

**Every table with a `workspace_id` column.** `tests/production-roles.test.ts` reads this list from the catalog, so a new
table fails the test until it is classified.

| Table | Protection | Tested as `warg_api` |
| --- | --- | --- |
| `actions`, `decisions`, `decision_undos`, `questions`, `record_events`, `idempotency_keys` | RLS on workspace and mode | A sees only A; test and live stay apart; none with no workspace set |
| `agents`, `authority`, `people`, `policies`, `policy_versions`, `workspace_settings` | RLS on workspace | A sees only A; none with no workspace set |
| `api_keys`, `sessions` | No RLS, because the role holds no privilege at all | `permission denied`, with or without a workspace |

Tables with no `workspace_id`: `workspaces`, `rate_buckets`, `leads`, `schema_migrations`. The role has no access (tested).
Attempts by A to delete or change B's rows change nothing, and inserting under B's name is refused (tested).

### Findings

1. **Corrected a claim that was too strong.** The docs, `server/README.md` and a code comment said even injected SQL could
   not leave row level security. It could: RLS reads `warg.workspace_id`, and the role is able to set that itself with
   `set_config`. RLS contains a forgotten filter, not arbitrary SQL. Every query in `server/` is parameterized, so no
   injection path is known. The claim is corrected. Closing the gap for real would need the setting to be signed, or a
   login per tenant, and neither is needed before launch unless you decide otherwise.
2. **Functions were open to every role.** `warg_authenticate` and the other doors had Postgres's default `PUBLIC` execute.
   Migration 007 limits them to `warg_app`. There is no other login today, so this was not exploitable.
3. **`decision_undos` had no TRUNCATE trigger**, unlike the other append-only tables. Migration 007 adds it.
4. **New key doors do not rely on the session setting.** `warg_list_keys`, `warg_rotate_key` and `warg_revoke_key` take the
   calling key's hash, and take workspace and mode from that key. So finding 1 does not extend to minting keys.

Smaller things, not changed here:

- `/api/contact` has a honeypot and no rate limit, so someone can fill `leads`.
- An `Origin: null` header makes `new URL(origin)` throw in `refuseCrossSite`, `signOut` and `submitLead`. It fails closed,
  but with a 500 (or an unhandled error in `signOut`) where a 403 belongs.
- `warg_session` has no `__Host-` prefix. It is `HttpOnly`, `SameSite=Lax` and `Secure` in production.

## Evidence chain

For `warg_api`, on `record_events`, `decisions`, `policy_versions` and `decision_undos`: UPDATE, DELETE and TRUNCATE are
refused with `permission denied`, on its own rows and with no workspace set (tested). For the non-superuser owner they are
refused by trigger (tested), and for `decisions` TRUNCATE is refused by a foreign key first.

The owner can still disable those triggers. That is the gap the scheduled export closes: see `evidence-export.md`.

## Content-Security-Policy

Checked in a browser on a production build and on `next dev`: the landing page with its six live iframes, the phone layout
with its videos, the docs, `.md` fetches and `/approvals`. No violations. As a control, a script, an image and a fetch to
another host were each blocked and reported. The PDF export was not clicked, because it downloads a file; its libraries
contain no `eval` and its fonts load.

**What it does not do.** `script-src` keeps `'unsafe-inline'`, because Next's page data and our pre-paint scripts are inline
and most pages are static. So a script injected into a page would still run, though it could not load code or send data to
another host with `fetch` or an image. It could still navigate the page away. A nonce would fix this, and Next's guide says
it needs every page rendered per request, with no CDN caching. That is a real cost for the landing page, so it is your call.

## What still needs you

| Thing | What it needs |
| --- | --- |
| Workflows | Moving two files into `.github/workflows/` needs a GitHub login with the `workflow` permission. This session's login lacks it, and GitHub refused the push. The commands are in `server/README.md`. `.github/dependabot.yml` needs no such permission and is in place. |
| Run the migrations | Two GitHub secrets and one run of the **Database** workflow: `server/README.md` |
| First workspace and key in production | A decision. `warg key` needs the owner's URL, and a workflow would print the key to a log. Recommended: mint the key on your laptop, where it never touches the database, and send only its hash through a `workflow_dispatch` input. The alternative is to wait for the dashboard. |
| Who can manage keys from the dashboard | A role model. Today only a key with `keys:write` can. Any signed-in person holds the same rights, so none of them can, until roles exist. |
| Script nonce | Accept the cost of per-request pages, or keep `'unsafe-inline'` |
| HSTS | It is on for a year on every subdomain of whichever domain serves it. Check no subdomain of trywarg.com needs plain HTTP before connecting the domain. Preload is left off: a separate decision, and slow to undo. |
| Vercel Toolbar on previews | It will be blocked by the CSP. Add its hosts for previews only if you use it. |
| `onUnreachable: "allow"` on a 429 | See `drafts/failure-mode-contract.md`. It answers `approve` when rate limited, not only in an outage. |
| Docs pages that say untrue things | `admin/security` says sessions expire after inactivity, admins can end any session, and SAML sign-in exists. `admin/data-retention` says personal fields can be cleared from decision records, which the append-only tables forbid. Both are in `content/docs-guides.ts`, which another session is editing, so they are left for you. |
| WorkOS | An account, API key, client id and redirect URIs. Also a design point: `createSession` inserts into `sessions`, which `warg_api` rightly cannot, so sign-in needs a narrow `SECURITY DEFINER` door. |
| Sentry | An account, a DSN, its DPA, and a decision on scrubbing personal data from events. The CSP's `connect-src` must then allow its ingest host, or events go through a tunnel route. |
| KMS token storage | A cloud account, and what the tokens are: nothing stores third-party tokens yet. Decide alongside the MCP proxy and Slack. |
| MCP proxy | A design: where it runs, how it authenticates, and its own failure mode, which the SDK's default does not cover. |
| S3 Object Lock | An AWS account and the decisions in `evidence-export.md`. |
| Legal drafts | Your details and a lawyer: `drafts/` |
| A review | You asked for a separate review of auth, isolation and token storage code. `server/api/keys.ts` and migration 007 are new and should be part of it. |
