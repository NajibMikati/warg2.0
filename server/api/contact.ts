import { z } from "zod";
import { newId } from "@/server/core/ids";
import { getDb } from "@/server/db/client";
import { parse, readJson } from "./checks";
import { ApiError, endpoint, json } from "./http";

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
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || new URL(origin).host !== host) throw new ApiError("forbidden", "This request did not come from Warg's own pages.");
  const body = parse(lead, await readJson(req));
  if (body.website) return json({ ok: true });
  const db = await getDb();
  await db.query("INSERT INTO leads (id, name, email, company, agents, message, source) VALUES ($1, $2, $3, $4, $5, $6, $7)", [newId("req").replace("req_", "led_"), body.name, body.email, body.company ?? "", body.agents ?? "", body.message ?? "", body.source ?? ""]);
  return json({ ok: true });
});
