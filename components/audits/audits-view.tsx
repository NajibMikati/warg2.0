"use client";

import { CircleDollarSign, Download, FileText, Handshake, MessageSquareWarning, MoreHorizontal, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  Avatar,
  Banner,
  Button,
  Combobox,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  Drawer,
  DrawerContent,
  DrawerHeader,
  Field,
  FieldCompare,
  FieldRow,
  FieldRows,
  FilterPill,
  Highlight,
  InlineState,
  IconButton,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  MetricCard,
  Select,
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  StatusChip,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  TextButton,
  toast,
} from "@/components/ui";
import { PageHeader, Toolbar } from "@/components/shell/page-header";
import { NOW } from "@/lib/clock";
import { controlFor, currentPeriod, getAgent, getCurrentUser, getCustomer, getDecision, getDecisionTimeline, getPolicyHeader, getUser, getWorkspace, listAuditPeriods, listUsers } from "@/lib/data";
import { formatCount, formatLongDate, formatMoney, formatPeriod, formatTime, SHORT_MONEY } from "@/lib/format";
import { savePdf, type PdfDoc } from "@/lib/pdf";
import { auditReportDoc } from "./report-pdf";
import { openAuditItems, periodRecords } from "@/lib/audit-status";
import { TODAY } from "@/lib/clock";
import { DateRangePicker, formatRange, type DateRange } from "@/components/ui/date-picker";
import type { Scope } from "@/lib/data";

const lastDay = (period: string) => {
  const [y, m] = period.split("-").map(Number);
  return new Date(Date.UTC(y!, m!, 0)).toISOString().slice(0, 10);
};
import { useAppState, useIdentity } from "@/lib/store";
import { useLive } from "@/components/live/live-provider";
import { LiveAudits } from "./live-audits";
import type { Commitment, CustomerCheck, Reconciliation } from "@/lib/types";
import { ChecksTable, CommitmentsTable, DataAccessTable, MoneyTable, ResultChip, checkLabels, ruleLabels } from "./tables";

type Explaining = { id: string; label: string } | null;

export function AuditsView() {
  const { workspaceMode } = useAppState();
  if (useLive()) return <LiveAudits />;
  // A brand new workspace has nothing to audit yet (ADDENDUM-02 C4).
  if (workspaceMode === "new")
    return (
      <>
        <PageHeader title="Audits" count={formatPeriod(currentPeriod())} />
        <InlineState
          title="Your first audit starts with your agent's first action."
          description="Warg matches every payment to the system that made it and checks every customer message against your customer checks. October's numbers appear here as soon as your support agent acts."
          action={
            <Button asChild>
              <Link href="/settings/integrations">Connect Stripe and Shopify</Link>
            </Button>
          }
          className="h-full"
        />
      </>
    );
  return <AuditsWorkspace />;
}

