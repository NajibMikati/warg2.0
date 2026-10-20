import { Ban, CheckCircle2, CircleCheck, Clock, GitBranch, Lock, ShieldCheck, TrendingUp, Zap } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { WargMark } from "@/components/brand/warg-mark";
import { vendorRule } from "@/components/brand/vendor-rule";
import { ActorAvatar } from "@/components/shell/actor";
import { AgentAvatar, Avatar, Badge, Kbd, LineChart } from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  auditSummary,
  currentPeriod,
  getAgent,
  getAgentStats,
  getCustomer,
  getCustomerTimeline,
  getDecision,
  getActionType,
  getLimitChanges,
  getLimitRows,
  getLimitSuggestion,
  getPolicy,
  getWeeklyAutonomy,
  listReconciliations,
  listWaitingActions,
  policyImpact,
  queueMarkers,
  queueTitle,
} from "@/lib/data";
import { formatCount, formatMoney, formatMoneyShort, formatPercent, formatShortDate, formatTime, waitedFor } from "@/lib/format";

/**
 * The onboarding carousel's visuals: one product window per slide, built from the product's own data and parts at
 * its real sizes. Every window has the same width and anchor and runs off the bottom of the panel; one accent card
 * sits over its top right corner. Mockups render in light mode in both themes.
 */

function Window({ icon, title, meta, children }: { icon: React.ReactNode; title: string; meta?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="min-h-160 w-full overflow-hidden rounded-dialog border border-border bg-panel text-ink shadow-dialog">
      <div className="flex h-12 items-center gap-2.5 border-b border-border px-5">
        <span className="flex text-ink-secondary [&_svg]:size-4">{icon}</span>
        <span className="text-heading font-medium">{title}</span>
        {meta && (
          <>
            <span aria-hidden className="h-4 w-px bg-border" />
            <span className="text-heading text-ink-secondary">{meta}</span>
          </>
        )}
      </div>
      {children}
    </div>
  );
}

/** Delay for an entrance, so each slide plays its story in order. */
const d = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

/** The one card that sits over the window's top right corner. It arrives last, as the slide's conclusion. */
function Accent({ children, className, delay = 1200 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <div style={d(delay)} className={cn("v-pop absolute -top-1 right-8 z-10 flex items-center gap-3 rounded-card border border-border bg-panel px-4 py-3 text-ink shadow-dialog", className)}>
      {children}
    </div>
  );
}

/** The slide's visible area: the window starts under the headline and runs off the bottom. */
function Stage({ children, bar }: { children: React.ReactNode; bar?: React.ReactNode }) {
  return (
    <div className="relative h-full w-full overflow-hidden pt-12">
      {children}
      {bar && (
        <div style={d(620)} className="v-rise absolute inset-x-0 bottom-6 z-10 flex justify-center">
          {bar}
        </div>
      )}
    </div>
  );
}

const vendorName = (id?: string) => (id === "decagon" ? "Decagon" : id === "sierra" ? "Sierra" : undefined);

// ---------------------------------------------------------------- 1. Approvals

