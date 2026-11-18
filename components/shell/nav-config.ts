import { Bell, Bot, CircleHelp, FileText, History, Inbox, ListChecks, Scale, ScrollText, Settings, ShieldCheck, Users } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: typeof Inbox;
  /** Which count chip to show, and in which tone. */
  count?: { key: "approvals" | "audits"; tone: "waiting" | "rejected" };
  shortcut?: string;
};

/** Where the app opens, signed in or in the demo. */
export const APP_HOME = "/tasks";

/**
 * Warg 3.0: whether AI can take over a recurring task. Tasks holds each verdict; Cases, both tracks of every case; Past
 * cases, last month's closed cases; Report, the verdict a risk team signs. Agents stays: it is what is being tested.
 */
export const mainNav: NavItem[] = [
  { href: "/tasks", label: "Workflows", icon: ListChecks, shortcut: "G T" },
  { href: "/cases", label: "Cases", icon: ScrollText, shortcut: "G C" },
  { href: "/past-cases", label: "Past cases", icon: History, shortcut: "G P" },
  { href: "/reports", label: "Report", icon: FileText, shortcut: "G R" },
  { href: "/agents", label: "Agents", icon: Bot, shortcut: "G G" },
];

/**
 * Warg 2.0's control screens, set aside: kept in the code and reachable by address, hidden from the navigation, and
 * brought back when a task goes live (the pivot plan, "Set aside for now"). Decisions is folded into Cases.
 */
export const setAsideNav: NavItem[] = [
  { href: "/approvals", label: "Approvals", icon: Inbox, count: { key: "approvals", tone: "waiting" } },
  { href: "/decisions", label: "Decisions", icon: ScrollText },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/policies", label: "Policies", icon: Scale },
  { href: "/audits", label: "Audits", icon: ShieldCheck, count: { key: "audits", tone: "rejected" } },
];

export const footerIcons = { notifications: Bell, help: CircleHelp, settings: Settings };
