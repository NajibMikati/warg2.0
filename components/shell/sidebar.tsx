"use client";

import { BookOpen, ChevronsUpDown, Compass, Keyboard, LifeBuoy, OctagonPause, PanelLeft, Plus, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ProgressRing, setupItems } from "@/components/approvals/setup-checklist";
import { forwardRef, useState } from "react";
import {
  AgentAvatar,
  Avatar,
  CountChip,
  IconButton,
  Kbd,
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuTrigger,
  Tooltip,
  toast,
} from "@/components/ui";
import { WargMark } from "@/components/brand/warg-mark";
import { cn } from "@/lib/cn";
import { getNavCounts, getUser, listWaitingActions } from "@/lib/data";
import { formatWeekday } from "@/lib/format";
import { useAgents, useAppState, useIdentity } from "@/lib/store";
import { useLive } from "@/components/live/live-provider";
import { openAuditItems } from "@/lib/audit-status";
import { AvatarMenu } from "./avatar-menu";
import { footerIcons, mainNav } from "./nav-config";

const SETUP_SHOWN = false;
import { NotificationsPopover } from "./notifications";
import { useInbox } from "./inbox-items";
import { PauseDialog } from "./incident";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

const itemBase =
  "focus-ring group/nav relative flex h-8 w-full items-center gap-2.5 rounded-control px-2 text-body outline-none [&_svg]:size-4 [&_svg]:shrink-0";
const itemIdle = "text-ink-secondary hover:bg-hover hover:text-ink";
// The screen you are on: a quiet fill, and its icon in Warg blue, the one touch of color in the sidebar.
const itemActive = "bg-selected text-ink [&>span:first-child_svg]:text-accent";

/** One sidebar row: a link or a button, 32px, 16px icon, 10px gap. Collapsed it becomes an icon with a tooltip. */
export const SidebarItem = forwardRef<
  HTMLAnchorElement & HTMLButtonElement,
  {
    href?: string;
    label: string;
    icon: React.ReactNode;
    active?: boolean;
    collapsed?: boolean;
    trailing?: React.ReactNode;
    collapsedBadge?: React.ReactNode;
    onClick?: () => void;
  } & React.HTMLAttributes<HTMLElement>
>(function SidebarItem({ href, label, icon, active, collapsed, trailing, collapsedBadge, onClick, className, ...rest }, ref) {
  const content = (
    <>
      <span className="relative flex">
        {icon}
        {collapsed && collapsedBadge && <span className="absolute -right-3 -top-2.5 scale-90">{collapsedBadge}</span>}
      </span>
      {!collapsed && <span className="min-w-0 flex-1 truncate text-left">{label}</span>}
      {!collapsed && trailing}
    </>
  );
  const cls = cn(itemBase, active ? itemActive : itemIdle, collapsed && "justify-center px-0", className);
  const el = href ? (
    <Link ref={ref} href={href} aria-current={active ? "page" : undefined} aria-label={collapsed ? label : undefined} className={cls} onClick={onClick} {...rest}>
      {content}
    </Link>
  ) : (
    <button ref={ref} type="button" aria-label={collapsed ? label : undefined} className={cls} onClick={onClick} {...rest}>
      {content}
    </button>
  );
  return collapsed ? (
    <Tooltip content={label} side="right">
      {el}
    </Tooltip>
  ) : (
    el
  );
});

