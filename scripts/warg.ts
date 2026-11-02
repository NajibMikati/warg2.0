/**
 * Warg's command line, for running the backend until the dashboard can.
 *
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
import { getDb, migrate } from "@/server/db/client";
import { seedDemo } from "@/server/seed";

async function main() {
  const [command, ...args] = process.argv.slice(2);
  const db = await getDb();
  switch (command) {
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
      throw new Error("Commands: migrate, seed, key, session, verify. See the top of scripts/warg.ts.");
  }
  await db.close();
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
