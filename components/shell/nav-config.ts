import { Bell, Bot, CircleHelp, Inbox, Scale, ScrollText, Settings, ShieldCheck, Users } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: typeof Inbox;
  /** Which count chip to show, and in which tone. */
  count?: { key: "approvals" | "audits"; tone: "waiting" | "rejected" };
  shortcut?: string;
};

/** ADDENDUM-01 B: Approvals, Decisions, Customers, Agents, Policies, Audits. */
export const mainNav: NavItem[] = [
  { href: "/approvals", label: "Approvals", icon: Inbox, count: { key: "approvals", tone: "waiting" }, shortcut: "G A" },
  { href: "/decisions", label: "Decisions", icon: ScrollText, shortcut: "G D" },
  { href: "/customers", label: "Customers", icon: Users, shortcut: "G C" },
  { href: "/agents", label: "Agents", icon: Bot, shortcut: "G G" },
  { href: "/policies", label: "Policies", icon: Scale, shortcut: "G P" },
  { href: "/audits", label: "Audits", icon: ShieldCheck, count: { key: "audits", tone: "rejected" }, shortcut: "G U" },
];

export const footerIcons = { notifications: Bell, help: CircleHelp, settings: Settings };
