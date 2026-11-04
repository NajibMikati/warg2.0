"use client";

import { Bot, Building2, Calendar, CircleDollarSign, Flag, Handshake, ListFilter, RotateCcw, Search } from "lucide-react";
import Link from "next/link";
import { useLive } from "@/components/live/live-provider";
import { useAppState } from "@/lib/store";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { TableVirtuoso } from "react-virtuoso";
import {
  AgentAvatar,
  Avatar,
  AvatarStack,
  Button,
  InlineState,
  Input,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
  RemovableChip,
} from "@/components/ui";
import { PageHeader, Toolbar } from "@/components/shell/page-header";
import { cn } from "@/lib/cn";
import { NOW } from "@/lib/clock";
import { customerTotal, getAgent, listAgents, listCustomers, listVendors } from "@/lib/data";
import { formatCount, formatMoney, formatShortDate, formatWhen } from "@/lib/format";
import type { Customer } from "@/lib/types";

type Filters = { commitments?: boolean; flags?: boolean; agent?: string[]; vendor?: string[]; refunded?: string[]; date?: string[] };

const th = "h-8 whitespace-nowrap border-b border-border bg-panel px-4 text-left text-label font-normal text-ink-secondary";

export function CustomersList() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState("");
  const [f, setF] = useState<Filters>({});
  const { workspaceMode } = useAppState();
  const live = useLive();
  // A signed-in person's customers change as their agents act, so they are read again with each load of their workspace.
  const all = useMemo(() => (!live && (params.get("state") === "empty" || workspaceMode === "new") ? [] : listCustomers()), [params, workspaceMode, live]);

  const rows = all.filter((c) => {
    if (q && !`${c.name} ${c.email} ${c.id}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (f.commitments && c.openCommitments === 0) return false;
    if (f.flags && c.flags === 0) return false;
    if (f.agent?.length && !c.agentIds.some((a) => f.agent!.includes(a))) return false;
    if (f.vendor?.length && !c.agentIds.some((a) => f.vendor!.includes(getAgent(a)?.vendorId ?? ""))) return false;
    if (f.refunded?.length && !(c.moneyToCustomer.last30 > Math.min(...f.refunded.map(Number)))) return false;
    if (f.date?.length && c.lastAction && NOW.getTime() - new Date(c.lastAction.at).getTime() > Math.max(...f.date.map(Number)) * 86_400_000) return false;
    return true;
  });

  const toggle = (k: "agent" | "vendor" | "refunded" | "date", v: string) => {
    const cur = f[k] ?? [];
    setF({ ...f, [k]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] });
  };
  const chips: { label: string; clear: () => void }[] = [];
  if (f.commitments) chips.push({ label: "Has open commitments", clear: () => setF({ ...f, commitments: false }) });
  if (f.flags) chips.push({ label: "Has audit flags", clear: () => setF({ ...f, flags: false }) });
  if (f.agent?.length) chips.push({ label: `Agent: ${f.agent.map((a) => getAgent(a)?.name).join(", ")}`, clear: () => setF({ ...f, agent: [] }) });
  if (f.vendor?.length) chips.push({ label: `Vendor: ${f.vendor.map((v) => listVendors().find((x) => x.id === v)?.name).join(", ")}`, clear: () => setF({ ...f, vendor: [] }) });
  if (f.refunded?.length) chips.push({ label: `Received over ${formatMoney(Number(f.refunded[0]))}`, clear: () => setF({ ...f, refunded: [] }) });
  if (f.date?.length) chips.push({ label: `Agent action in ${f.date[0]} days`, clear: () => setF({ ...f, date: [] }) });

  return (
    <>
      <PageHeader title="Customers" count={`${formatCount(all.length ? customerTotal() : 0)} customers`} />
      <Toolbar>
        <Menu>
          <MenuTrigger asChild>
            <Button variant="soft" icon={<ListFilter />}>
              Filter
            </Button>
          </MenuTrigger>
          <MenuContent align="start" width={260}>
            <MenuCheckboxItem icon={<Handshake />} checked={!!f.commitments} onCheckedChange={(v) => setF({ ...f, commitments: !!v })}>
              Has open commitments
            </MenuCheckboxItem>
            <MenuCheckboxItem icon={<Flag />} checked={!!f.flags} onCheckedChange={(v) => setF({ ...f, flags: !!v })}>
              Has audit flags
            </MenuCheckboxItem>
            <MenuSub>
              <MenuSubTrigger icon={<Bot />}>Agent</MenuSubTrigger>
              <MenuSubContent width={240}>
                {listAgents().map((a) => (
                  <MenuCheckboxItem key={a.id} icon={<AgentAvatar id={a.id} name={a.name} size={20} />} checked={f.agent?.includes(a.id) ?? false} onCheckedChange={() => toggle("agent", a.id)}>
                    {a.name}
                  </MenuCheckboxItem>
                ))}
              </MenuSubContent>
            </MenuSub>
            <MenuSub>
              <MenuSubTrigger icon={<Building2 />}>Vendor</MenuSubTrigger>
              <MenuSubContent width={200}>
                {listVendors().map((v) => (
                  <MenuCheckboxItem key={v.id} checked={f.vendor?.includes(v.id) ?? false} onCheckedChange={() => toggle("vendor", v.id)}>
                    {v.name}
                  </MenuCheckboxItem>
                ))}
              </MenuSubContent>
            </MenuSub>
            <MenuSub>
              <MenuSubTrigger icon={<CircleDollarSign />}>Refunded more than</MenuSubTrigger>
              <MenuSubContent width={200}>
                {["100", "500", "1000", "2500"].map((v) => (
                  <MenuCheckboxItem key={v} checked={f.refunded?.includes(v) ?? false} onCheckedChange={() => setF({ ...f, refunded: f.refunded?.includes(v) ? [] : [v] })}>
                    {formatMoney(Number(v))} in 30 days
                  </MenuCheckboxItem>
                ))}
              </MenuSubContent>
            </MenuSub>
            <MenuSub>
              <MenuSubTrigger icon={<Calendar />}>Last agent action</MenuSubTrigger>
              <MenuSubContent width={200}>
                {[
                  ["1", "Today"],
                  ["7", "Last 7 days"],
                  ["30", "Last 30 days"],
                ].map(([v, l]) => (
                  <MenuCheckboxItem key={v} checked={f.date?.includes(v!) ?? false} onCheckedChange={() => setF({ ...f, date: f.date?.includes(v!) ? [] : [v!] })}>
                    {l}
                  </MenuCheckboxItem>
                ))}
              </MenuSubContent>
            </MenuSub>
          </MenuContent>
        </Menu>
        <div className="flex min-w-0 items-center gap-2 overflow-x-auto">
          {chips.map((c) => (
            <RemovableChip key={c.label} label={c.label} onRemove={c.clear} />
          ))}
        </div>
        <div className="flex-1" />
        <Input size="sm" icon={<Search />} aria-label="Search customers" placeholder="Search by name, email, or customer ID" className="w-72" value={q} onChange={(e) => setQ(e.target.value)} />
      </Toolbar>
      <div className="relative min-h-0 flex-1">
        {all.length === 0 ? (
          <InlineState
            title="Customers will appear here."
            description="Every customer your agents act on, across every vendor, gets one page with their full story. The first one appears the moment your support agent acts."
            action={
              <Button asChild>
                <Link href="/agents">See your agent</Link>
              </Button>
            }
            className="h-full"
          />
        ) : rows.length === 0 ? (
          <InlineState
            icon={<ListFilter />}
            title="No customers match these filters."
            action={
              <Button
                icon={<RotateCcw />}
                onClick={() => {
                  setF({});
                  setQ("");
                }}
              >
                Clear filters
              </Button>
            }
            className="h-full"
          />
        ) : (
          <TableVirtuoso
            className="h-full"
            data={rows}
            components={{
              Table: (p) => <table {...p} className="w-max min-w-full border-separate border-spacing-0 text-body" />,
              TableRow: ({ item, ...p }) => (
                <tr
                  {...p}
                  tabIndex={0}
                  aria-label={`Open ${item.name}`}
                  onClick={() => router.push(`/customers/${item.id}`)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), router.push(`/customers/${item.id}`))}
                  className="group/row h-15 cursor-pointer outline-none focus-visible:[&>td]:bg-selected"
                />
              ),
            }}
            fixedHeaderContent={() => (
              <tr>
                <th className={cn(th, "sticky left-0 z-10 w-80 border-r pl-8")}>Customer</th>
                <th className={cn(th, "w-96")}>Last agent action</th>
                <th className={cn(th, "w-40")}>Agents involved</th>
                <th className={cn(th, "w-48 text-right")}>Money to customer (30 days)</th>
                <th className={cn(th, "w-40")}>Open commitments</th>
                <th className={cn(th, "w-28")}>Flags</th>
                <th className={cn(th, "w-36 pr-8")}>Customer since</th>
              </tr>
            )}
            itemContent={(_i, c) => <CustomerRow c={c} />}
          />
        )}
      </div>
      {all.length > 0 && (
        <p className="shrink-0 border-t border-border px-8 py-2 text-label text-ink-secondary">
          Showing {formatCount(rows.length)} of {formatCount(customerTotal())} customers. Search to find anyone else.
        </p>
      )}
    </>
  );
}

const cell = "border-b border-border bg-panel px-4 group-hover/row:bg-hover";

function CustomerRow({ c }: { c: Customer }) {
  return (
    <>
      <td className={cn(cell, "sticky left-0 z-1 max-w-80 border-r pl-8")}>
        <span className="flex items-center gap-3">
          <Avatar name={c.name} size={28} />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-ink">{c.name}</span>
            <span className="truncate text-small text-ink-secondary">{c.email}</span>
          </span>
        </span>
      </td>
      <td className={cn(cell, "max-w-96")}>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-ink">{c.lastAction?.summary}</span>
          <span className="text-small text-ink-secondary">{c.lastAction ? formatWhen(c.lastAction.at) : ""}</span>
        </span>
      </td>
      <td className={cell}>
        <AvatarStack agents={c.agentIds.map((id) => ({ id, name: getAgent(id)?.name ?? "Agent" }))} />
      </td>
      <td className={cn(cell, "tabular text-right")}>{formatMoney(c.moneyToCustomer.last30)}</td>
      <td className={cn(cell, "tabular")}>{c.openCommitments || <span className="text-ink-secondary">0</span>}</td>
      <td className={cn(cell, "tabular")}>{c.flags ? <span className="text-rejected">{c.flags}</span> : ""}</td>
      <td className={cn(cell, "tabular pr-8 text-ink-secondary")}>{formatShortDate(c.since)}, {new Date(c.since).getFullYear()}</td>
    </>
  );
}
