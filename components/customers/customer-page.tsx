"use client";

import { Activity, Bot, CircleDollarSign, Copy, Download, FileLock2, Flag, Handshake, MoreHorizontal, Repeat } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  CountChip,
  Avatar,
  Banner,
  Button,
  DateSeparator,
  Field,
  FilterPill,
  IconButton,
  InlineState,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuTrigger,
  MetricCard,
  Radio,
  RadioGroup,
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TextButton,
  TimelineItem,
  VDivider,
  toast,
  Checkbox,
} from "@/components/ui";
import { DetailHeader } from "@/components/shell/page-header";
import { ActorAvatar } from "@/components/shell/actor";
import { CommitmentsTable, DataAccessTable, MoneyTable } from "@/components/audits/tables";
import { cn } from "@/lib/cn";
import { customerOpenItems, customerSummary, getAgent, getCustomer, getCustomerTimeline, getVendor, listCommitments, listDataAccess, listReconciliations } from "@/lib/data";
import { vendorRule } from "@/components/brand/vendor-rule";
import { NOW } from "@/lib/clock";
import { dayKey, formatCount, formatLongDate, formatMoney, formatTime, formatWeekday } from "@/lib/format";
import { downloadBlob, savePdf, type PdfDoc } from "@/lib/pdf";
import { inDemoWindow } from "@/lib/hand-out";
import type { TimelineEvent } from "@/lib/types";

type Kind = "all" | "actions" | "messages" | "money" | "commitments" | "flags";
const kindTypes: Record<Kind, TimelineEvent["type"][] | null> = {
  all: null,
  actions: ["action", "decision", "data_access"],
  messages: ["message"],
  money: ["money"],
  commitments: ["commitment"],
  flags: ["flag"],
};

