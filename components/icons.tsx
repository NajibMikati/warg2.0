import {
  HandCoins,
  Handshake,
  KeyRound,
  Mail,
  Package,
  Percent,
  Receipt,
  Ticket,
  type LucideIcon,
} from "lucide-react";
import { getActionType } from "@/lib/workspace";

const icons: Record<string, LucideIcon> = {
  receipt: Receipt,
  ticket: Ticket,
  "hand-coins": HandCoins,
  percent: Percent,
  package: Package,
  "key-round": KeyRound,
  mail: Mail,
  handshake: Handshake,
};

/** Icon for an action type, from the registry. Unknown types fall back to a receipt. */
export function ActionTypeIcon({ type, className }: { type: string; className?: string }) {
  const Icon = icons[getActionType(type)?.icon ?? "receipt"] ?? Receipt;
  return <Icon aria-hidden strokeWidth={1.5} className={className} />;
}
