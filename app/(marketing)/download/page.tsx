import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Clock } from "lucide-react";
import { WargMark } from "@/components/brand/warg-mark";
import { AgentAvatar } from "@/components/ui/avatar";
import { Footer } from "@/components/landing/sections";
import { Panel, type PanelTone } from "@/components/landing/motion/panel";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { download as d } from "@/content/landing";
import { formatMoney } from "@/lib/format";
import { heroQueue, heroScenarios } from "@/lib/mock/landing";

export const metadata: Metadata = { title: { absolute: "Warg · Download" }, description: d.line };

const first = heroScenarios[0]!;

/** The app icon, as macOS shows it: the mark on a rounded square tile. */
function AppIcon({ size = 112 }: { size?: number }) {
  return (
    <span className="relative inline-flex items-center justify-center rounded-[26%] border border-border bg-panel" style={{ width: size, height: size, boxShadow: "var(--window-shadow-light)" }}>
      <WargMark size={Math.round(size * 0.36)} />
    </span>
  );
}

function Chrome({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`absolute left-8 right-0 top-8 bottom-0 overflow-hidden rounded-tl-[10px] border border-border bg-panel text-ink ${className ?? ""}`} style={{ boxShadow: "var(--window-shadow-dark)" }}>
      <div className="relative flex h-7 items-center border-b border-border bg-section px-2.5">
        <span className="flex gap-1" aria-hidden>
          <i className="size-2 rounded-full bg-border-strong" />
          <i className="size-2 rounded-full bg-border-strong" />
          <i className="size-2 rounded-full bg-border-strong" />
        </span>
        <span className="absolute inset-x-0 text-center text-label text-ink-secondary">{title}</span>
      </div>
      {children}
    </div>
  );
}

function DesktopVisual() {
  return (
    <Chrome title="Warg">
      <div className="grid h-full grid-cols-[150px_1fr] text-small">
        <div className="border-r border-border bg-app p-3">
          {["Approvals", "Decisions", "Customers", "Agents", "Reports"].map((n, i) => (
            <p key={n} className={`rounded-control px-2 py-1.5 ${i === 0 ? "bg-selected text-ink" : "text-ink-secondary"}`}>
              {n}
            </p>
          ))}
        </div>
        <div className="p-3">
          {heroQueue.slice(0, 5).map((q) => (
            <p key={q.customer} className="flex items-center justify-between border-b border-border py-2">
              <span>{q.amount != null ? `${q.kind} ${formatMoney(q.amount)}` : q.kind}</span>
              <span className="text-label text-ink-tertiary">{q.waited}</span>
            </p>
          ))}
        </div>
      </div>
    </Chrome>
  );
}

function MobileVisual() {
  return (
    <div className="absolute left-1/2 top-8 h-[420px] w-[230px] -translate-x-1/2 rounded-[36px] border-[6px] border-ink bg-panel p-3 pt-10 text-ink" style={{ boxShadow: "var(--window-shadow-dark)" }}>
      <span className="absolute left-1/2 top-2.5 h-5 w-20 -translate-x-1/2 rounded-full bg-ink" aria-hidden />
      <div className="rounded-[14px] border border-border bg-section p-3">
        <p className="flex items-center gap-1.5 text-label text-ink-secondary">
          <WargMark size={10} /> Warg <span className="ml-auto">now</span>
        </p>
        <p className="mt-1.5 text-small font-medium">
          {first.kind} {formatMoney(first.amount)} needs you
        </p>
        <p className="text-label text-ink-secondary">
          {first.customer}, {first.agent}
        </p>
        <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-label">
          <span className="rounded-control bg-primary py-1 text-center text-primary-ink">Approve</span>
          <span className="rounded-control bg-panel py-1 text-center">Reject</span>
        </div>
      </div>
    </div>
  );
}

