"use client";

import { downloadCsv } from "@/lib/csv";
import {
  ArrowDownToLine,
  Bot,
  Building2,
  Calendar,
  CheckCircle2,
  CircleDollarSign,
  Eye,
  Layers,
  ListFilter,
  RotateCcw,
  Scale,
  Search,
  SlidersHorizontal,
  Table2,
  User,
  X,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { forwardRef, useCallback, useMemo, useState } from "react";
import { TableVirtuoso, type TableComponents } from "react-virtuoso";
import {
  AgentAvatar,
  Avatar,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  Field,
  IconButton,
  InlineState,
  Input,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuSearch,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  PropertyChip,
  RemovableChip,
  Select,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TextButton,
  toast,
  Tooltip,
} from "@/components/ui";
import { PageHeader, Toolbar } from "@/components/shell/page-header";
import { ActionTypeIcon } from "@/components/icons";
import { cn } from "@/lib/cn";
import { NOW } from "@/lib/clock";
import { getAgent, getPolicyHeader, getUser, listActionTypes, listAgents, listDecisions, listPolicies, listUsers, listVendors, movedMoney, type DecisionRow } from "@/lib/data";
import { formatCount, formatDuration, formatMoney, formatMoneyShort, formatPercent } from "@/lib/format";
import type { DecisionStatus } from "@/lib/types";
import { liveData } from "@/lib/live";
import { useLive } from "@/components/live/live-provider";
import { useAppState } from "@/lib/store";
import { ActionCell, Cell, columnLabels, columnWidths, decidedByText, outcomeText, type ColumnId } from "./columns";
import { RecordDrawer } from "./record-drawer";

type TabId = "all" | "waiting" | "approved" | "rejected" | "reversed";
const tabStatuses: Record<TabId, DecisionStatus[] | null> = {
  all: null,
  waiting: ["waiting"],
  approved: ["approved", "approved_with_changes"],
  rejected: ["rejected", "blocked"],
  reversed: ["reversed"],
};

type FilterKey = "status" | "agent" | "vendor" | "type" | "decidedBy" | "policy" | "amount" | "date" | "customer";
type Filters = Partial<Record<FilterKey, string[]>>;

const statusLabels: Record<DecisionStatus, string> = {
  waiting: "Waiting",
  approved: "Approved",
  approved_with_changes: "Approved with changes",
  rejected: "Rejected",
  blocked: "Blocked",
  reversed: "Reversed",
};

const amountOptions = [
  { value: "100", label: "Over $100.00" },
  { value: "500", label: "Over $500.00" },
  { value: "1000", label: "Over $1,000.00" },
  { value: "5000", label: "Over $5,000.00" },
];
const dateOptions = [
  { value: "1", label: "Today" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "60", label: "Last 60 days" },
];

type SavedView = { id: string; name: string; filters: Filters };
const builtInViews: SavedView[] = [
  { id: "all", name: "All decisions", filters: {} },
  { id: "over1000", name: "Refunds over $1,000.00", filters: { type: ["refund"], amount: ["1000"] } },
  { id: "maya", name: "Decided by Maya Chen", filters: { decidedBy: ["usr_maya"] } },
];

type GroupBy = "none" | "status" | "agent" | "decidedBy";
type SortBy = "newest" | "oldest" | "amount";

const allColumns: ColumnId[] = ["customer", "record", "amount", "status", "decidedBy", "decidedIn", "reason", "outcome", "time"];

function matches(row: DecisionRow, f: Filters, q: string) {
  const agent = getAgent(row.action.agentId);
  const at = new Date(row.decidedAt ?? row.action.requestedAt).getTime();
  if (f.status?.length && !f.status.includes(row.status)) return false;
  if (f.agent?.length && !f.agent.includes(row.action.agentId)) return false;
  if (f.vendor?.length && !f.vendor.includes(agent?.vendorId ?? "")) return false;
  if (f.type?.length && !f.type.includes(row.action.type)) return false;
  if (f.policy?.length && !f.policy.includes(row.policyId)) return false;
  if (f.customer?.length && !f.customer.includes(row.customerId ?? "")) return false;
  if (f.decidedBy?.length) {
    const key = row.decidedBy?.kind === "user" ? row.decidedBy.userId : row.decidedBy?.kind === "policy" ? "policy" : "none";
    if (!f.decidedBy.includes(key)) return false;
  }
  if (f.amount?.length && !((row.action.amount ?? 0) > Math.min(...f.amount.map(Number)))) return false;
  if (f.date?.length && NOW.getTime() - at > Math.max(...f.date.map(Number)) * 86_400_000) return false;
  if (q) {
    const hay = `${row.id} ${row.actionId} ${row.action.summary} ${row.action.subject.name} ${agent?.name} ${row.customerId ?? ""}`.toLowerCase();
    if (!q.toLowerCase().split(/\s+/).every((t) => hay.includes(t))) return false;
  }
  return true;
}

function groupKey(row: DecisionRow, by: GroupBy) {
  if (by === "status") return row.status;
  if (by === "agent") return row.action.agentId;
  if (by === "decidedBy") return row.decidedBy?.kind === "user" ? row.decidedBy.userId : row.decidedBy?.kind === "policy" ? "policy" : "none";
  return "all";
}

const statusTone: Record<string, "approved" | "changed" | "waiting" | "rejected" | "reversed" | "neutral"> = {
  approved: "approved",
  approved_with_changes: "changed",
  waiting: "waiting",
  rejected: "rejected",
  blocked: "rejected",
  reversed: "reversed",
};

function groupLabel(key: string, by: GroupBy) {
  if (by === "status") return statusLabels[key as DecisionStatus];
  if (by === "agent") return getAgent(key)?.name ?? key;
  if (key === "policy") return "Policy";
  if (key === "none") return "Not decided yet";
  return getUser(key)?.name ?? key;
}

function filterChipLabel(key: FilterKey, values: string[]) {
  const name = (v: string) => {
    switch (key) {
      case "status":
        return statusLabels[v as DecisionStatus];
      case "agent":
        return getAgent(v)?.name ?? v;
      case "vendor":
        return listVendors().find((x) => x.id === v)?.name ?? v;
      case "type":
        return listActionTypes().find((x) => x.id === v)?.label ?? v;
      case "policy":
        return getPolicyHeader(v)?.name ?? v;
      case "decidedBy":
        return v === "policy" ? "Policy" : getUser(v)?.name ?? v;
      case "amount":
        return amountOptions.find((o) => o.value === v)?.label ?? v;
      case "date":
        return dateOptions.find((o) => o.value === v)?.label ?? v;
      case "customer":
        return listDecisions().find((d) => d.customerId === v)?.action.subject.name ?? v;
    }
  };
  const title = { status: "Status", agent: "Agent", vendor: "Vendor", type: "Action type", decidedBy: "Decided by", policy: "Policy", amount: "Amount", date: "Date", customer: "Customer" }[key];
  return `${title}: ${values.length > 2 ? `${values.length} selected` : values.map(name).join(", ")}`;
}

/** The decisions in view, one row each, for a spreadsheet. */
function csvRows(rows: DecisionRow[]) {
  return rows.map((r) => [
    r.id,
    r.action.summary,
    getAgent(r.action.agentId)?.name ?? "",
    r.action.subject.name,
    r.action.amount != null ? r.action.amount.toFixed(2) : "",
    statusLabels[r.status],
    decidedByText(r),
    r.reason ?? "",
    outcomeText(r),
    r.decidedAt ?? "",
    r.hash,
  ]);
}
const CSV_HEAD = ["Record ID", "Action", "Agent", "Customer", "Amount", "Status", "Decided by", "Reason", "Outcome", "Decided at", "Record hash"];

function readFilters(params: URLSearchParams): Filters {
  const f: Filters = {};
  for (const k of ["status", "agent", "vendor", "type", "decidedBy", "policy", "amount", "date", "customer"] as FilterKey[]) {
    const v = params.get(k);
    if (v) f[k] = v.split(",");
  }
  if (params.get("view") === "today") f.date = ["1"];
  return f;
}

export function DecisionsView() {
  const params = useSearchParams();
  const router = useRouter();
  const { decisions: local, savedViews, saveView, workspaceMode } = useAppState();
  const live = useLive();
  const liveRecords = live?.records;
  const all = useMemo(() => {
    if (liveRecords) return liveRecords;
    if (params.get("state") === "empty" || workspaceMode === "new") return [];
    // Decisions made in Approvals in this demo update their record here, in every tab.
    return listDecisions().map((r) => {
      const d = local[r.actionId];
      return d && r.status === "waiting"
        ? { ...r, status: d.status, reason: d.change ? `${d.reason}. Changed to: ${d.change}` : d.reason, decidedAt: d.at, decidedBy: { kind: "user" as const, userId: d.userId } }
        : r;
    });
  }, [liveRecords, params, local, workspaceMode]);

  const [tab, setTab] = useState<TabId>((params.get("tab") as TabId) ?? "all");
  const [filters, setFilters] = useState<Filters>(() => readFilters(params));
  const isLive = !!live;
  // A view named for a demo person, and views saved in the demo, mean nothing in a real workspace.
  const views: SavedView[] = useMemo(() => (isLive ? builtInViews.filter((v) => v.id !== "maya") : [...builtInViews, ...savedViews.map((v) => ({ ...v, filters: v.filters as Filters }))]), [isLive, savedViews]);
  const [viewId, setViewId] = useState("all");
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [searchOpen, setSearchOpen] = useState(!!params.get("q"));
  const [groupBy, setGroupBy] = useState<GroupBy>("none");
  const [sortBy, setSortBy] = useState<SortBy>("newest");
  const [columns, setColumns] = useState<Set<ColumnId>>(new Set(allColumns));
  const [openId, setOpenId] = useState<string | null>(params.get("record"));
  const [saveOpen, setSaveOpen] = useState(false);
  const [viewName, setViewName] = useState("");
  const [submenuSearch, setSubmenuSearch] = useState("");

  const view = views.find((v) => v.id === viewId) ?? views[0]!;
  const dirty = JSON.stringify(filters) !== JSON.stringify(view.filters);

  const base = useMemo(() => all.filter((r) => matches(r, filters, query)), [all, filters, query]);
  const counts = useMemo(() => {
    const c: Record<TabId, number> = { all: base.length, waiting: 0, approved: 0, rejected: 0, reversed: 0 };
    for (const r of base) for (const t of ["waiting", "approved", "rejected", "reversed"] as TabId[]) if (tabStatuses[t]!.includes(r.status)) c[t]++;
    return c;
  }, [base]);

  const rows = useMemo(() => {
    const st = tabStatuses[tab];
    const r = st ? base.filter((x) => st.includes(x.status)) : [...base];
    if (sortBy === "oldest") r.reverse();
    if (sortBy === "amount") r.sort((a, b) => (b.action.amount ?? -1) - (a.action.amount ?? -1));
    if (groupBy !== "none") {
      const order = new Map<string, number>();
      r.forEach((x) => {
        const k = groupKey(x, groupBy);
        if (!order.has(k)) order.set(k, order.size);
      });
      r.sort((a, b) => order.get(groupKey(a, groupBy))! - order.get(groupKey(b, groupBy))!);
    }
    return r;
  }, [base, tab, sortBy, groupBy]);

  const groups = useMemo(() => {
    if (groupBy === "none") return null;
    const out: { key: string; count: number }[] = [];
    for (const r of rows) {
      const k = groupKey(r, groupBy);
      const last = out[out.length - 1];
      if (last?.key === k) last.count++;
      else out.push({ key: k, count: 1 });
    }
    return out;
  }, [rows, groupBy]);

  /** Rows and group headers in one flat list, so a single virtualized table renders both. */
  const items: Item[] = useMemo(() => {
    if (!groups) return rows.map((row) => ({ kind: "row" as const, row }));
    const out: Item[] = [];
    let i = 0;
    for (const g of groups) {
      out.push({ kind: "group", key: g.key, count: g.count });
      for (let j = 0; j < g.count; j++) out.push({ kind: "row", row: rows[i++]! });
    }
    return out;
  }, [rows, groups]);

  const openIndex = rows.findIndex((r) => r.id === openId);
  const openRow = openIndex >= 0 ? rows[openIndex] : openId ? all.find((r) => r.id === openId) : undefined;

  const setFilter = useCallback((k: FilterKey, values: string[]) => {
    setFilters((f) => {
      const n = { ...f };
      if (values.length) n[k] = values;
      else delete n[k];
      return n;
    });
  }, []);

  const toggleFilter = (k: FilterKey, v: string) => {
    const cur = filters[k] ?? [];
    setFilter(k, cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]);
  };

  const clearAll = () => {
    setFilters({});
    setQuery("");
    setSearchOpen(false);
    setViewId("all");
  };

  const exportCsv = () => {
    downloadCsv(`warg-decisions-${NOW.toISOString().slice(0, 10)}.csv`, CSV_HEAD, csvRows(rows));
    toast("Export ready.", { body: `Your CSV is in Downloads. ${formatCount(rows.length)} decisions.` });
  };

  const visibleColumns = allColumns.filter((c) => columns.has(c));
  const colCount = visibleColumns.length + 1;

  const filterMenu: { key: FilterKey; label: string; icon: React.ReactNode; options: { value: string; label: string; leading?: React.ReactNode }[] }[] = [
    { key: "status", label: "Status", icon: <CheckCircle2 />, options: (Object.keys(statusLabels) as DecisionStatus[]).map((s) => ({ value: s, label: statusLabels[s] })) },
    { key: "agent", label: "Agent", icon: <Bot />, options: listAgents().map((a) => ({ value: a.id, label: a.name, leading: <AgentAvatar id={a.id} name={a.name} size={20} /> })) },
    { key: "vendor", label: "Vendor", icon: <Building2 />, options: listVendors().map((v) => ({ value: v.id, label: v.name })) },
    { key: "type", label: "Action type", icon: <Layers />, options: listActionTypes().map((t) => ({ value: t.id, label: t.label, leading: <ActionTypeIcon type={t.id} /> })) },
    {
      key: "decidedBy",
      label: "Decided by",
      icon: <User />,
      options: [{ value: "policy", label: "Policy", leading: <Scale /> }, ...listUsers().filter((u) => u.role !== "auditor").map((u) => ({ value: u.id, label: u.name, leading: <Avatar name={u.name} size={20} /> }))],
    },
    { key: "policy", label: "Policy", icon: <Scale />, options: listPolicies().map((p) => ({ value: p.id, label: p.name })) },
    { key: "amount", label: "Amount", icon: <CircleDollarSign />, options: amountOptions },
    { key: "date", label: "Date", icon: <Calendar />, options: dateOptions },
  ];

  const activeFilters = (Object.keys(filters) as FilterKey[]).filter((k) => filters[k]?.length);
  const empty = all.length === 0;

  return (
    <>
      <PageHeader
        title="Decisions"
        count={`${formatCount(rows.length)} ${rows.length === 1 ? "decision" : "decisions"}`}
        actions={
          <>
            <Button variant="soft" icon={<ArrowDownToLine />} onClick={exportCsv} disabled={rows.length === 0}>
              Export
            </Button>
            <Button onClick={() => setSaveOpen(true)}>Save view</Button>
          </>
        }
      />
      <Tabs value={tab} onValueChange={(v) => setTab(v as TabId)} className="flex min-h-0 flex-1 flex-col">
        <TabsList className="px-8">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="waiting" count={counts.waiting}>
            Waiting
          </TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="rejected">Rejected</TabsTrigger>
          <TabsTrigger value="reversed">Reversed</TabsTrigger>
        </TabsList>

      <Toolbar>
        <Select
          aria-label="Saved view"
          size="sm"
          className="w-56"
          icon={<Table2 />}
          value={viewId}
          onValueChange={(id) => {
            setViewId(id);
            setFilters(views.find((v) => v.id === id)?.filters ?? {});
          }}
          options={views.map((v) => ({ value: v.id, label: v.name }))}
        />
        <Menu onOpenChange={() => setSubmenuSearch("")}>
          <MenuTrigger asChild>
            <Button variant="soft" icon={<ListFilter />}>
              Filter
            </Button>
          </MenuTrigger>
          <MenuContent align="start" width={220}>
            {filterMenu.map((m) => (
              <MenuSub key={m.key} onOpenChange={() => setSubmenuSearch("")}>
                <MenuSubTrigger icon={m.icon}>
                  {m.label}
                  {filters[m.key]?.length ? <span className="ml-1 text-ink-secondary">{filters[m.key]!.length}</span> : null}
                </MenuSubTrigger>
                <MenuSubContent width={260}>
                  {m.options.length > 5 && (
                    <MenuSearch label={`Search ${m.label.toLowerCase()}`} placeholder={`Search ${m.label.toLowerCase()}`} value={submenuSearch} onChange={setSubmenuSearch} />
                  )}
                  {m.options
                    .filter((o) => o.label.toLowerCase().includes(submenuSearch.toLowerCase()))
                    .map((o) => (
                      <MenuCheckboxItem key={o.value} icon={o.leading} checked={filters[m.key]?.includes(o.value) ?? false} onCheckedChange={() => toggleFilter(m.key, o.value)}>
                        {o.label}
                      </MenuCheckboxItem>
                    ))}
                </MenuSubContent>
              </MenuSub>
            ))}
          </MenuContent>
        </Menu>
        <div className="flex min-w-0 items-center gap-2 overflow-x-auto">
          {activeFilters.map((k) => (
            <RemovableChip key={k} label={filterChipLabel(k, filters[k]!)} onRemove={() => setFilter(k, [])} />
          ))}
        </div>
        <div className="flex-1" />
        {dirty && (
          <>
            <TextButton tone="secondary" onClick={() => setFilters(view.filters)}>
              Reset
            </TextButton>
            <Button variant="primary" onClick={() => setSaveOpen(true)}>
              Save
            </Button>
            <span aria-hidden className="mx-1 h-5 w-px bg-border" />
          </>
        )}
        {searchOpen ? (
          <Input
            size="sm"
            autoFocus
            icon={<Search />}
            aria-label="Search decisions"
            placeholder="Search by ID, customer, or agent"
            className="w-60"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setQuery("");
                setSearchOpen(false);
              }
            }}
            onBlur={() => !query && setSearchOpen(false)}
            end={
              query ? (
                <IconButton size="sm" label="Clear search" className="size-6" onClick={() => setQuery("")}>
                  <X />
                </IconButton>
              ) : undefined
            }
          />
        ) : (
          <Tooltip content="Search" shortcut="/">
            <IconButton label="Search decisions" onClick={() => setSearchOpen(true)}>
              <Search />
            </IconButton>
          </Tooltip>
        )}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="soft" icon={<SlidersHorizontal />}>
              Display
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" width={320}>
            <div className="flex flex-col divide-y divide-border">
              <div className="flex items-center gap-3 px-4 py-3">
                <Layers className="size-4 text-ink-secondary" aria-hidden />
                <span className="flex-1 text-body">Group by</span>
                <Select
                  aria-label="Group by"
                  size="sm"
                  className="w-40"
                  value={groupBy}
                  onValueChange={(v) => setGroupBy(v as GroupBy)}
                  options={[
                    { value: "none", label: "None" },
                    { value: "status", label: "Status" },
                    { value: "agent", label: "Agent" },
                    { value: "decidedBy", label: "Decided by" },
                  ]}
                />
              </div>
              <div className="flex items-center gap-3 px-4 py-3">
                <ListFilter className="size-4 text-ink-secondary" aria-hidden />
                <span className="flex-1 text-body">Sort by</span>
                <Select
                  aria-label="Sort by"
                  size="sm"
                  className="w-40"
                  value={sortBy}
                  onValueChange={(v) => setSortBy(v as SortBy)}
                  options={[
                    { value: "newest", label: "Newest first" },
                    { value: "oldest", label: "Oldest first" },
                    { value: "amount", label: "Amount" },
                  ]}
                />
              </div>
              <div className="px-4 py-3">
                <p className="mb-3 flex items-center gap-3 text-body">
                  <Eye className="size-4 text-ink-secondary" aria-hidden />
                  Columns
                </p>
                <div className="flex flex-wrap gap-2">
                  {allColumns.map((c) => (
                    <PropertyChip
                      key={c}
                      active={columns.has(c)}
                      onToggle={() =>
                        setColumns((s) => {
                          const n = new Set(s);
                          if (n.has(c)) n.delete(c);
                          else n.add(c);
                          return n;
                        })
                      }
                    >
                      {columnLabels[c]}
                    </PropertyChip>
                  ))}
                </div>
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </Toolbar>

      {!empty && rows.length > 0 && <SummaryStrip rows={rows} />}

      {/* One panel shows whichever tab is active, so every tab's aria-controls resolves. */}
      <TabsContent value={tab} forceMount className="relative min-h-0 flex-1 outline-none">
        {empty ? (
          <InlineState
            icon={<Table2 />}
            title="Decisions will appear here."
            description="Every action your agents take, approved, changed, or blocked, is recorded here with its reason and outcome."
            action={<Button onClick={() => router.push("/agents")}>Connect an agent</Button>}
            className="h-full"
          />
        ) : rows.length === 0 ? (
          <InlineState
            icon={<ListFilter />}
            title="No decisions match these filters."
            description="Try removing a filter or searching for a record ID."
            action={
              <Button icon={<RotateCcw />} onClick={clearAll}>
                Clear filters
              </Button>
            }
            className="h-full"
          />
        ) : (
          <TableVirtuoso
            className="h-full"
            data={items}
            components={tableComponents}
            fixedHeaderContent={() => <HeaderRow columns={visibleColumns} />}
            itemContent={(_i, item) =>
              item.kind === "group" ? (
                <GroupHeader colSpan={colCount} tone={groupBy === "status" ? statusTone[item.key] ?? "neutral" : "neutral"} label={groupLabel(item.key, groupBy)} count={item.count} />
              ) : (
                <RowCells row={item.row} columns={visibleColumns} />
              )
            }
            context={{ onOpen: setOpenId, openId }}
          />
        )}
      </TabsContent>
      </Tabs>

      <RecordDrawer
        row={openRow}
        onClose={() => setOpenId(null)}
        hasPrev={openIndex > 0}
        hasNext={openIndex >= 0 && openIndex < rows.length - 1}
        onPrev={() => openIndex > 0 && setOpenId(rows[openIndex - 1]!.id)}
        onNext={() => openIndex < rows.length - 1 && setOpenId(rows[openIndex + 1]!.id)}
      />

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent width={504}>
          <DialogHeader title="Save view" />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!viewName.trim()) return;
              const id = `view_${viewName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_")}`;
              saveView({ id, name: viewName.trim(), filters: filters as Record<string, string[]> });
              setViewId(id);
              setSaveOpen(false);
              toast("View saved.", { body: `${viewName.trim()} is in your views.` });
              setViewName("");
            }}
          >
            <DialogBody>
              <Field label="View name" help={`${activeFilters.length} ${activeFilters.length === 1 ? "filter" : "filters"} applied`}>
                {(f) => <Input id={f.id} autoFocus aria-describedby={f.describedBy} placeholder="Refunds this week" value={viewName} onChange={(e) => setViewName(e.target.value)} />}
              </Field>
            </DialogBody>
            <DialogFooter>
              <Button size="footer" block onClick={() => setSaveOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="footer" variant="primary" block disabled={!viewName.trim()}>
                Save view
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Table parts for Virtuoso                                            */
/* ------------------------------------------------------------------ */

type Item = { kind: "row"; row: DecisionRow } | { kind: "group"; key: string; count: number };
type Ctx = { onOpen: (id: string) => void; openId: string | null };

const tableComponents: TableComponents<Item, Ctx> = {
  Table: (props) => <table {...props} className="w-max min-w-full border-separate border-spacing-0 text-body" />,
  TableHead: forwardRef(function TableHead(props, ref) {
    return <thead {...props} ref={ref} className="z-20" />;
  }),
  TableRow: ({ item, context, ...props }) => {
    if (item.kind === "group") return <tr {...props} className="h-9" />;
    const row = item.row;
    return (
      <tr
        {...props}
        tabIndex={0}
        aria-label={`Open ${row.action.summary}`}
        data-selected={context?.openId === row.id ? true : undefined}
        onClick={() => context?.onOpen(row.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            context?.onOpen(row.id);
          }
        }}
        className="group/row h-15 cursor-pointer outline-none focus-visible:[&>td]:bg-selected"
      />
    );
  },
};

