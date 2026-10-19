import { AgentAvatar, Avatar, IconTile } from "@/components/ui";
import { getAgent, getPolicyHeader, getUser, getVendor } from "@/lib/data";
import type { ActorRef } from "@/lib/types";
import { Scale, Workflow } from "lucide-react";

/** The avatar for any actor: square for agents, circle for people, an icon tile for policies and the system. */
export function ActorAvatar({ actor, size = 28 }: { actor: ActorRef; size?: 16 | 20 | 24 | 28 | 32 | 40 }) {
  if (actor.kind === "agent") {
    const a = getAgent(actor.agentId);
    return <AgentAvatar id={actor.agentId} name={a?.name ?? "Agent"} size={size} />;
  }
  if (actor.kind === "user") {
    const u = getUser(actor.userId);
    return <Avatar name={u?.name ?? "Person"} size={size} />;
  }
  return <IconTile>{actor.kind === "policy" ? <Scale aria-hidden /> : <Workflow aria-hidden />}</IconTile>;
}

export function actorName(actor: ActorRef, withVendor = false) {
  if (actor.kind === "agent") {
    const a = getAgent(actor.agentId);
    if (!a) return "Agent";
    return withVendor ? `${a.name} (${getVendor(a.vendorId)?.name})` : a.name;
  }
  if (actor.kind === "user") return getUser(actor.userId)?.name ?? "Person";
  if (actor.kind === "policy") return `${getPolicyHeader(actor.policyId)?.name ?? "Policy"}, version ${actor.version}`;
  return actor.name;
}