export function ApprovalsVignette() {
  const waiting = listWaitingActions();
  const queue = waiting
    .filter((a) => a.amount != null)
    .sort((a, b) => (a.id === "act_8NC3T" ? -1 : b.id === "act_8NC3T" ? 1 : 0))
    .slice(0, 6);
  return (
    <Stage
      bar={
        <div className="flex items-center gap-1 rounded-full border border-border bg-panel p-1 text-ink shadow-bar">
          <span className="flex h-9 items-center gap-2 rounded-full border border-border px-4 text-body">
            Ask <Kbd>Q</Kbd>
          </span>
          <span className="flex h-9 items-center gap-2 rounded-full border border-border px-4 text-body">
            Reject <Kbd>R</Kbd>
          </span>
          <span style={d(1180)} className="v-press flex h-9 items-center gap-2 rounded-full bg-primary px-4 text-body font-medium text-primary-ink">
            Approve <Kbd tone="on-primary">A</Kbd>
          </span>
        </div>
      }
    >
      <Accent className="border-approved-border" delay={1420}>
        <CheckCircle2 className="size-5 text-approved-solid" aria-hidden />
        <div>
          <p className="text-body font-medium">Approved.</p>
          <p className="text-small text-ink-secondary">Refund to Grace Liu is on its way.</p>
        </div>
      </Accent>
      <Window icon={<Clock />} title="Approvals" meta={`${waiting.length} waiting`}>
        <div className="relative">
        <ul className="flex flex-col gap-1 p-3">
          {queue.map((a, i) => {
            const agent = getAgent(a.agentId);
            const marker = queueMarkers(a).find((m) => m.kind !== "times_out");
            return (
              <li key={a.id} style={d(140 + i * 60)} className={cn("v-in flex items-center gap-3 rounded-card border px-3 py-3", i === 0 ? "border-border-strong bg-section" : "border-transparent")}>
                <AgentAvatar id={a.agentId} name={agent?.name ?? ""} size={32} vendor={vendorName(agent?.vendorId)} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-3">
                    <span className="min-w-0 flex-1 truncate text-body">{queueTitle(a)}</span>
                    <span className="tabular text-body font-medium">{formatMoney(a.amount!)}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-small text-ink-secondary">
                    <span>
                      {agent?.name}, {waitedFor(a.requestedAt)}
                    </span>
                    {marker && <span className={cn("rounded-tiny px-1.5 text-label", marker.kind === "new_customer" ? "bg-accent-soft text-accent" : "bg-waiting-tint text-waiting")}>{marker.label}</span>}
                  </div>
                </div>
                {i === 0 && (
                  <span className="relative size-5 shrink-0">
                    <span className="absolute inset-0 rounded-full border border-border-control" />
                    <span style={d(1300)} className="v-fill absolute inset-0 flex items-center justify-center rounded-full bg-approved-solid text-on-solid">
                      <CircleCheck className="size-3" aria-hidden />
                    </span>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        </div>
      </Window>
    </Stage>
  );
}

// ---------------------------------------------------------------- 2. Customers

export function CustomersVignette() {
  const c = getCustomer("cus_7HX2Q")!;
  const events = [...getCustomerTimeline(c.id)].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 10);
  return (
    <Stage>
      <Accent delay={1150}>
        <div className="flex items-center gap-1.5">
          <BrandLogo name="Decagon" size={24} />
          <BrandLogo name="Sierra" size={24} />
        </div>
        <div>
          <p className="text-body font-medium">Two vendors, one story</p>
          <p className="text-small text-ink-secondary">Every agent on one timeline</p>
        </div>
      </Accent>
      <Window icon={<Avatar name={c.name} size={20} />} title={c.name} meta={`Customer since ${new Date(c.since).getFullYear()}`}>
        <div style={d(140)} className="v-in border-b border-waiting-border bg-waiting-tint px-5 py-3 text-body">
          1 promise is overdue: ship replacement was due Fri, Oct 16.
        </div>
        <div style={d(220)} className="v-in grid grid-cols-3 divide-x divide-border border-b border-border">
          {[
            ["Net money", formatMoney(c.moneyToCustomer.lifetime)],
            ["Open promises", String(c.openCommitments)],
            ["Agents", `${c.agentIds.length}, from 2 vendors`],
          ].map(([k, v]) => (
            <div key={k} className="px-5 py-3">
              <p className="text-label text-ink-secondary">{k}</p>
              <p className="tabular mt-0.5 text-body font-medium">{v}</p>
            </div>
          ))}
        </div>
        <ol className="flex flex-col gap-4 px-5 py-5">
          {events.map((e, i) => (
            <li key={e.id} style={d(320 + i * 70)} className="v-in relative flex gap-3 pl-3">
              <span aria-hidden className={cn("absolute inset-y-0.5 left-0 w-0.5 rounded-full", e.actor.kind === "agent" ? vendorRule[getAgent(e.actor.agentId)?.vendorId ?? ""] : "bg-border")} />
              <ActorAvatar actor={e.actor} size={24} />
              <p className="min-w-0 flex-1 text-body text-ink">
                {e.text}{" "}
                <time className="text-small text-ink-secondary">
                  {formatShortDate(e.at)}, {formatTime(e.at)}
                </time>
              </p>
            </li>
          ))}
        </ol>
      </Window>
    </Stage>
  );
}

// ---------------------------------------------------------------- 3. Audits

export function AuditsVignette() {
  const period = currentPeriod();
  const s = auditSummary(period);
  const recs = listReconciliations({ period });
  const groups = [
    { label: "Exceptions", tone: "bg-rejected-tint text-rejected", rows: recs.filter((r) => r.status === "exception").slice(0, 4), count: s.money.exceptions },
    { label: "Pending", tone: "bg-section text-ink-secondary", rows: recs.filter((r) => r.status === "pending").slice(0, 2), count: s.money.pending },
    { label: "Matched", tone: "bg-approved-tint text-approved", rows: recs.filter((r) => r.status === "matched").slice(0, 4), count: s.money.matched },
  ];
  return (
    <Stage>
      <Accent className="border-approved-border bg-approved-tint" delay={1250}>
        <Avatar name="Priya Raman" size={32} />
        <div>
          <p className="text-body font-medium">September 2026 signed off</p>
          <p className="text-small text-ink-secondary">Prepared by Leah Novak, signed by Priya Raman</p>
        </div>
        <Lock className="size-4 text-approved" aria-hidden />
      </Accent>
      <Window icon={<ShieldCheck />} title="Audits" meta="October 2026">
        <div className="grid grid-cols-3 gap-3 bg-sunken p-5">
          {[
            ["Money", formatMoneyShort(s.money.moved), `${formatCount(s.money.matched)} matched`],
            ["Customers", formatCount(s.customers.checked), "actions checked"],
            ["Commitments", formatCount(s.commitments.kept), "kept on time"],
          ].map(([k, v, sub], i) => (
            <div key={k} style={d(140 + i * 70)} className="v-in rounded-card border border-border bg-panel p-4">
              <p className="text-body font-medium">{k}</p>
              <p className="mt-1.5 text-metric">{v}</p>
              <p className="mt-0.5 text-small text-ink-secondary">{sub}</p>
            </div>
          ))}
        </div>
        {groups.map((g, gi) => (
          <div key={g.label} style={d(420 + gi * 180)} className="v-in">
            <div className={cn("flex h-9 items-center border-y border-border px-5 text-small", g.tone)}>
              {g.label} <span className="tabular ml-1.5 text-ink">{formatCount(g.count)}</span>
            </div>
            <ul>
              {g.rows.map((r) => {
                const d = getDecision(r.decisionId);
                return (
                  <li key={r.id} className="flex h-11 items-center gap-3 border-b border-border px-5 text-body last:border-b-0">
                    <span className="min-w-0 flex-1 truncate">{d?.action.summary}</span>
                    <span className="flex items-center gap-1.5 text-small text-ink-secondary">
                      <BrandLogo name={r.system} size={16} />
                      {r.system}
                    </span>
                    <Badge tone={r.status === "exception" ? "rejected" : r.status === "pending" ? "neutral" : "approved"}>{r.status === "exception" ? "Exception" : r.status === "pending" ? "Pending" : "Matched"}</Badge>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </Window>
    </Stage>
  );
}

// ---------------------------------------------------------------- 4. Learning

export function LearningVignette() {
  const weekly = getWeeklyAutonomy("agt_support");
  const stats = getAgentStats("agt_support");
  const sug = getLimitSuggestion("agt_support")!;
  const changes = getLimitChanges("agt_support");
  const idx = (iso: string) => Math.max(0, weekly.findLastIndex((w) => w.start <= new Date(iso).toISOString()));
  return (
    <Stage>
      <Accent delay={1500}>
        <span className="flex size-8 items-center justify-center rounded-full bg-accent-soft text-accent">
          <TrendingUp className="size-4" aria-hidden />
        </span>
        <div>
          <p className="text-body font-medium">Raise the refund limit to {formatMoney(sug.to.value)}?</p>
          <p className="text-small text-ink-secondary">
            {sug.evidence.approved} of {sug.evidence.total} approved without changes
          </p>
        </div>
      </Accent>
      <Window icon={<AgentAvatar id="agt_support" name="Support agent" size={20} />} title="Support agent" meta="Decagon">
        <div className="grid grid-cols-2 divide-x divide-border border-b border-border">
          <div className="px-5 py-4">
            <p className="text-label text-ink-secondary">Decided by policy, 30 days</p>
            <p className="mt-1 text-metric">{formatPercent(stats.actions ? stats.byPolicy / stats.actions : 0)}</p>
          </div>
          <div className="px-5 py-4">
            <p className="text-label text-ink-secondary">Actions, 30 days</p>
            <p className="mt-1 text-metric">{formatCount(stats.actions)}</p>
          </div>
        </div>
        <div className="px-5 pb-5 pt-4">
          <p className="mb-3 text-body font-medium">Autonomy, weekly</p>
          <LineChart
            preview
            animate
            label="Weekly autonomy"
            values={weekly.map((w) => w.value)}
            labels={weekly.map((w) => w.label)}
            min={0.3}
            max={0.8}
            height={200}
            markers={changes.map((c) => ({ index: idx(c.at), label: c.label, tone: c.tone, when: formatShortDate(c.at) }))}
          />
        </div>
        <div style={d(1100)} className="v-in border-t border-border px-5 py-4">
          <p className="mb-2 text-body font-medium">Limits</p>
          <ul className="flex flex-col gap-2">
            {getAgent("agt_support")!
              .limits.filter((l) => l.kind === "amount")
              .map((l) => {
                const r = getLimitRows("agt_support")[l.actionTypeId];
                return (
                  <li key={l.actionTypeId} className="flex h-12 items-center gap-4 rounded-card border border-border px-4 text-body">
                    <span className="min-w-0 flex-1">{getActionType(l.actionTypeId)?.label}</span>
                    <span className="tabular text-ink-secondary">{formatMoney(l.value)} automatic</span>
                    <span className="tabular w-28 whitespace-nowrap text-right">{formatCount(r?.decided ?? 0)} decided</span>
                  </li>
                );
              })}
          </ul>
        </div>
      </Window>
    </Stage>
  );
}

// ---------------------------------------------------------------- 5. Policies

export function PoliciesVignette() {
  const p = getPolicy("pol_refunds")!;
  const { would } = policyImpact(p, p.nodes);
  const steps = [
    { icon: Zap, label: "When", text: "A support agent proposes a refund" },
    { icon: GitBranch, label: "If", text: `Amount is over ${formatMoney(500)}` },
    { icon: CircleCheck, label: "Then", text: "Send to Support leads", outcome: true },
    { icon: GitBranch, label: "If", text: `Amount is over ${formatMoney(5000)}` },
    { icon: Ban, label: "Then", text: "Block", outcome: true },
  ];
  return (
    <Stage>
      <Accent delay={1250}>
        <div>
          <p className="text-body font-medium">
            Would decide {formatCount(would.automatic + would.safer)} of {formatCount(would.total)} on its own
          </p>
          <p className="text-small text-ink-secondary">Tested on the last 30 days, before you publish</p>
        </div>
      </Accent>
      <Window icon={<ShieldCheck />} title={p.name} meta={`Version ${p.publishedVersion}`}>
        <div style={d(140)} className="v-in border-b border-border px-5 py-5">
          <p className="text-label text-ink-secondary">The policy in one sentence</p>
          <p className="mt-2 rounded-card border border-border bg-section px-4 py-3 text-body">
            Refunds over {formatMoney(500)} need approval from Support leads. Refunds over {formatMoney(5000)} are blocked.
          </p>
        </div>
        <div className="dot-grid relative flex flex-col items-center bg-section px-5 py-8">
          {steps.map((s, i) => (
            <div key={`${s.label}${i}`} style={d(340 + i * 150)} className="v-in flex flex-col items-center">
              {i > 0 && <span aria-hidden className="h-6 w-px bg-border-strong" />}
              <div className={cn("flex items-center gap-3 border border-border bg-panel px-4", s.outcome ? "h-12 rounded-full" : "h-16 w-80 rounded-card")}>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-ink-secondary [&_svg]:size-4">
                  <s.icon aria-hidden />
                </span>
                <span>
                  {!s.outcome && <span className="block text-label text-ink-secondary">{s.label}</span>}
                  <span className="block text-body">{s.text}</span>
                </span>
              </div>
            </div>
          ))}
        </div>
      </Window>
    </Stage>
  );
}

// ---------------------------------------------------------------- 6. Slack

export function SlackVignette() {
  const a = listWaitingActions().find((x) => x.id === "act_8NC3T")!;
  return (
    <Stage>
      <Accent delay={1750}>
        <span className="flex size-8 items-center justify-center rounded-full bg-approved-tint text-approved">
          <ShieldCheck className="size-4" aria-hidden />
        </span>
        <div>
          <p className="text-body font-medium">On the record</p>
          <p className="text-small text-ink-secondary">With the reason, from Slack</p>
        </div>
      </Accent>
      <Window icon={<BrandLogo name="Slack" size={16} />} title="#approvals" meta="Fieldstone">
        <div className="flex flex-col gap-5 px-5 py-5">
          <div style={d(160)} className="v-in flex gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-control border border-border">
              <WargMark size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-body">
                <b className="font-semibold">Warg</b> <span className="text-small text-ink-secondary">1:52 PM</span>
              </p>
              <div className="mt-2 flex items-center gap-2.5 rounded-card border border-border bg-section px-4 py-3">
                <AgentAvatar id="agt_sales" name="Sales agent" size={24} />
                <span className="min-w-0 flex-1 truncate text-body">Give 12% discount to Harbor &amp; Pine Inns</span>
                <span className="flex items-center gap-1 text-small text-approved">
                  <CheckCircle2 className="size-3.5" aria-hidden />
                  Approved by Daniel Okafor
                </span>
              </div>
            </div>
          </div>
          <div style={d(480)} className="v-in flex gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-control border border-border">
              <WargMark size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-body">
                <b className="font-semibold">Warg</b> <span className="text-small text-ink-secondary">2:24 PM</span>
              </p>
              <div className="mt-2 rounded-card border border-border p-4">
                <div className="flex items-center gap-2.5">
                  <AgentAvatar id={a.agentId} name="Support agent" size={24} />
                  <span className="text-body font-medium">{a.summary}</span>
                </div>
                <p className="mt-2 text-small text-ink-secondary">{a.whyNeedsYou} Damage confirmed in four photos.</p>
                <div className="mt-3 flex h-9 items-center rounded-control border border-border-strong px-3 text-small text-ink-secondary">Add a reason</div>
                <div className="mt-3 flex gap-2">
                  <span className="flex h-8 items-center rounded-control bg-approved-solid px-3.5 text-small font-medium text-on-solid">Approve</span>
                  <span className="flex h-8 items-center rounded-control border border-border px-3.5 text-small">Reject</span>
                  <span className="flex h-8 items-center px-1 text-small text-ink-secondary underline decoration-1 underline-offset-3">Open in Warg</span>
                </div>
              </div>
            </div>
          </div>
          <div style={d(1050)} className="v-in ml-12 flex gap-3 border-l-2 border-border pl-4">
            <Avatar name="Maya Chen" size={28} />
            <div>
              <p className="text-body">
                <b className="font-semibold">Maya Chen</b> <span className="text-small text-ink-secondary">2:25 PM</span>
              </p>
              <p className="mt-0.5 text-body">Approved. Photos confirm the split seam, long-term customer.</p>
            </div>
          </div>
          <div style={d(1450)} className="v-in ml-12 flex gap-3 border-l-2 border-border pl-4">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-control border border-border">
              <WargMark size={13} />
            </span>
            <div>
              <p className="text-body">
                <b className="font-semibold">Warg</b> <span className="text-small text-ink-secondary">2:25 PM</span>
              </p>
              <p className="mt-0.5 text-body">Sent through Stripe. Recorded with Maya&apos;s reason as dec_8NC3T.</p>
            </div>
          </div>
        </div>
      </Window>
    </Stage>
  );
}