function HeaderRow({ columns }: { columns: ColumnId[] }) {
  return (
    <tr className="h-8">
      <th scope="col" className={cn("sticky left-0 z-10 border-b border-r border-border bg-panel pl-8 pr-4 text-left text-label font-normal text-ink-secondary", columnWidths.action)}>
        Action
      </th>
      {columns.map((c) => (
        <th
          key={c}
          scope="col"
          className={cn(
            "border-b border-border bg-panel px-4 text-label font-normal text-ink-secondary last:pr-8",
            c === "amount" ? "text-right" : "text-left",
            columnWidths[c],
          )}
        >
          {columnLabels[c]}
        </th>
      ))}
    </tr>
  );
}

const cellBg = "bg-panel group-hover/row:bg-hover group-data-[selected]/row:bg-selected";

function RowCells({ row, columns }: { row: DecisionRow; columns: ColumnId[] }) {
  return (
    <>
      <td className={cn("sticky left-0 z-1 max-w-90 border-b border-r border-border pl-8 pr-4", cellBg, columnWidths.action)}>
        <ActionCell row={row} />
      </td>
      {columns.map((c) => (
        <td key={c} className={cn("max-w-0 border-b border-border px-4 last:pr-8", cellBg, c === "amount" && "text-right", columnWidths[c])}>
          <Cell id={c} row={row} />
        </td>
      ))}
    </>
  );
}