function WebVisual() {
  return (
    <Chrome title="warg2.vercel.app/approvals">
      <div className="p-4">
        <div className="flex items-center gap-2.5">
          <AgentAvatar id="agt_support" name={first.agent} size={24} />
          <p className="text-small font-medium">
            {first.kind} {formatMoney(first.amount)} to {first.customer}
          </p>
        </div>
        <div className="mt-3 flex flex-col gap-1.5 text-label">
          {first.checks.map((c) => (
            <p key={c.object} className="flex items-center gap-1.5">
              <CheckCircle2 className="size-3 text-ink-tertiary" aria-hidden />
              <span className="text-ink">{c.verb}</span> <span className="text-ink-secondary">{c.object}</span>
            </p>
          ))}
        </div>
        <div className="mt-3 flex gap-1.5 text-label">
          <span className="rounded-control bg-primary px-2.5 py-1 text-primary-ink">Approve</span>
          <span className="rounded-control bg-soft px-2.5 py-1">Reject</span>
        </div>
      </div>
    </Chrome>
  );
}

function SlackVisual() {
  return (
    <Chrome title="#support-approvals">
      <div className="flex gap-2.5 p-4">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-control border border-border">
          <WargMark size={12} />
        </span>
        <div className="text-small">
          <p>
            <b className="font-semibold">Warg</b> <span className="text-label text-ink-tertiary">2:24 PM</span>
          </p>
          <p className="mt-0.5">
            {first.kind} {formatMoney(first.amount)} for {first.customer} needs approval.
          </p>
          <div className="mt-2 flex gap-1.5 text-label">
            <span className="rounded-control bg-approved-solid px-2.5 py-1 text-on-solid">Approve</span>
            <span className="rounded-control border border-border px-2.5 py-1">Reject</span>
          </div>
        </div>
      </div>
    </Chrome>
  );
}

const VISUALS: Record<string, { tone: PanelTone; node: React.ReactNode }> = {
  desktop: { tone: "petrol", node: <DesktopVisual /> },
  mobile: { tone: "clay", node: <MobileVisual /> },
  web: { tone: "sage", node: <WebVisual /> },
  slack: { tone: "ink", node: <SlackVisual /> },
};

/** Like Cursor's download page: one card per surface, each with the product on its painted panel. */
export default function DownloadPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="landing-hero landing-container">
          <AppIcon />
          <h1 className="type-hero mt-8">{d.title}</h1>
          <p className="type-feature mt-1 max-w-160 text-ink-secondary">{d.line}</p>
          <div className="landing-hero__ctas">
            <Link href={d.open.href} className="pill pill--filled pill--lg">
              {d.open.label}
            </Link>
            <span aria-disabled className="pill pill--soft pill--lg cursor-default text-ink-secondary">
              <Clock className="size-3.5" aria-hidden />
              {d.soonMac}
            </span>
          </div>
        </section>

        <section className="landing-section landing-container" aria-labelledby="surfaces-title">
          <h2 id="surfaces-title" className="type-feature text-ink">
            {d.surfacesTitle}
          </h2>
          <p className="type-feature text-ink-secondary">{d.surfacesLine}</p>
          <ul className="download__grid">
            {d.surfaces.map((s) => {
              const v = VISUALS[s.id]!;
              return (
                <li key={s.id} className="download-card">
                  <div className="download-card__visual" aria-hidden>
                    <Panel tone={v.tone} className="size-full">
                      <div inert className="relative size-full">
                        {v.node}
                      </div>
                    </Panel>
                  </div>
                  <h3 className="mt-5 text-[18px] text-ink">{s.title}</h3>
                  <p className="mt-1 text-[16px] text-ink-secondary">{s.line}</p>
                  <div className="mt-5">
                    {s.soon ? (
                      <span aria-disabled className="pill pill--soft pill--lg cursor-not-allowed text-ink-secondary">
                        <Clock className="size-3.5" aria-hidden />
                        {d.soon}
                      </span>
                    ) : (
                      <Link href={s.href} className="pill pill--filled pill--lg">
                        {s.cta} →
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
