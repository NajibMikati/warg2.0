import { Check, CheckCircle2, Clock, GitBranch, Lock, ShieldCheck, TrendingUp, Zap } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { WargMark } from "@/components/brand/warg-mark";
import { AgentAvatar, Avatar, Kbd } from "@/components/ui";
import { cn } from "@/lib/cn";
import { onboarding } from "@/lib/data";
import { formatMoney, formatMoneyShort } from "@/lib/format";

/**
 * The onboarding carousel's visuals. Each one is a small, composed vignette in the product's own surfaces:
 * one focused card and at most one accent card. Real words only where they carry the idea; everything else is a
 * quiet placeholder line, so the slide reads like the product without exposing it.
 */

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-dialog border border-border bg-panel text-ink shadow-dialog", className)}>{children}</div>;
}

/** A placeholder line of text. */
function Line({ w, className }: { w: string; className?: string }) {
  return <span aria-hidden className={cn("block h-2 rounded-full bg-border", w, className)} />;
}

const VENDOR_DOT: Record<string, string> = { decagon: "bg-vendor-decagon", sierra: "bg-vendor-sierra" };

export function ApprovalsVignette() {
  const s = onboarding.approvalsSlide;
  return (
    <div className="relative w-104">
      <Card className="p-5">
        <div className="flex items-center gap-3">
          <AgentAvatar id="agt_support" name="Support agent" size={32} vendor="Decagon" />
          <div className="min-w-0 flex-1">
            <p className="text-small text-ink-secondary">Support agent wants to</p>
            <p className="text-heading font-semibold">Refund {formatMoney(2000)}</p>
          </div>
          <span className="flex items-center gap-1 rounded-full bg-waiting-tint px-2 py-0.5 text-label text-waiting">
            <Clock className="size-3" aria-hidden />
            Over limit
          </span>
        </div>
        <ul className="mt-4 flex flex-col gap-2.5 border-t border-border pt-4">
          {["w-48", "w-56", "w-40"].map((w, i) => (
            <li key={w} className="flex items-center gap-2.5">
              <span className={cn("flex size-4 items-center justify-center rounded-full", i < 2 ? "bg-approved-tint text-approved" : "bg-waiting-tint text-waiting")}>
                {i < 2 ? <Check className="size-2.5" strokeWidth={3} aria-hidden /> : <span className="size-1.5 rounded-full bg-current" />}
              </span>
              <Line w={w} />
            </li>
          ))}
        </ul>
        <div className="mt-5 flex justify-end gap-1.5">
          <span className="flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-small">
            Reject <Kbd>R</Kbd>
          </span>
          <span className="flex h-8 items-center gap-1.5 rounded-full bg-primary px-3 text-small font-medium text-primary-ink">
            Approve <Kbd tone="on-primary">A</Kbd>
          </span>
        </div>
      </Card>
      <Card className="absolute -bottom-7 -right-8 flex items-center gap-2.5 border-approved-border px-4 py-3">
        <CheckCircle2 className="size-4 text-approved-solid" aria-hidden />
        <span className="text-small font-medium">{s.toast.title}</span>
        <span className="text-small text-ink-secondary">In 4 seconds</span>
      </Card>
    </div>
  );
}

