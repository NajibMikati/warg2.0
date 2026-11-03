/**
 * Warg's command line, for running the backend until the dashboard can.
 *
 *   npm run warg -- setup [--rotate]     With the owner's DATABASE_URL: migrate, create the API's login, print its URL.
 *   npm run warg -- check                With the API's DATABASE_URL: prove that login is as limited as it should be.
 *   npm run warg -- migrate              Apply database migrations.
 *   npm run warg -- seed                 Create the demo company, and print test and live keys.
 *   npm run warg -- key <workspace> <test|live> <name>
 *   npm run warg -- verify <workspace> <test|live>
 *   npm run warg -- leads                What people sent through the contact form.
 *   npm run warg -- session <workspace> <person> <test|live>   Sign a person in, until WorkOS is connected.
 *
 * Uses DATABASE_URL if set, otherwise the local database in .data/. Stop `npm run dev` first when using the local one:
 * the embedded Postgres takes one process at a time.
 */
import { createApiKey, createSession } from "@/server/admin";
import { asCaller, type Mode } from "@/server/api/auth";
import { verifyRecord } from "@/server/api/ledger";
import { getDb, migrate, openNeon, type Db } from "@/server/db/client";
import { API_LOGIN, apiLoginExists, apiLoginUrl, checkApiLogin, provisionApiLogin } from "@/server/provision";
import { seedDemo } from "@/server/seed";

async function runChecks(db: Db) {
  const findings = await checkApiLogin(db);
  for (const f of findings) console.log(`${f.ok ? "ok  " : "FAIL"} ${f.name}${f.detail ? ` (${f.detail})` : ""}`);
  if (findings.some((f) => !f.ok)) throw new Error("A check failed. Do not put this database in front of customers yet.");
}

async function main() {
  const [command, ...args] = process.argv.slice(2);
  const db = await getDb();
  switch (command) {
    case "setup": {
      const ownerUrl = process.env.DATABASE_URL;
      if (!ownerUrl) throw new Error("Set DATABASE_URL to the owner's connection string, from the Neon dashboard.");
      const applied = await migrate(db);
      console.log(applied.length ? `Applied ${applied.join(", ")}` : "Migrations already up to date.");
      if ((await apiLoginExists(db)) && !args.includes("--rotate")) {
        console.log(`${API_LOGIN} already exists. Pass --rotate for a new password, then update DATABASE_URL in Vercel.`);
        break;
      }
      const url = apiLoginUrl(ownerUrl, await provisionApiLogin(db));
      const api = await openNeon(url);
      await runChecks(api);
      await api.close();
      console.log(`\nIn Vercel, set DATABASE_URL to this, for Production. It is shown once:\n\n${url}\n`);
      break;
    }
    case "check": {
      await runChecks(db);
      break;
    }
    case "migrate": {
      const applied = await migrate(db);
      console.log(applied.length ? `Applied ${applied.join(", ")}` : "Already up to date.");
      break;
    }
    case "seed": {
      if (process.env.DATABASE_URL && !args.includes("--force")) throw new Error("This is the demo company and DATABASE_URL is set. Pass --force if you mean it.");
      const id = await seedDemo(db);
      const test = await createApiKey(db, id, "test", "Local test key");
      const live = await createApiKey(db, id, "live", "Local live key");
      console.log(`Workspace ${id}\n\nTest key: ${test.key}\nLive key: ${live.key}\n\nThese are shown once.`);
      break;
    }
    case "key": {
      const [workspace, mode, ...name] = args;
      if (!workspace || (mode !== "test" && mode !== "live")) throw new Error("Usage: key <workspace> <test|live> <name>");
      console.log((await createApiKey(db, workspace, mode, name.join(" ") || "Unnamed key")).key);
      break;
    }
    case "leads": {
      console.table((await db.query("SELECT created_at, name, email, company, agents, source, message FROM leads ORDER BY created_at DESC LIMIT 100")).rows);
      break;
    }
    case "session": {
      const [workspace, person, mode] = args;
      if (!workspace || !person || (mode !== "test" && mode !== "live")) throw new Error("Usage: session <workspace> <person> <test|live>");
      console.log((await createSession(db, workspace, person, mode)).token);
      break;
    }
    case "verify": {
      const [workspace, mode] = args;
      if (!workspace || (mode !== "test" && mode !== "live")) throw new Error("Usage: verify <workspace> <test|live>");
      console.log(await asCaller(db, { workspaceId: workspace, mode: mode as Mode }, (tx) => verifyRecord(tx, { workspaceId: workspace, mode: mode as Mode })));
      break;
    }
    default:
      throw new Error("Commands: setup, check, migrate, seed, key, leads, session, verify. See the top of scripts/warg.ts.");
  }
  await db.close();
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
