import { minutesAgo } from "../clock";
import type { Notification } from "../types";

export const notifications: Notification[] = [
  { id: "ntf_1", at: minutesAgo(2), actor: { kind: "agent", agentId: "agt_phone" }, text: "Phone agent asked you to approve a promise to Ana Ruiz.", href: "/approvals?item=act_1QV6A", read: false },
  { id: "ntf_2", at: minutesAgo(14), actor: { kind: "agent", agentId: "agt_support" }, text: "Phone agent asked you to approve a $250.00 goodwill payment to Dana Whitfield.", href: "/approvals?item=act_9F2K1", read: false },
  { id: "ntf_3", at: minutesAgo(40), actor: { kind: "system", name: "Warg" }, text: "Purchase order for Arden Textiles times out in 1 hr.", href: "/approvals?item=act_7PZ4D", read: false },
  { id: "ntf_4", at: minutesAgo(190), actor: { kind: "system", name: "Warg" }, text: "Warg suggests raising Support agent's refund limit to $1,000.00.", href: "/agents/agt_support", read: true },
  { id: "ntf_5", at: minutesAgo(1440), actor: { kind: "user", userId: "usr_leah" }, text: "Leah Novak flagged a missing return-terms disclosure for review.", href: "/audits?tab=customer", read: true },
];