function GroupHeader({ colSpan, tone, label, count }: { colSpan: number; tone: string; label: string; count: number }) {
  const tint = {
    approved: "bg-approved-tint text-approved",
    changed: "bg-changed-tint text-changed",
    waiting: "bg-waiting-tint text-waiting",
    rejected: "bg-rejected-tint text-rejected",
    reversed: "bg-reversed-tint text-reversed",
    neutral: "bg-section text-ink",
  }[tone];
  return (
    <td colSpan={colSpan} className={cn("h-9 border-b border-border p-0", tint)}>
      <span className="sticky left-0 flex items-center gap-2 px-8 text-body">
        {label}
        <span className="tabular text-ink">{count}</span>
      </span>
    </td>
  );
}

/** The current filter in four numbers: count, money moved, share decided by policy, and the median time a person took (ADDENDUM-02 B3.28). */
function SummaryStrip({ rows }: { rows: DecisionRow[] }) {
  const decided = rows.filter((r) => r.decidedAt);
  const moved = rows.filter(movedMoney).reduce((s, r) => s + r.action.amount!, 0);
  const byPolicy = decided.filter((r) => r.decidedBy?.kind === "policy").length;
  const times = decided
    .filter((r) => r.decidedBy?.kind === "user")
    .map((r) => new Date(r.decidedAt!).getTime() - new Date(r.action.requestedAt).getTime())
    .sort((a, b) => a - b);
  const median = times.length ? times[Math.floor(times.length / 2)]! : undefined;
  const stats = [
    { label: "Decisions", value: formatCount(rows.length) },
    // Until money checks are connected, a real workspace knows what was approved, not what actually moved.
    { label: liveData() ? "Money approved" : "Money moved", value: <Tooltip content={formatMoney(moved)}><button type="button" className="focus-ring cursor-default rounded-tiny">{formatMoneyShort(moved)}</button></Tooltip> },
    { label: "Decided by policy", value: decided.length ? formatPercent(byPolicy / decided.length) : "None" },
    { label: "Median time for a person", value: median != null ? formatDuration(median) : "None" },
  ];
  return (
    <dl aria-label="Summary of these decisions" className="flex shrink-0 flex-wrap gap-x-10 gap-y-2 border-b border-border px-8 py-3 max-md:px-4">
      {stats.map((s) => (
        <div key={s.label} className="flex items-baseline gap-2">
          <dt className="text-small text-ink-secondary">{s.label}</dt>
          <dd className="tabular text-body font-medium text-ink">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}