function AuditsWorkspace() {
  const params = useSearchParams();
  const router = useRouter();
  const me = getCurrentUser();
  const { resolutions, resolve, assignments, assign, signedOff } = useAppState();
  const ident = useIdentity();
  const [tab, setTab] = useState(params.get("tab") ?? "money");
  const [rec, setRec] = useState<Reconciliation | null>(null);
  const [check, setCheck] = useState<CustomerCheck | null>(null);
  const [explaining, setExplaining] = useState<Explaining>(null);
  const [note, setNote] = useState("");
  const [commitFilter, setCommitFilter] = useState<Commitment["status"] | "all">("all");
  const [unlinkedOnly, setUnlinkedOnly] = useState(false);

  const current = currentPeriod();
  const periods = listAuditPeriods();
  const [view, setView] = useState<"this_month" | "last_month" | "last_3" | "custom">("this_month");
  const [custom, setCustom] = useState<DateRange>({ start: `${current}-01`, end: TODAY });
  const [rangeOpen, setRangeOpen] = useState(false);
  const p = periods.find((x) => x.period === (view === "last_month" ? periods[1]!.period : current))!;
  const scope: Scope =
    view === "this_month" || view === "last_month" ? { period: p.period } : view === "last_3" ? { from: `${periods[2]!.period}-01`, to: TODAY } : { from: custom.start, to: custom.end };
  const isMonth = !!scope.period;
  const periodLabel = isMonth ? formatPeriod(p.period) : formatRange({ start: scope.from!, end: scope.to! });
  // Counted after this viewer's explanations are applied, so explained items leave the exception counts everywhere.
  const { recs, checks, commitments, access, sum } = periodRecords(scope, resolutions);
  const open = {
    money: recs.filter((r) => r.status === "exception"),
    flags: checks.filter((c) => c.result === "flagged"),
    overdue: commitments.filter((c) => c.status === "overdue"),
    total: sum.openItems,
  };
  const signed = isMonth ? signedOff[p.period] ?? p.signedOff : undefined;
  const canSignOff = isMonth && p.period === current;

  const startExplain = (id: string, label: string) => {
    setNote("");
    setExplaining({ id, label });
  };

  const firstOpen = () => {
    if (open.money[0]) {
      setTab("money");
      setRec(open.money[0]);
    } else if (open.flags[0]) {
      setTab("customer");
      setCheck(open.flags[0]);
    } else if (open.overdue[0]) setTab("commitments");
  };

  const exportReport = async () => {
    if (await savePdf(auditReportDoc(p.period, resolutions, signedOff[p.period] ?? p.signedOff, ident.company), `warg-audit-${p.period}.pdf`))
      toast("Export ready.", { body: `The ${periodLabel} report is in Downloads.` });
  };

  return (
    <>
      <PageHeader
        title="Audits"
        count={periodLabel}
        actions={
          <>
            <Select
              aria-label="Period"
              size="sm"
              shape="pill"
              className="w-40"
              value={view}
              onValueChange={(v) => {
                setView(v as typeof view);
                // Open the calendar after the select has closed and returned focus, or it closes at once.
                if (v === "custom") window.setTimeout(() => setRangeOpen(true), 250);
              }}
              options={[
                { value: "this_month", label: "This month" },
                { value: "last_month", label: "Last month" },
                { value: "last_3", label: "Last 3 months" },
                { value: "custom", label: "Custom range" },
              ]}
            />
            {view === "custom" && (
              <div className="w-60">
                <DateRangePicker
                  value={custom}
                  onChange={setCustom}
                  open={rangeOpen}
                  onOpenChange={setRangeOpen}
                  min={`${periods[periods.length - 1]!.period}-01`}
                  max={TODAY}
                  presets={periods.map((x) => ({ label: formatPeriod(x.period), range: { start: `${x.period}-01`, end: x.period === current ? TODAY : lastDay(x.period) } }))}
                />
              </div>
            )}
            <Button icon={<Download />} onClick={exportReport}>
              Export report
            </Button>
          </>
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div data-tour="audit-status">
        {signed ? (
          <Banner tone="approved" bleed>
            {periodLabel} is signed off by {getUser(signed.by)?.name}. Any later change is recorded as an amendment.
          </Banner>
        ) : open.total > 0 ? (
          <Banner tone="rejected" bleed role="status" actions={<TextButton onClick={firstOpen}>Review</TextButton>}>
            {open.total} {open.total === 1 ? "item needs" : "items need"} review {canSignOff ? `before ${periodLabel} can be signed off` : `in ${periodLabel}`}: {open.money.length} money {open.money.length === 1 ? "exception" : "exceptions"}, {open.flags.length} customer {open.flags.length === 1 ? "flag" : "flags"}, {open.overdue.length} overdue {open.overdue.length === 1 ? "commitment" : "commitments"}.
          </Banner>
        ) : (
          <Banner tone="approved" bleed role="status" actions={canSignOff ? <Button variant="primary" size="sm" onClick={() => router.push(`/audits/reports/${p.period}`)}>Sign off</Button> : undefined}>
            {canSignOff ? `${periodLabel} is ready to sign off. Every exception is explained.` : `Every exception in ${periodLabel} is explained.`}
          </Banner>
        )}
        </div>
        <div className="grid grid-cols-3 gap-4 bg-sunken px-8 py-6 max-xl:grid-cols-1 max-md:px-4">
          <MetricCard stack label="Money" icon={<CircleDollarSign />} help="Every action that moved money, matched against the system that moved it." value={sum.money.moved} format={SHORT_MONEY} exact={formatMoney(sum.money.moved)} detail={<>moved by agents in <b>{formatCount(sum.money.actions)}</b> actions</>}>
            <MetricCard nested label="Matched" value={sum.money.matched} />
            <MetricCard nested dotClassName="bg-rejected-solid" label="Exceptions" value={sum.money.exceptions} />
            <MetricCard nested label="Explained" value={sum.money.explained} />
            <MetricCard nested label="Pending" value={sum.money.pending} />
          </MetricCard>
          <MetricCard stack label="Customers" icon={<MessageSquareWarning />} help="Every customer-facing action and message, checked against your customer checks." value={sum.customers.checked} detail="actions checked">
            <MetricCard nested label="Passed" value={sum.customers.passed} />
            <MetricCard nested dotClassName="bg-rejected-solid" label="Flagged" value={sum.customers.flagged} />
            <MetricCard nested label="Explained" value={sum.customers.explained} />
            <MetricCard nested label="Pending" value={sum.customers.pending} />
          </MetricCard>
          <MetricCard stack label="Commitments" icon={<Handshake />} help="Promises agents made to customers this month." value={sum.commitments.open} detail="open">
            <MetricCard nested label="Kept on time" value={sum.commitments.kept} />
            <MetricCard nested dotClassName="bg-waiting-solid" label="Overdue" value={sum.commitments.overdue} />
            <MetricCard nested label="Broken" value={sum.commitments.broken} />
          </MetricCard>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList data-tour="audit-tabs" className="px-8 max-md:px-4">
            <TabsTrigger value="money" count={sum.money.exceptions || undefined}>
              Money
            </TabsTrigger>
            <TabsTrigger value="customer" count={sum.customers.flagged || undefined}>
              Customer service
            </TabsTrigger>
            <TabsTrigger value="commitments" count={sum.commitments.overdue || undefined}>
              Commitments
            </TabsTrigger>
            <TabsTrigger value="data">Data access</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
          </TabsList>
          <TabsContent value="money" className="pb-8">
            <MoneyTable rows={recs} onOpen={setRec} grouped />
          </TabsContent>
          <TabsContent value="customer" className="pb-8">
            <ChecksTable rows={checks} onOpen={setCheck} grouped />
          </TabsContent>
          <TabsContent value="commitments" className="pb-8">
            <Toolbar className="border-b-0">
              {(["all", "open", "overdue", "kept", "broken"] as const).map((s) => (
                <FilterPill key={s} pressed={commitFilter === s} onClick={() => setCommitFilter(s)}>
                  {s === "all" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
                </FilterPill>
              ))}
              {open.overdue[0] && (
                <Button className="ml-auto" onClick={() => startExplain(open.overdue[0]!.id, `${open.overdue[0]!.text} for ${getCustomer(open.overdue[0]!.customerId)?.name}`)}>
                  Mark overdue as explained
                </Button>
              )}
            </Toolbar>
            <CommitmentsTable rows={commitments.filter((c) => commitFilter === "all" || c.status === commitFilter)} />
          </TabsContent>
          <TabsContent value="data" className="pb-8">
            <Toolbar className="border-b-0">
              <FilterPill pressed={unlinkedOnly} onClick={() => setUnlinkedOnly(!unlinkedOnly)}>
                No linked action
              </FilterPill>
            </Toolbar>
            <DataAccessTable rows={access.filter((a) => !unlinkedOnly || !a.linkedDecisionId)} />
          </TabsContent>
          <TabsContent value="reports" className="pb-8">
            <ReportsTable />
          </TabsContent>
        </Tabs>
      </div>

      {/* Reconciliation drawer */}
      <Drawer open={!!rec} onOpenChange={(o) => !o && setRec(null)}>
        <DrawerContent>
          {rec && <ReconciliationPanel rec={recs.find((r) => r.id === rec.id) ?? rec} assignedTo={assignments[rec.id]} onAssign={(u) => { assign(rec.id, u); toast("Assigned.", { body: `${getUser(u)?.name} will review it.` }); }} onExplain={() => startExplain(rec.id, `${checkLabels[rec.check]}: ${getDecision(rec.decisionId)?.action.summary ?? "this payment"}`)} />}
        </DrawerContent>
      </Drawer>

      {/* Customer check sheet */}
      <Sheet open={!!check} onOpenChange={(o) => !o && setCheck(null)}>
        <SheetContent>
          {check && (
            <>
              <SheetHeader title={ruleLabels[check.rule]} description={check.summary} />
              <SheetBody className="flex flex-col gap-5">
                <div className="flex items-center gap-2">
                  <ResultChip value={checks.find((c) => c.id === check.id)?.result ?? check.result} />
                  <span className="text-small text-ink-secondary">
                    {getAgent(check.agentId)?.name} with {getCustomer(check.customerId)?.name}
                  </span>
                </div>
                <p className="text-body text-ink">{check.summary}</p>
                {check.evidence.text && (
                  <section>
                    <h3 className="mb-2 text-label text-ink-secondary">{check.evidence.kind === "message" ? "The exact message" : "The action"}</h3>
                    <blockquote className="rounded-card border border-border bg-section px-4 py-3 text-body text-ink">
                      {check.evidence.highlight && check.evidence.text.includes(check.evidence.highlight) ? (
                        <>
                          {check.evidence.text.split(check.evidence.highlight)[0]}
                          <Highlight>{check.evidence.highlight}</Highlight>
                          {check.evidence.text.split(check.evidence.highlight)[1]}
                        </>
                      ) : (
                        check.evidence.text
                      )}
                    </blockquote>
                    <p className="mt-2 font-mono text-label text-ink-secondary">{check.evidence.ref}</p>
                  </section>
                )}
                <FieldRows bordered>
                  <FieldRow label="Rule checked">
                    <Link href={check.rule === "required_disclosure" ? "/policies/pol_return_terms" : "/policies/pol_delivery_dates"} className="underline decoration-1 underline-offset-3 hover:decoration-accent">
                      {ruleLabels[check.rule]}
                    </Link>
                  </FieldRow>
                  {check.explanation && <FieldRow label="Explanation">{check.explanation.note}</FieldRow>}
                  {resolutions[check.id] && <FieldRow label="Explanation">{resolutions[check.id]!.note}</FieldRow>}
                </FieldRows>
              </SheetBody>
              <SheetFooter>
                <Button icon={<UserRound />} onClick={() => router.push(`/customers/${check.customerId}`)}>
                  Open customer
                </Button>
                {check.result === "flagged" && !resolutions[check.id] && (
                  <Button variant="primary" onClick={() => startExplain(check.id, `${ruleLabels[check.rule]} for ${getCustomer(check.customerId)?.name}`)}>
                    Mark as explained
                  </Button>
                )}
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={!!explaining} onOpenChange={(o) => !o && setExplaining(null)}>
        <DialogContent width={504}>
          <DialogHeader title="Mark as explained" />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!explaining || !note.trim()) return;
              resolve(explaining.id, { note: note.trim(), by: me.id, at: NOW.toISOString() });
              const remaining = openAuditItems({ ...resolutions, [explaining.id]: { note, by: me.id, at: "" } }).total;
              toast("Explained.", { body: remaining ? `${remaining} ${remaining === 1 ? "item" : "items"} left before sign-off.` : `${periodLabel} is ready to sign off.` });
              setExplaining(null);
            }}
          >
            <DialogBody className="flex flex-col gap-3">
              <p className="text-body text-ink-secondary">{explaining?.label}</p>
              <Field label="Note" help="Required. It goes in the report next to this item.">
                {(f) => <Textarea id={f.id} autoFocus aria-describedby={f.describedBy} value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} placeholder="What happened and why it is acceptable" />}
              </Field>
            </DialogBody>
            <DialogFooter>
              <Button size="footer" onClick={() => setExplaining(null)}>
                Cancel
              </Button>
              <Button type="submit" size="footer" variant="primary" disabled={!note.trim()}>
                Mark as explained
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ReconciliationPanel({ rec, assignedTo, onAssign, onExplain }: { rec: Reconciliation; assignedTo?: string; onAssign: (u: string) => void; onExplain: () => void }) {
  const dec = getDecision(rec.decisionId);
  const [tab, setTab] = useState("reconciliation");
  const { controlMap } = useAppState();
  const control = controlFor(rec.check, controlMap);
  return (
    <>
      <DrawerHeader title="Money check" description={dec?.action.summary} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="px-6 pb-5 pt-6">
          <h2 className="text-title font-semibold text-ink">{dec?.action.summary}</h2>
          <div className="mt-1.5 flex items-center gap-2.5 text-small text-ink-secondary">
            <span className="font-mono text-label">{rec.decisionId}</span>
            <ResultChip value={rec.status} />
            {dec && <StatusChip status={dec.status} />}
          </div>
        </div>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="px-6">
            <TabsTrigger value="reconciliation">Reconciliation</TabsTrigger>
            <TabsTrigger value="overview">Overview</TabsTrigger>
          </TabsList>
          <TabsContent value="reconciliation" className="flex flex-col gap-5 px-6 py-6">
            <p className="text-body text-ink">
              {rec.check === "matched" ? `${rec.system} matches what Warg approved.` : `${checkLabels[rec.check]}. ${rec.system} does not match what Warg approved.`}
            </p>
            <FieldCompare
              leftTitle="Warg"
              rightTitle={rec.system}
              rows={[
                { label: "Amount", left: formatMoney(rec.wargAmount), right: rec.systemAmount != null ? formatMoney(rec.systemAmount) : "Pending", mismatch: rec.check === "amount_differs" || rec.check === "executed_twice" },
                { label: "Recipient", left: rec.wargRecipient ?? "", right: rec.systemRecipient ?? "", mismatch: rec.check === "recipient_differs" },
                { label: "Approval", left: dec?.decidedBy?.kind === "user" ? getUser(dec.decidedBy.userId)?.name : "Policy", right: rec.check === "no_valid_approval" ? "No approval on record" : "Matches", mismatch: rec.check === "no_valid_approval" },
                { label: "Executed", left: "Once", right: rec.check === "executed_twice" ? "Twice" : "Once", mismatch: rec.check === "executed_twice" },
                { label: "Reference", left: rec.decisionId, right: rec.systemRef },
              ]}
            />
            {rec.explanation && (
              <FieldRows bordered>
                <FieldRow label="Explained by">{getUser(rec.explanation.by)?.name}</FieldRow>
                <FieldRow label="Note">{rec.explanation.note}</FieldRow>
              </FieldRows>
            )}
            {control && (
              <p className="text-small text-ink-secondary">
                Satisfies control <span className="font-mono text-label text-ink">{control.id}</span>, {control.name.charAt(0).toLowerCase() + control.name.slice(1)}.
              </p>
            )}
            {rec.check !== "matched" && dec && (
              <div>
                <Button icon={<FileText />} onClick={() => downloadEvidencePack(rec, control)}>
                  Download evidence pack
                </Button>
              </div>
            )}
            {rec.status === "exception" && (
              <div className="flex flex-col gap-4">
                <Field label="Assign">
                  {(f) => (
                    <Combobox
                      id={f.id}
                      value={assignedTo}
                      onValueChange={onAssign}
                      placeholder="Choose a person"
                      searchPlaceholder="Search people"
                      options={listUsers().map((u) => ({ value: u.id, label: u.name, description: u.title, leading: <Avatar name={u.name} size={20} /> }))}
                    />
                  )}
                </Field>
                <div>
                  <Button variant="primary" onClick={onExplain}>
                    Mark as explained
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>
          <TabsContent value="overview" className="px-6 py-6">
            <FieldRows bordered>
              <FieldRow label="Customer">{getCustomer(rec.customerId ?? "")?.name ?? "None"}</FieldRow>
              <FieldRow label="Agent">{getAgent(dec?.action.agentId ?? "")?.name}</FieldRow>
              <FieldRow label="Reason">{dec?.reason}</FieldRow>
              <FieldRow label="Record">
                <Link href={`/decisions?record=${rec.decisionId}`} className="underline decoration-1 underline-offset-3">
                  Open in Decisions
                </Link>
              </FieldRow>
            </FieldRows>
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}

function ReportsTable() {
  const { signedOff, resolutions } = useAppState();
  const router = useRouter();
  return (
    <table className="w-full border-separate border-spacing-0 text-body">
      <thead>
        <tr className="h-8 text-label text-ink-secondary">
          {["Period", "Money moved", "Customer actions checked", "Exceptions resolved", "Signed off by", ""].map((h, i) => (
            <th key={i} className="border-b border-border px-4 text-left font-normal first:pl-8 last:pr-8">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {listAuditPeriods().map((p) => {
          const s = signedOff[p.period] ?? p.signedOff;
          return (
            <tr key={p.period} tabIndex={0} onClick={() => router.push(`/audits/reports/${p.period}`)} onKeyDown={(e) => e.key === "Enter" && router.push(`/audits/reports/${p.period}`)} className="h-12 cursor-pointer outline-none hover:bg-hover focus-visible:bg-selected">
              <td className="border-b border-border pl-8">
                <span className="flex items-center gap-2.5">
                  <FileText className="size-4 text-ink-secondary" aria-hidden />
                  {formatPeriod(p.period)}
                </span>
              </td>
              <td className="tabular border-b border-border px-4">{formatMoney(p.moneyMoved)}</td>
              <td className="tabular border-b border-border px-4">{formatCount(p.customerActionsChecked)}</td>
              <td className="tabular border-b border-border px-4">{p.resolvedItems}</td>
              <td className="border-b border-border px-4">
                {s ? (
                  <span className="flex items-center gap-2">
                    <Avatar name={getUser(s.by)?.name ?? ""} size={20} />
                    {getUser(s.by)?.name}
                  </span>
                ) : (
                  <span className="text-ink-secondary">Not signed off</span>
                )}
              </td>
              <td className="w-14 border-b border-border pr-8" onClick={(e) => e.stopPropagation()}>
                <Menu>
                  <MenuTrigger asChild>
                    <IconButton label={`More actions for ${formatPeriod(p.period)}`}>
                      <MoreHorizontal />
                    </IconButton>
                  </MenuTrigger>
                  <MenuContent align="end">
                    <MenuItem
                      icon={<Download />}
                      onSelect={async () => {
                        if (await savePdf(auditReportDoc(p.period, resolutions, s), `warg-audit-${p.period}.pdf`))
                          toast("Export ready.", { body: `The ${formatPeriod(p.period)} report is in Downloads.` });
                      }}
                    >
                      Download PDF
                    </MenuItem>
                  </MenuContent>
                </Menu>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** One PDF per exception: the decision, its approval chain, the policy version, the system record, and the resolution (ADDENDUM-02 B4.30). */
async function downloadEvidencePack(rec: Reconciliation, control?: { id: string; name: string }) {
  const dec = getDecision(rec.decisionId)!;
  const chain = getDecisionTimeline(dec).map((e) => {
    const who = e.actor.kind === "user" ? getUser(e.actor.userId)?.name : e.actor.kind === "agent" ? getAgent(e.actor.agentId)?.name : e.actor.kind === "policy" ? `${getPolicyHeader(e.actor.policyId)?.name}, version ${e.actor.version}` : e.actor.name;
    const kind = e.subtype ?? e.type;
    const what = ({ proposed: "proposed the action", routed: "sent it for approval", authority: "checked who may approve it", decided: "decided", executed: "carried it out", outcome: "recorded the outcome" } as Record<string, string>)[kind] ?? kind.replace(/_/g, " ");
    return { label: `${formatLongDate(e.at)}, ${formatTime(e.at)}`, value: `${who}: ${what}` };
  });
  const doc: PdfDoc = {
    kind: "Evidence pack",
    title: `${checkLabels[rec.check]}: ${dec.action.summary}`,
    meta: [getWorkspace().name, `Generated ${formatLongDate(NOW.toISOString())} at ${formatTime(NOW.toISOString())}`],
    figures: [
      { value: formatMoney(rec.wargAmount), label: "approved by Warg" },
      { value: rec.systemAmount != null ? formatMoney(rec.systemAmount) : "Pending", label: `paid by ${rec.system}` },
      { value: rec.explanation ? "Explained" : "Open", label: "status" },
    ],
    sections: [
      {
        heading: "The decision",
        rows: [
          { label: "Action", value: dec.action.summary },
          { label: "Agent", value: getAgent(dec.action.agentId)?.name ?? "" },
          { label: "Status", value: dec.status.replace(/_/g, " ").replace(/^./, (x) => x.toUpperCase()) },
          ...(dec.reason ? [{ label: "Reason", value: dec.reason }] : []),
          { label: "Record", value: dec.id, tone: "muted" as const },
        ],
      },
      { heading: "Approval chain", rows: chain },
      { heading: "Policy in force", rows: [{ label: "Policy", value: `${getPolicyHeader(dec.policyId)?.name ?? ""}, version ${dec.policyVersion}` }] },
      {
        heading: `System record, ${rec.system}`,
        rows: [
          { label: "Reference", value: rec.systemRef, tone: "muted" },
          { label: "Warg amount", value: formatMoney(rec.wargAmount) },
          { label: `${rec.system} amount`, value: rec.systemAmount != null ? formatMoney(rec.systemAmount) : "Pending", tone: rec.systemAmount != null && Math.abs(rec.systemAmount - rec.wargAmount) > 0.001 ? "open" : "ink" },
          { label: "Recipient", value: `${rec.wargRecipient ?? ""}${rec.systemRecipient && rec.systemRecipient !== rec.wargRecipient ? `, ${rec.system} shows ${rec.systemRecipient}` : ""}` },
          ...(control ? [{ label: "Control", value: `${control.id}, ${control.name}`, tone: "muted" as const }] : []),
        ],
      },
      {
        heading: "Resolution",
        rows: [
          rec.explanation
            ? { label: `Explained by ${getUser(rec.explanation.by)?.name ?? ""}`, value: `${formatLongDate(rec.explanation.at)}: ${rec.explanation.note}`, tone: "done" }
            : { label: "Status", value: "Open. No explanation yet.", tone: "open" },
          { label: "Record hash", value: dec.hash, tone: "muted" },
        ],
      },
    ],
  };
  if (await savePdf(doc, `warg-evidence-${dec.id}.pdf`))
    toast("Evidence pack ready.", { body: `warg-evidence-${dec.id}.pdf is in Downloads.` });
}