export function CustomerPage({ id }: { id: string }) {
  const router = useRouter();
  const c = getCustomer(id);
  const [kind, setKind] = useState<Kind>("all");
  const [agents, setAgents] = useState<string[]>([]);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [tab, setTab] = useState("timeline");
  const [requestOpen, setRequestOpen] = useState(false);
  const [format, setFormat] = useState("pdf");

  if (!c) return <InlineState title="This customer does not exist." action={<Button onClick={() => router.push("/customers")}>Back to customers</Button>} className="h-full" />;

  const events = getCustomerTimeline(c.id);
  const filtered = events
    .filter((e) => !kindTypes[kind] || kindTypes[kind]!.includes(e.type))
    .filter((e) => !agents.length || (e.actor.kind === "agent" && agents.includes(e.actor.agentId)))
    .sort((a, b) => b.at.localeCompare(a.at));
  const days: { key: string; at: string; items: TimelineEvent[] }[] = [];
  for (const e of filtered) {
    const k = dayKey(e.at);
    const last = days[days.length - 1];
    if (last?.key === k) last.items.push(e);
    else days.push({ key: k, at: e.at, items: [e] });
  }
  const commitments = listCommitments(c.id);
  const overdue = commitments.find((x) => x.status === "overdue");
  const vendors = new Set(c.agentIds.map((a) => getAgent(a)?.vendorId));
  const openItems = customerOpenItems(c.id);
  const actionCount = events.filter((e) => e.actor.kind === "agent").length;

  const exportHistory = async (fmt: string) => {
    if (fmt === "json") {
      downloadBlob(new Blob([JSON.stringify({ customer: c, timeline: events, commitments, dataAccess: listDataAccess(c.id), money: listReconciliations(c.id) }, null, 2)], { type: "application/json" }), `warg-${c.id}-history.json`);
      if (!inDemoWindow()) toast("Export ready.", { body: `${c.name}'s history is in Downloads.` });
      return;
    }
    const sorted = [...events].sort((a, b) => a.at.localeCompare(b.at));
    const doc: PdfDoc = {
      kind: "Customer history",
      title: c.name,
      meta: [c.email, `Every action, message, promise and read of personal data Warg recorded for this customer. Generated ${formatLongDate(NOW.toISOString())}.`],
      figures: [
        { value: formatMoney(c.moneyToCustomer.lifetime), label: "to the customer, lifetime" },
        { value: formatCount(actionCount), label: "agent actions" },
        { value: formatCount(commitments.length), label: commitments.length === 1 ? "promise" : "promises" },
      ],
      sections: [
        {
          heading: "Timeline",
          rows: sorted.map((e) => ({ label: `${formatLongDate(e.at)}, ${formatTime(e.at)}`, value: e.message ? `${e.text}\nMessage: ${e.message}` : e.text })),
        },
        {
          heading: "Promises",
          empty: "No promises recorded.",
          rows: commitments.map((x) => ({ label: `Due ${formatWeekday(x.dueAt)}`, value: `${x.text}, ${x.status}`, tone: x.status === "overdue" || x.status === "broken" ? "open" : x.status === "kept" ? "done" : "ink" })),
        },
        {
          heading: "Personal data access",
          empty: "No reads or changes recorded.",
          rows: listDataAccess(c.id).map((x) => ({ label: formatLongDate(x.at), value: `${getAgent(x.agentId)?.name ?? ""} ${x.access} ${x.data}` })),
        },
      ],
    };
    if (await savePdf(doc, `warg-${c.id}-history.pdf`)) toast("Export ready.", { body: `${c.name}'s history is in Downloads.` });
  };

  return (
    <>
      <DetailHeader
        backHref="/customers"
        backLabel="Back to customers"
        leading={<Avatar name={c.name} size={40} />}
        title={c.name}
        meta={
          <>
            <span>{c.email}</span>
            <VDivider />
            <span className="font-mono text-label">{c.id}</span>
            <IconButton
              size="sm"
              className="-ml-2 size-6"
              label={`Copy customer ID ${c.id}`}
              onClick={() => {
                navigator.clipboard?.writeText(c.id).catch(() => {});
                toast("Copied.", { tone: "neutral", body: `${c.id} is on your clipboard.` });
              }}
            >
              <Copy />
            </IconButton>
          </>
        }
        actions={
          <>
            <Button
              icon={<Download />}
              onClick={() => void exportHistory("pdf")}
            >
              Export history
            </Button>
            <Menu>
              <MenuTrigger asChild>
                <IconButton label={`More actions for ${c.name}`} variant="outline">
                  <MoreHorizontal />
                </IconButton>
              </MenuTrigger>
              <MenuContent align="end" width={240}>
                <MenuItem icon={<FileLock2 />} onSelect={() => setRequestOpen(true)}>
                  Prepare data request
                </MenuItem>
              </MenuContent>
            </Menu>
          </>
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {overdue && (
          <Banner
            tone="waiting"
            bleed
            actions={
              <TextButton
                onClick={() => {
                  setTab("commitments");
                  requestAnimationFrame(() => document.getElementById(overdue.id)?.scrollIntoView({ block: "center" }));
                }}
              >
                View commitment
              </TextButton>
            }
          >
            1 promise to this customer is overdue: {overdue.text.toLowerCase()} was due {formatWeekday(overdue.dueAt)}.
          </Banner>
        )}
        <p className="border-b border-border px-8 py-4 text-body text-ink max-md:px-4">{customerSummary(c.id)}</p>
        {/* Five across on a wide screen. Narrower, the money card takes the first row whole, so its three amounts sit side
            by side, and the four counts share the row below. */}
        <div data-tour="customer-metrics" className="grid grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))] gap-4 bg-sunken px-8 py-6 max-2xl:grid-cols-4 max-lg:grid-cols-2 max-md:grid-cols-1 max-md:px-4">
          <MetricCard
            stack
            className="max-2xl:col-span-4 max-lg:col-span-2 max-md:col-span-1"
            label="Net money to customer"
            icon={<CircleDollarSign />}
            help="Refunds, credits, and goodwill payments agents gave this customer, after reversals, confirmed by the payment system."
            value={c.moneyToCustomer.lifetime}
            format={{ style: "currency", currency: "USD", minimumFractionDigits: 2 }}
            detail="lifetime, after reversals"
          >
            <MetricCard nested label="Refunds" value={c.moneyToCustomer.refunds} format={{ style: "currency", currency: "USD", minimumFractionDigits: 2 }} />
            <MetricCard nested label="Credits" value={c.moneyToCustomer.credits} format={{ style: "currency", currency: "USD", minimumFractionDigits: 2 }} />
            <MetricCard nested label="Goodwill" value={c.moneyToCustomer.goodwill} format={{ style: "currency", currency: "USD", minimumFractionDigits: 2 }} />
          </MetricCard>
          <MetricCard label="Agent actions" icon={<Bot />} help="Everything an agent did for or about this customer: actions, messages, and data access." value={actionCount} detail={<>by <b>{c.agentIds.length} {c.agentIds.length === 1 ? "agent" : "agents"}</b> from {vendors.size} {vendors.size === 1 ? "vendor" : "vendors"}</>} />
          <MetricCard label="Open commitments" icon={<Handshake />} value={c.openCommitments} detail={overdue ? <><b className="!text-waiting">1</b> overdue</> : "All on time"} />
          <MetricCard label="Audit flags" icon={<Flag />} value={c.flags} detail={c.flags ? "Needs review" : "Nothing flagged"} />
          <MetricCard label="Repeat contacts" icon={<Repeat />} value={c.repeatContacts30} detail="last 30 days" />
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="px-8 max-md:px-4">
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
            <TabsTrigger value="commitments" count={commitments.length}>
              Commitments
            </TabsTrigger>
            <TabsTrigger value="money">Money</TabsTrigger>
            <TabsTrigger value="data">Data access</TabsTrigger>
          </TabsList>

          <TabsContent value="timeline" data-tour="customer-timeline" className="px-8 py-6 max-md:px-4">
            {openItems.total > 0 && (
              <section aria-label="Open items" className="mx-auto mb-6 max-w-200 rounded-card border border-border">
                <h2 className="flex items-center gap-2 border-b border-border px-4 py-3 text-body font-medium text-ink">
                  Open items <CountChip>{openItems.total}</CountChip>
                </h2>
                <ul className="divide-y divide-border">
                  {openItems.promises.map((k) => (
                    <li key={k.id} className="flex items-center gap-3 px-4 py-3">
                      <Handshake className={cn("size-4 shrink-0", k.status === "overdue" ? "text-waiting" : "text-ink-secondary")} aria-hidden />
                      <span className="min-w-0 flex-1 text-body text-ink">
                        {k.text} <span className={cn("text-small", k.status === "overdue" ? "text-waiting" : "text-ink-secondary")}>{k.status === "overdue" ? `was due ${formatWeekday(k.dueAt)}` : `due ${formatWeekday(k.dueAt)}`}</span>
                      </span>
                      <Button
                        size="sm"
                        onClick={() => {
                          setTab("commitments");
                          requestAnimationFrame(() => document.getElementById(k.id)?.scrollIntoView({ block: "center" }));
                        }}
                      >
                        View promise
                      </Button>
                    </li>
                  ))}
                  {openItems.flags.map((f) => (
                    <li key={f.id} className="flex items-center gap-3 px-4 py-3">
                      <Flag className="size-4 shrink-0 text-rejected" aria-hidden />
                      <span className="min-w-0 flex-1 text-body text-ink">{f.summary}</span>
                      <Button size="sm" onClick={() => router.push("/audits?tab=customer")}>
                        Review flag
                      </Button>
                    </li>
                  ))}
                  {openItems.waiting.map((a) => (
                    <li key={a.id} className="flex items-center gap-3 px-4 py-3">
                      <Bot className="size-4 shrink-0 text-ink-secondary" aria-hidden />
                      <span className="min-w-0 flex-1 text-body text-ink">
                        {a.summary} <span className="text-small text-ink-secondary">waiting in Approvals</span>
                      </span>
                      <Button size="sm" variant="primary" onClick={() => router.push(`/approvals?item=${a.id}`)}>
                        Decide
                      </Button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <div className="mb-6 flex flex-wrap items-center gap-2" role="group" aria-label="Filter the timeline">
              {(["all", "actions", "messages", "money", "commitments", "flags"] as Kind[]).map((k) => (
                <FilterPill key={k} pressed={kind === k} onClick={() => setKind(k)}>
                  {k.charAt(0).toUpperCase() + k.slice(1)}
                </FilterPill>
              ))}
              <Menu>
                <MenuTrigger asChild>
                  <FilterPill dropdown icon={<Bot />} pressed={agents.length > 0} count={agents.length}>
                    Agent
                  </FilterPill>
                </MenuTrigger>
                <MenuContent align="start" width={240}>
                  {c.agentIds.map((a) => (
                    <MenuCheckboxItem key={a} checked={agents.includes(a)} onCheckedChange={() => setAgents(agents.includes(a) ? agents.filter((x) => x !== a) : [...agents, a])}>
                      {getAgent(a)?.name} <span className="text-ink-secondary">{getVendor(getAgent(a)?.vendorId ?? "")?.name}</span>
                    </MenuCheckboxItem>
                  ))}
                </MenuContent>
              </Menu>
            </div>
            {days.length === 0 ? (
              <InlineState icon={<Activity />} title="Nothing matches this filter." action={<Button onClick={() => (setKind("all"), setAgents([]))}>Show everything</Button>} />
            ) : (
              <div className="mx-auto flex max-w-200 flex-col gap-6">
                {days.map((d) => (
                  <section key={d.key} className="flex flex-col gap-5">
                    <DateSeparator>{formatLongDate(d.at)}</DateSeparator>
                    <ol className="flex flex-col gap-5">
                      {d.items.map((e) => (
                        <TimelineItem
                          key={e.id}
                          rule={e.actor.kind === "agent" ? vendorRule[getAgent(e.actor.agentId)?.vendorId ?? ""] : undefined}
                          leading={<ActorAvatar actor={e.actor} />}
                          time={formatTime(e.at)}
                          extra={
                            e.message ? (
                              <div className="mt-1.5">
                                <TextButton
                                  tone="secondary"
                                  className="text-small"
                                  aria-expanded={open.has(e.id)}
                                  onClick={() => setOpen((s) => {
                                    const n = new Set(s);
                                    if (n.has(e.id)) n.delete(e.id);
                                    else n.add(e.id);
                                    return n;
                                  })}
                                >
                                  {open.has(e.id) ? "Hide message" : "Show message"}
                                </TextButton>
                                {open.has(e.id) && <p className="mt-2 rounded-card bg-section px-4 py-3 text-body text-ink">{e.message}</p>}
                              </div>
                            ) : undefined
                          }
                        >
                          <span className={cn(e.type === "flag" && "text-rejected", e.subtype === "overdue" && "text-waiting")}>{renderText(e)}</span>
                        </TimelineItem>
                      ))}
                    </ol>
                  </section>
                ))}
              </div>
            )}
          </TabsContent>
          <TabsContent value="commitments" className="pb-6">
            <CommitmentsTable rows={commitments} highlight={overdue?.id} />
          </TabsContent>
          <TabsContent value="money" className="pb-6">
            <MoneyTable rows={listReconciliations(c.id)} />
          </TabsContent>
          <TabsContent value="data" className="pb-6">
            <DataAccessTable rows={listDataAccess(c.id)} />
          </TabsContent>
        </Tabs>
      </div>

      <Sheet open={requestOpen} onOpenChange={setRequestOpen}>
        <SheetContent>
          <SheetHeader title="Prepare data request" description={`Everything Warg recorded about ${c.name}`} />
          <SheetBody className="flex flex-col gap-6">
            <p className="text-body text-ink-secondary">For a privacy access request. Warg builds one export of everything it recorded about {c.name}, across every agent and vendor.</p>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-small font-medium">Include</legend>
              {[
                ["Actions and decisions", events.filter((e) => e.type === "action" || e.type === "decision").length],
                ["Messages", events.filter((e) => e.type === "message").length],
                ["Money movements", listReconciliations(c.id).length],
                ["Commitments", commitments.length],
                ["Data access", listDataAccess(c.id).length],
              ].map(([l, n]) => (
                <label key={l as string} className="flex h-9 items-center gap-3 text-body">
                  <Checkbox defaultChecked />
                  <span className="flex-1">{l}</span>
                  <span className="tabular text-ink-secondary">{n}</span>
                </label>
              ))}
            </fieldset>
            <Field label="Format">
              {() => (
                <RadioGroup value={format} onValueChange={setFormat} className="flex gap-6" aria-label="Format">
                  <label className="flex items-center gap-2 text-body">
                    <Radio value="pdf" /> PDF
                  </label>
                  <label className="flex items-center gap-2 text-body">
                    <Radio value="json" /> JSON
                  </label>
                </RadioGroup>
              )}
            </Field>
          </SheetBody>
          <SheetFooter>
            <SheetClose asChild>
              <Button>Cancel</Button>
            </SheetClose>
            <Button
              variant="primary"
              onClick={() => {
                void exportHistory(format);
                setRequestOpen(false);
              }}
            >
              Prepare export
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  );
}

/** Underline named objects the way Unify 136 does: decisions link to the record. */
function renderText(e: TimelineEvent) {
  if (e.links?.length) {
    const l = e.links[0]!;
    const i = e.text.indexOf(l.label);
    if (i >= 0)
      return (
        <>
          {e.text.slice(0, i)}
          {l.href.startsWith("#") ? <b>{l.label}</b> : <Link href={l.href}>{l.label}</Link>}
          {e.text.slice(i + l.label.length)}
        </>
      );
  }
  if (e.decisionId && e.subtype === "decided") {
    return (
      <>
        {e.text} <Link href={`/decisions?record=${e.decisionId}`}>Open record</Link>
      </>
    );
  }
  return e.text;
}
