#!/usr/bin/env bash
# Run by hand, from the project folder where `vercel link` was done, to connect production or to change its passwords.
# Reads production's connection strings from Neon's API and passes them straight to GitHub's and Vercel's secret stores.
# It never connects to the database, prints a secret or writes one to a file. Then run the Database workflow's `setup` task,
# because until it runs Vercel holds a new password the database does not know. See "Deploying to Neon" in server/README.md.
set -euo pipefail

PROJECT=sparkling-wave-48712591
BRANCH=production
export PATH="$HOME/.local/bin:$PATH"
neon() { npx -y neon@latest "$@" </dev/null; }
vercel() { npx -y vercel@latest "$@"; }

for tool in gh npx openssl node; do command -v "$tool" >/dev/null || { echo "Needs $tool."; exit 1; }; done
gh auth status >/dev/null
vercel whoami </dev/null >/dev/null
[ -f .vercel/project.json ] || { echo "Run this from a folder linked to Vercel (vercel link)."; exit 1; }

owner_url=$(neon connection-string "$BRANCH" --project-id "$PROJECT" | tail -1)
pooled_url=$(neon connection-string "$BRANCH" --pooled --project-id "$PROJECT" | tail -1)
api_password=$(openssl rand -hex 32)
cron_secret=$(openssl rand -hex 24)
api_url=$(POOLED="$pooled_url" PASSWORD="$api_password" node -e 'const u = new URL(process.env.POOLED); u.username = "warg_api"; u.password = process.env.PASSWORD; process.stdout.write(u.toString())')

case "$owner_url" in *-pooler.*) echo "Expected the direct connection string for the owner."; exit 1 ;; esac
case "$api_url" in *-pooler.*) ;; *) echo "Expected the pooled connection string for the API."; exit 1 ;; esac

printf %s "$owner_url" | gh secret set WARG_OWNER_DATABASE_URL
printf %s "$api_password" | gh secret set WARG_API_PASSWORD
printf %s "$cron_secret" | gh secret set WARG_CRON_SECRET
printf %s "$api_url" | vercel env add DATABASE_URL production --sensitive --force >/dev/null
printf %s "$cron_secret" | vercel env add WARG_CRON_SECRET production --sensitive --force >/dev/null

echo "Done. GitHub and Vercel hold production's secrets. Next: run the Database workflow's setup task."