export function CustomersVignette() {
  const events = [
    { vendor: "sierra", agent: "agt_phone", text: "Phone agent offered a goodwill payment", w: "w-24" },
    { vendor: "decagon", agent: "agt_support", text: "Support agent promised a replacement", w: "w-32" },
    { vendor: "decagon", agent: "agt_support", text: "Refund approved by Maya Chen", w: "w-20" },
  ];
  return (
    <div className="relative w-104">
      <Card className="overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-4">
          <Avatar name="Dana Whitfield" size={32} />
          <div className="min-w-0 flex-1">
            <p className="text-heading font-semibold">Dana Whitfield</p>
            <Line w="w-28" className="mt-1.5" />
          </div>
          <div className="flex -space-x-1">
            <BrandLogo name="Decagon" size={20} />
            <BrandLogo name="Sierra" size={20} />
          </div>
        </div>
        <div className="border-y border-waiting-border bg-waiting-tint px-5 py-2.5 text-small text-ink">1 promise is overdue</div>
        <ol className="flex flex-col gap-4 px-5 py-5">
          {events.map((e) => (
            <li key={e.text} className="relative flex items-start gap-3 pl-3">
              <span aria-hidden className={cn("absolute inset-y-0.5 left-0 w-0.5 rounded-full", VENDOR_DOT[e.vendor])} />
              <AgentAvatar id={e.agent} name={e.text} size={24} />
              <div className="min-w-0 flex-1">
                <p className="text-small text-ink">{e.text}</p>
                <Line w={e.w} className="mt-1.5" />
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}

export function AuditsVignette() {
  const s = onboarding.auditsSlide;
  const tiles = [
    { label: "Money", value: formatMoneyShort(s.money.moved), sub: "matched" },
    { label: "Customers", value: s.customers.checked.toLocaleString("en-US"), sub: "checked" },
    { label: "Exceptions", value: String(s.money.exceptions), sub: "explained", accent: true },
  ];
  return (
    <div className="relative w-104">
      <Card className="p-4">
        <div className="grid grid-cols-3 gap-2">
          {tiles.map((t) => (
            <div key={t.label} className="rounded-card border border-border p-3">
              <p className="text-label text-ink-secondary">{t.label}</p>
              <p className="text-metric mt-1">{t.value}</p>
              <p className={cn("mt-0.5 text-label", t.accent ? "text-approved" : "text-ink-secondary")}>{t.sub}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-col gap-2 px-1 pb-1">
          <Line w="w-full" />
          <Line w="w-4/5" />
          <Line w="w-3/5" />
        </div>
      </Card>
      <Card className="absolute -bottom-10 -right-6 flex items-center gap-3 border-approved-border bg-approved-tint px-4 py-3">
        <Avatar name={s.signedOff.by} size={28} />
        <div>
          <p className="text-small font-medium">{s.signedOff.period} signed off</p>
          <p className="text-label text-ink-secondary">Prepared and signed by two people</p>
        </div>
        <Lock className="size-4 text-approved" aria-hidden />
      </Card>
    </div>
  );
}

export function LearningVignette() {
  const s = onboarding.learningSlide;
  const W = 360;
  const H = 120;
  const min = 0.35;
  const max = 0.75;
  const pts = s.weeks.map((v, i) => [(i * W) / (s.weeks.length - 1), H - ((v - min) / (max - min)) * H] as const);
  const path = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const [mx, my] = pts[s.marker.week]!;
  return (
    <div className="relative w-104">
      <Card className="p-5">
        <div className="flex items-baseline justify-between">
          <p className="text-small text-ink-secondary">Decided by policy, weekly</p>
          <p className="text-metric">{Math.round(s.weeks[s.weeks.length - 1]! * 100)}%</p>
        </div>
        <svg viewBox={`-6 -6 ${W + 12} ${H + 12}`} className="mt-4 block h-auto w-full overflow-visible" aria-hidden>
          {[0, 0.5, 1].map((t) => (
            <line key={t} x1={0} x2={W} y1={t * H} y2={t * H} stroke="var(--border)" />
          ))}
          <line x1={mx} x2={mx} y1={0} y2={H} stroke="var(--accent)" strokeDasharray="3 3" />
          <path d={path} fill="none" stroke="var(--accent)" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={mx} cy={my} r={5} fill="var(--accent)" stroke="var(--bg-panel)" strokeWidth={2} />
          <circle cx={pts[pts.length - 1]![0]} cy={pts[pts.length - 1]![1]} r={4} fill="var(--accent)" />
        </svg>
      </Card>
      <Card className="absolute -bottom-8 -left-6 flex items-center gap-2.5 px-4 py-3">
        <TrendingUp className="size-4 text-accent" aria-hidden />
        <span className="text-small">
          Raise to <b className="font-medium">{formatMoney(s.suggestion.to)}</b>?
        </span>
        <span className="text-small text-ink-secondary">
          {s.suggestion.approved} of {s.suggestion.total} approved
        </span>
      </Card>
    </div>
  );
}

export function PoliciesVignette() {
  const nodes = [
    { icon: Zap, title: "When", text: "Support agent proposes a refund" },
    { icon: GitBranch, title: "If", text: `Amount is over ${formatMoney(500)}` },
    { icon: ShieldCheck, title: "Then", text: "Send to Support leads" },
  ];
  return (
    <div className="relative w-104">
      <Card className="p-5">
        <p className="text-label text-ink-secondary">In one sentence</p>
        <p className="mt-1.5 text-heading font-semibold">Refunds over {formatMoney(500)} need a support lead.</p>
        <div className="mt-5 flex flex-col items-start">
          {nodes.map((n, i) => (
            <div key={n.title} className="flex flex-col items-start">
              {i > 0 && <span aria-hidden className="ml-4 h-3 w-px bg-border-strong" />}
              <div className="flex items-center gap-3 rounded-card border border-border px-3 py-2">
                <span className="flex size-6 items-center justify-center rounded-control bg-sunken text-ink-secondary">
                  <n.icon className="size-3.5" aria-hidden />
                </span>
                <span className="text-label text-ink-secondary">{n.title}</span>
                <span className="text-small">{n.text}</span>
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card className="absolute -bottom-7 -right-6 px-4 py-3">
        <p className="text-small">
          Would decide <b className="font-medium">{onboarding.policiesSlide.impact.automatic}</b> actions on its own
        </p>
        <p className="text-label text-ink-secondary">Tested on last month, before you publish</p>
      </Card>
    </div>
  );
}

export function SlackVignette() {
  const s = onboarding.slackSlide;
  return (
    <div className="relative w-104">
      <Card className="p-5">
        <div className="flex items-center gap-2 text-small text-ink-secondary">
          <BrandLogo name="Slack" size={16} />
          <span className="font-medium text-ink">#approvals</span>
        </div>
        <div className="mt-4 flex gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-control border border-border">
            <WargMark size={14} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-small font-medium">Warg</p>
            <div className="mt-2 rounded-card border border-border p-3">
              <p className="text-small font-medium">{s.action}</p>
              <Line w="w-52" className="mt-2" />
              <div className="mt-3 flex gap-2">
                <span className="flex h-7 items-center rounded-control bg-approved-solid px-3 text-small font-medium text-on-solid dark:text-ink-inverse">Approve</span>
                <span className="flex h-7 items-center rounded-control border border-border px-3 text-small">Reject</span>
              </div>
            </div>
          </div>
        </div>
      </Card>
      <Card className="absolute -bottom-8 -left-6 flex items-center gap-2.5 px-4 py-3">
        <Avatar name={s.reply.by} size={24} />
        <span className="text-small">
          <b className="font-medium">{s.reply.by}</b> approved it
        </span>
        <span className="text-label text-ink-secondary">On record</span>
      </Card>
    </div>
  );
}
