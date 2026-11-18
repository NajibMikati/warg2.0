"use client";

import { Command } from "cmdk";
import { Dialog as D } from "radix-ui";
import { CornerDownLeft, ListChecks, Search, Settings } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AgentAvatar, Dialog, DialogContent, Kbd } from "@/components/ui";
import { useTasks } from "@/components/tasks/use-tasks";
import { getVendor } from "@/lib/workspace";
import { useAgents } from "@/lib/store";
import { groupCls, itemCls } from "./command-styles";
import { mainNav } from "./nav-config";


/** Plain word matching. Fuzzy matching ranked "Place purchase order" above "Phone agent" for "phone". */
function rank(value: string, search: string, keywords?: string[]) {
  const q = search.trim().toLowerCase();
  if (!q) return 1;
  const hay = `${value} ${keywords?.join(" ") ?? ""}`.toLowerCase();
  const words = hay.split(/[^a-z0-9$_]+/);
  const terms = q.split(/\s+/);
  let score = 0;
  for (const t of terms) {
    if (words.some((w) => w === t)) score += 3;
    else if (words.some((w) => w.startsWith(t))) score += 2;
    else if (hay.includes(t)) score += 1;
    else return 0;
  }
  return score / (terms.length * 3);
}

/** BRIEF 6: 560px, 48px input with only a bottom divider, grouped 40px results, keyboard navigable. */
export function CommandDialog({ open, onOpenChange, instant }: { open: boolean; onOpenChange: (o: boolean) => void; instant: boolean }) {
  const router = useRouter();
  const agents = useAgents();
  const [q, setQ] = useState("");
  const tasks = useTasks().data ?? [];
  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent width={560} instant={instant} className="self-start" style={{ marginTop: "12vh" }} aria-describedby={undefined}>
        <D.Title className="sr-only">Search Warg</D.Title>
        <Command loop label="Search Warg" filter={rank}>
          <div className="flex h-12 items-center gap-3 border-b border-border px-4">
            <Search className="size-4 shrink-0 text-ink-secondary" aria-hidden />
            <Command.Input
              autoFocus
              value={q}
              onValueChange={setQ}
              placeholder="Search workflows and agents"
              className="h-full w-full bg-transparent text-body text-ink outline-none placeholder:text-ink-tertiary"
            />
            <Kbd>Esc</Kbd>
          </div>
          <Command.List className="max-h-96 overflow-y-auto p-1.5 pb-2">
            <Command.Empty className="px-3 py-6 text-center text-body text-ink-secondary">No results. Try a workflow or an agent.</Command.Empty>
            <Command.Group heading="Go to" className={groupCls}>
              {mainNav.map((n) => (
                <Command.Item key={n.href} value={`Go to ${n.label}`} onSelect={() => go(n.href)} className={itemCls}>
                  <n.icon aria-hidden strokeWidth={1.5} />
                  <span className="flex-1">{n.label}</span>
                  {n.shortcut && <span className="text-label text-ink-secondary">{n.shortcut}</span>}
                </Command.Item>
              ))}
            </Command.Group>
            <Command.Group heading="Workflows" className={groupCls}>
              {tasks.map((t) => (
                <Command.Item key={t.id} value={`${t.name} workflow`} onSelect={() => go(`/tasks/${t.id}`)} className={itemCls}>
                  <ListChecks aria-hidden strokeWidth={1.5} />
                  <span className="flex-1">{t.name}</span>
                  <span className="text-small text-ink-secondary">{t.verdict.verdict === "go" ? "Ready" : "Not ready"}</span>
                </Command.Item>
              ))}
            </Command.Group>
            <Command.Group heading="Agents" className={groupCls}>
              {agents.map((a) => (
                <Command.Item key={a.id} value={`${a.name} ${getVendor(a.vendorId)?.name}`} onSelect={() => go(`/agents/${a.id}`)} className={itemCls}>
                  <AgentAvatar id={a.id} name={a.name} size={20} />
                  <span className="flex-1">{a.name}</span>
                  <span className="text-small text-ink-secondary">{getVendor(a.vendorId)?.name}</span>
                </Command.Item>
              ))}
            </Command.Group>
            <Command.Group heading="Settings" className={groupCls}>
              <Command.Item value="Settings profile" onSelect={() => go("/settings/profile")} className={itemCls}>
                <Settings aria-hidden strokeWidth={1.5} />
                <span className="flex-1">Settings</span>
              </Command.Item>
            </Command.Group>
          </Command.List>
          <div className="flex h-9 items-center gap-4 border-t border-border px-4 text-label text-ink-secondary">
            <span className="flex items-center gap-1.5">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd> to move
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>
                <CornerDownLeft className="size-3" aria-hidden />
              </Kbd>
              to open
            </span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
