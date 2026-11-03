import { z } from "zod";
import { sha256 } from "@/server/core/canonical";
import { newId } from "@/server/core/ids";
import { getDb } from "@/server/db/client";
import { parse, readJson } from "./checks";
import { ApiError, endpoint, fromOurPages, json } from "./http";

/** Plenty for a person, and it stops someone filling the table. */
export const LEADS_PER_HOUR = 10;

const lead = z.strictObject({
  name: z.string({ error: "Please add your name." }).trim().min(1, "Please add your name.").max(200),
  email: z.email({ error: "Please add a valid work email." }).max(320),
  company: z.string().trim().max(200).optional(),
  agents: z.string().trim().max(50).optional(),
  message: z.string().trim().max(5000).optional(),
  source: z.string().trim().max(50).optional(),
  // A field no person sees. Anything filling it in is a bot, and is told all went well.
  website: z.string().optional(),
});

/**
 * Keeps what someone sent us. It answers success only once the lead is saved, so the form can never say "thanks" and
 * lose it. Without a database, it says so, and the form tells the person it did not go through.
 */
export const submitLead = endpoint(async (req: Request) => {
  if (!fromOurPages(req)) throw new ApiError("forbidden", "This request did not come from Warg's own pages.");
  const body = parse(lead, await readJson(req));
  if (body.website) return json({ ok: true });
  const db = await getDb();
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const hits = await db.query<{ hits: number }>("SELECT warg_lead_rate_hit($1) AS hits", [sha256(ip)]);
  if (Number(hits.rows[0]!.hits) > LEADS_PER_HOUR) throw new ApiError("rate_limited", "Too many messages from here. Please try again in an hour.", undefined, { "Retry-After": "3600" });
  await db.query("SELECT warg_add_lead($1, $2, $3, $4, $5, $6, $7)", [newId("req").replace("req_", "led_"), body.name, body.email, body.company ?? "", body.agents ?? "", body.message ?? "", body.source ?? ""]);
  return json({ ok: true });
});
