import { agents } from "@/lib/mock/agents";
import { defaultAuthority } from "@/lib/mock/authority";
import { users } from "@/lib/mock/people";
import { policies } from "@/lib/mock/policies";
import { addAgent, addPerson, createWorkspace, publishPolicy } from "./admin";
import type { Db } from "./db/client";

/** The demo company from the product, as real rows, for trying the API on a laptop. Never for a real workspace. */
const GROUPS: Record<string, string[]> = { usr_maya: ["Support leads"], usr_daniel: ["Sales managers"], usr_tom: ["IT admins"], usr_jonah: ["Operations"], usr_priya: ["Controller"] };
const CHAIN = ["usr_maya", "usr_daniel", "usr_tom", "usr_jonah", "usr_priya"];
const toCents = (dollars: number | null) => (dollars === null ? null : Math.round(dollars * 100));

export async function seedDemo(db: Db, id = "wsp_fieldstone", name = "Fieldstone") {
  await createWorkspace(db, name, id);
  for (const u of users) {
    const grant = defaultAuthority[u.id];
    const at = CHAIN.indexOf(u.id);
    await addPerson(db, id, { id: u.id, name: u.name, email: u.email, title: u.title, team: u.team, groups: GROUPS[u.id], chainPosition: at < 0 ? undefined : at, role: u.role === "admin" ? "admin" : "member", authority: Object.fromEntries((grant?.types ?? []).map((t) => [t, toCents(grant!.max)])) });
  }
  for (const a of agents) {
    // Only limits per action, in money, are enforced so far. Limits per day arrive with the approvals stage.
    const limits = Object.fromEntries(a.limits.filter((l) => l.kind === "amount" && l.period === "action").map((l) => [l.actionTypeId, Math.round(l.value * 100)]));
    await addAgent(db, id, { id: a.id, name: a.name, vendor: a.vendorId, model: a.modelVersion, ownerId: a.ownerId, limits });
  }
  for (const p of policies.filter((x) => x.type === "action")) await publishPolicy(db, id, { id: p.id, name: p.name, actionTypes: p.actionTypeIds, agentIds: p.appliesTo, nodes: p.nodes, sentence: p.versions[0]?.sentence ?? p.name, publishedBy: p.versions[0]?.publishedBy ?? "usr_priya" });
  return id;
}
