# Warg 2.0 — archive

This branch, `archive/warg-2.0`, freezes Warg 2.0 (the control platform for AI agents: approvals, policies,
limits, customers, month-end audits) exactly as it stood on `main` before the pivot to Warg 3.0.

- Tag: `v2.0-final`, on commit `4f8e3b7` ("Bring onboarding back for real accounts, saved to the workspace").
  This is later than `d01f9ee` named in the pivot document: it adds WorkOS sign-in and onboarding, which had
  already merged to `main`. `d01f9ee` is an ancestor, so nothing from it is lost.
- Nothing on this branch should change except this file. New work happens on `main`.
- Unmerged 2.0 work stays on its own branches on GitHub and is not deleted: `claude/first-workspace`,
  `claude/neon-setup`, `claude/silly-albattani-fa6909`, `claude/sweep-schedule`, and the dependabot branches.

## The documentation

`docs/archive/warg-2.0-docs/` holds every page of 2.0's docs as Markdown (116 pages, `README.md` is the index),
exported by the docs' own renderer from this branch. Running 2.0 (below) also serves them at `/docs`.

## Run 2.0 on a laptop

```bash
git checkout archive/warg-2.0
npm ci
npm run dev
```

Without `DATABASE_URL`, the app uses the embedded Postgres in `.data/`. To fill it with the demo company, stop
the dev server and run `npm run warg -- seed`. Before shipping, `npm run build`, `npm run lint` and `npm test`
all pass. Full backend notes are in `server/README.md`.

## Redeploy 2.0

1. On Vercel, create a project (or a preview) from the `archive/warg-2.0` branch. Node 22 or later.
2. Point `DATABASE_URL` at the Neon branch `archive-warg-2` (made from production at cutover), as `warg_api`,
   pooled. Never the owner.
3. Set the variables below and deploy.

The schema is migrations `001` to `017` in `server/db/migrations/`. Warg 3.0 adds its tables from `018` on and
never edits `001` to `017`, so this code also runs against the 3.0 database.

## Environment variables (names only)

| Name | Needed for |
| --- | --- |
| `DATABASE_URL` | The database. Without it, a deployed server answers 503. |
| `DATABASE_URL_UNPOOLED` | Laptop only, migrating a Neon dev branch as the owner. Never on Vercel. |
| `WARG_CRON_SECRET` | `POST /internal/sweep`. |
| `WARG_SECRETS_KEY` | Sealing payment systems' signing secrets (Stripe money checks). |
| `WARG_API_PASSWORD` | GitHub Actions `Database` workflow, `setup` task only. |
| `WARG_OWNER_DATABASE_URL` | GitHub Actions `Database` workflow only. Never on Vercel. |
| `WORKOS_API_KEY`, `WORKOS_CLIENT_ID` | Real sign-in. Without them, `/sign-in` is the demo form. |
| `WORKOS_REDIRECT_URI` | Optional. |
| `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_DOCS_URL`, `WARG_CANONICAL_REDIRECT` | Optional. |

## Where 2.0 is kept

| What | Where |
| --- | --- |
| The code, exactly as it shipped | Tag `v2.0-final` on commit `4f8e3b7`, and this branch |
| A download of the source | GitHub release "Warg 2.0, final", on that tag |
| The documentation | `docs/archive/warg-2.0-docs/` on this branch |
| The live site | `https://warg2-archive.vercel.app`, pinned to deployment `dpl_4cGpfouWc1SnhNmci8EKujtwX9tY`, which stays 2.0 when production moves on. Behind Vercel login; use Share on that deployment to show it to someone outside the team. |
| The database | Neon branch `archive-warg-2` (`br-dry-star-bblje5wp`) in project `sparkling-wave-48712591`, copied from production on Nov 18, 2026 |

Not done: protecting this branch against deletion and force pushes. GitHub does not enforce branch rules on a private
repository on the free plan. The tag and the release keep 2.0 even if this branch were lost.

## Going back to 2.0

1. Deploy this branch, or promote the pinned deployment above, in Vercel.
2. Point `DATABASE_URL` at the Neon branch `archive-warg-2`, as `warg_api`, pooled.
3. Never edit migrations `001` to `017`; 3.0's own tables start at `018` and 2.0's code ignores them.