export function Sidebar({
  collapsed,
  onToggleCollapsed,
  onOpenCommand,
  onNavigate,
  mobile,
}: {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onOpenCommand: () => void;
  onNavigate?: () => void;
  mobile?: boolean;
}) {
  const pathname = usePathname();
  const baseCounts = getNavCounts();
  const id = useIdentity();
  const workspace = { name: id.company };
  const me = { name: id.name, title: id.title };
  const { watching, delegation, setShortcutsOpen, decisions, resolutions, setupDone, setSetupOpen, setTourOpen } = useAppState();
  const inbox = useInbox();
  const { incident } = useAppState();
  const [pauseOpen, setPauseOpen] = useState(false);
  const router = useRouter();
  const allAgents = useAgents();
  const stillWaiting = listWaitingActions().filter((a) => !decisions[a.id]);
  const { workspaceMode } = useAppState();
  const fresh = workspaceMode === "new";
  const live = useLive();
  const counts = live ? { ...baseCounts, approvals: live.actions.filter((a) => !live.decisions[a.id]).length } : { ...baseCounts, approvals: fresh ? 0 : stillWaiting.length, audits: fresh ? 0 : openAuditItems(resolutions).total, notifications: inbox.unread };
  const waitingByAgent = new Set(fresh ? [] : stillWaiting.map((a) => a.agentId));
  const watched = allAgents.filter((a) => watching.has(a.id) && (!fresh || a.id === "agt_support")).slice(0, 5);
  const delegate = delegation && !live ? getUser(delegation.userId) : undefined;

  return (
    <nav
      aria-label="Main"
      className={cn("flex h-full shrink-0 flex-col bg-app pb-1.5", collapsed ? "w-14 px-2" : "w-58 px-3", mobile && "w-full")}
    >
      {/* Workspace row, 44px */}
      <div className={cn("flex h-11 shrink-0 items-center gap-1 pt-1.5", collapsed && "flex-col justify-center gap-0 pt-3")}>
        {!collapsed ? (
          <>
            <Menu>
              <MenuTrigger asChild>
                <button
                  type="button"
                  className="focus-ring flex h-8 min-w-0 flex-1 items-center gap-2 rounded-control px-2 text-ink hover:bg-hover"
                  aria-label={`Workspace ${workspace.name}, switch workspace`}
                >
                  <WargMark size={22} />
                  <span className="truncate text-body font-medium">{workspace.name}</span>
                  <ChevronsUpDown className="size-3.5 shrink-0 text-ink-secondary" aria-hidden />
                </button>
              </MenuTrigger>
              <MenuContent align="start" width={232}>
                <MenuLabel>Workspaces</MenuLabel>
                <MenuItem icon={<WargMark size={13} />}>
                  {workspace.name}
                </MenuItem>
                <MenuSeparator />
                {live ? null : incident ? (
                  <MenuItem icon={<OctagonPause />} disabled>
                    Agents are paused
                  </MenuItem>
                ) : (
                  <MenuItem icon={<OctagonPause />} onSelect={() => setPauseOpen(true)}>
                    Pause agents
                  </MenuItem>
                )}
                <MenuSeparator />
                <MenuItem icon={<Plus />} disabled>
                  Add workspace
                </MenuItem>
                <p className="px-2 pb-1.5 text-label text-ink-secondary">Ask your admin to add a workspace.</p>
              </MenuContent>
            </Menu>
            {!mobile && (
              <Tooltip content="Collapse sidebar" side="bottom">
                <IconButton label="Collapse sidebar" onClick={onToggleCollapsed}>
                  <PanelLeft />
                </IconButton>
              </Tooltip>
            )}
          </>
        ) : (
          <Tooltip content="Expand sidebar" side="right">
            <IconButton label="Expand sidebar" onClick={onToggleCollapsed}>
              <PanelLeft />
            </IconButton>
          </Tooltip>
        )}
      </div>

      {/* Search, opens the command dialog */}
      <div className="mt-2 shrink-0">
        {collapsed ? (
          <SidebarItem label="Search" icon={<Search />} collapsed onClick={onOpenCommand} />
        ) : (
          <button
            type="button"
            onClick={onOpenCommand}
            className="focus-ring flex h-8 w-full items-center gap-2.5 rounded-control border border-border bg-panel px-2 text-body text-ink-secondary hover:border-border-strong hover:text-ink [&_svg]:size-4"
          >
            <Search aria-hidden />
            <span className="flex-1 text-left">Search</span>
            <Kbd>⌘K</Kbd>
          </button>
        )}
      </div>

      {/* Main navigation */}
      <ul className="mt-4 flex shrink-0 flex-col gap-1">
        {mainNav.map((item) => {
          const count = item.count ? counts[item.count.key] : 0;
          const chip = item.count && count > 0 ? <CountChip tone={item.count.tone}>{count}</CountChip> : null;
          return (
            <li key={item.href}>
              <SidebarItem
                href={item.href}
                label={item.label}
                icon={<item.icon aria-hidden strokeWidth={1.5} />}
                active={isActive(pathname, item.href)}
                collapsed={collapsed}
                trailing={chip}
                collapsedBadge={chip}
                onClick={onNavigate}
                aria-label={chip ? `${item.label}, ${count} ${item.count?.key === "approvals" ? "waiting" : "need review"}` : undefined}
                data-tour={item.href === "/customers" ? "nav-customers" : item.href === "/audits" ? "nav-audits" : undefined}
              />
            </li>
          );
        })}
      </ul>

      {/* Watching */}
      {/* Watching starred agents served 2.0's approvals; set aside with them. */}
      {SETUP_SHOWN && !collapsed && watched.length > 0 && (
        <div className="mt-6 min-h-0 shrink overflow-hidden">
          <p className="px-2 pb-1.5 text-label text-ink-secondary">Watching</p>
          <ul className="flex flex-col gap-1">
            {watched.map((a) => {
              const active = isActive(pathname, `/agents/${a.id}`);
              return (
                <li key={a.id}>
                  <SidebarItem
                    href={`/agents/${a.id}`}
                    label={a.name}
                    icon={<AgentAvatar id={a.id} name={a.name} size={16} />}
                    active={active}
                    onClick={onNavigate}
                    trailing={
                      waitingByAgent.has(a.id) ? (
                        <span className="size-1.5 shrink-0 rounded-full bg-waiting-solid" role="img" aria-label="Has actions waiting" />
                      ) : null
                    }
                  />
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="flex-1" />

      {/* Notifications, Help, Settings */}
      <ul className="flex shrink-0 flex-col gap-1">
        {/* Getting started sets up 2.0's control (an agent, a policy, approvers, Slack), set aside with it. */}
        {SETUP_SHOWN && !live && setupDone.length < setupItems.length && (
          <li className="embed-hide">
            <SidebarItem
              label="Getting started"
              icon={
                <span className="relative flex size-4 items-center justify-center">
                  <ProgressRing value={setupDone.length / setupItems.length} size={16} />
                </span>
              }
              collapsed={collapsed}
              trailing={<span className="tabular text-label text-ink-secondary">{setupDone.length}/{setupItems.length}</span>}
              onClick={() => {
                setSetupOpen(true);
                router.push("/approvals");
                onNavigate?.();
              }}
            />
          </li>
        )}
        <li>
          <NotificationsPopover>
            <SidebarItem
              label="Notifications"
              icon={<footerIcons.notifications aria-hidden strokeWidth={1.5} />}
              collapsed={collapsed}
              trailing={counts.notifications > 0 ? <CountChip>{counts.notifications}</CountChip> : null}
              collapsedBadge={counts.notifications > 0 ? <CountChip>{counts.notifications}</CountChip> : null}
            />
          </NotificationsPopover>
        </li>
        <li>
          <Menu>
            <MenuTrigger asChild>
              <SidebarItem label="Help" icon={<footerIcons.help aria-hidden strokeWidth={1.5} />} collapsed={collapsed} />
            </MenuTrigger>
            <MenuContent side="right" align="end" sideOffset={8} width={240}>
              <MenuItem icon={<Compass />} onSelect={() => setTourOpen(true)}>
                Product tour
              </MenuItem>
              <MenuItem icon={<Keyboard />} shortcut="?" onSelect={() => setShortcutsOpen(true)}>
                Keyboard shortcuts
              </MenuItem>
              <MenuItem icon={<BookOpen />} onSelect={() => toast("Documentation opens in a new tab.", { tone: "neutral", body: "docs.warg.ai is not live in this preview." })}>Documentation</MenuItem>
              <MenuItem icon={<LifeBuoy />} onSelect={() => toast("Message sent to Warg support.", { tone: "neutral", body: "We reply within one business day." })}>Contact support</MenuItem>
            </MenuContent>
          </Menu>
        </li>
        <li>
          <SidebarItem
            href="/settings/profile"
            label="Settings"
            icon={<footerIcons.settings aria-hidden strokeWidth={1.5} />}
            active={isActive(pathname, "/settings")}
            collapsed={collapsed}
            onClick={onNavigate}
          />
        </li>
      </ul>

      {/* Profile, 48px, opens the avatar menu upward */}
      <div className="mt-2 shrink-0">
        <AvatarMenu>
          <button
            type="button"
            className={cn(
              "focus-ring flex h-12 w-full items-center gap-2.5 rounded-control px-2 text-left hover:bg-hover",
              collapsed && "justify-center px-0",
            )}
            aria-label={`Account menu for ${me.name}`}
          >
            <Avatar name={me.name} size={28} />
            {!collapsed && (
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-body font-medium text-ink">{me.name}</span>
                <span className="truncate text-label text-ink-secondary">
                  {delegation && delegate ? `Away until ${formatWeekday(delegation.until).split(",")[0]}` : me.title}
                </span>
              </span>
            )}
          </button>
        </AvatarMenu>
      </div>
      <PauseDialog open={pauseOpen} onOpenChange={setPauseOpen} />
    </nav>
  );
}
