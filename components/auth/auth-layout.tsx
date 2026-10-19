import { Check, Clock, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { WargMark } from "@/components/brand/warg-mark";
import { BrandLogo } from "@/components/brand/brand-logo";
import { AgentAvatar, Avatar } from "@/components/ui";
import { cn } from "@/lib/cn";

const checks = [
  { ok: true, text: "Customer verified, 4 years, no past disputes" },
  { ok: true, text: "Order delivered Oct 12, damage photo attached" },
  { ok: false, text: "Over the $500 refund limit for this agent" },
];
const vendors = ["Decagon", "Sierra", "Intercom", "Zendesk", "Salesforce"];

/** One honest moment from the product: an agent asks, policy checks, a person decides, and it lands on record. Static, decorative. */
function ProductMoment() {
  return (
    <div aria-hidden className="flex w-full max-w-125 flex-col">
      <div className="rounded-dialog border border-border bg-panel">
        <div className="flex items-center gap-3 border-b border-border px-5 py-4">
          <AgentAvatar id="agt_support" name="Support agent" size={32} vendor="Decagon" />
          <div className="min-w-0 flex-1">
            <p className="text-small text-ink-secondary">Support agent wants to</p>
            <p className="text-body font-medium text-ink">Refund $2,000.00 to Grace Liu</p>
          </div>
          <span className="flex h-6 items-center gap-1 rounded-full bg-waiting-tint px-2 text-label font-medium text-waiting">
            <Clock className="size-3" />
            Waiting
          </span>
        </div>
        <ul className="flex flex-col gap-2.5 px-5 py-4">
          {checks.map((c) => (
            <li key={c.text} className="flex items-start gap-2.5 text-small">
              <span className={cn("mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full [&_svg]:size-2.5", c.ok ? "bg-approved-tint text-approved" : "bg-waiting-tint text-waiting")}>
                {c.ok ? <Check strokeWidth={3} /> : <span className="size-1.5 rounded-full bg-current" />}
              </span>
              <span className={c.ok ? "text-ink-secondary" : "text-ink"}>{c.text}</span>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3">
          <span className="flex h-8 items-center rounded-control border border-border px-3 text-small text-ink">Decline</span>
          <span className="flex h-8 items-center rounded-control bg-primary px-3 text-small font-medium text-primary-ink">Approve</span>
        </div>
      </div>
      <div className="mx-6 flex items-center gap-3 rounded-b-card border border-t-0 border-border bg-section px-4 py-3">
        <Avatar name="Maya Chen" size={24} />
        <p className="min-w-0 flex-1 truncate text-small text-ink-secondary">
          <span className="font-medium text-ink">Maya Chen</span> approved it in Slack
        </p>
        <span className="flex items-center gap-1 text-label text-approved">
          <ShieldCheck className="size-3.5" />
          On record
        </span>
      </div>
    </div>
  );
}

/** The framed showcase beside every auth and setup screen. Children replace the default product moment. */
export function Showcase({ title, children, footer }: { title?: React.ReactNode; children?: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <aside aria-label="About Warg" className="sticky top-0 h-dvh w-1/2 shrink-0 p-3 max-lg:hidden">
      <div className="flex h-full flex-col overflow-hidden rounded-dialog border border-border dot-grid relative bg-section px-12 py-12">
        <p className="max-w-110 font-serif text-greeting font-medium text-ink">
          {title ?? "Let your agents act. Stay in control of what matters."}
        </p>
        <div className="flex min-h-0 flex-1 items-center justify-center py-10">{children ?? <ProductMoment />}</div>
        {footer ?? (
          <div className="flex flex-col gap-3">
            <p className="text-small text-ink-secondary">Works with the agents you already run</p>
            <div className="flex items-center gap-2">
              {vendors.map((v) => (
                <BrandLogo key={v} name={v} size={24} />
              ))}
              <span className="ml-1 text-small text-ink-secondary">and your in-house agents</span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

/** Two halves: the form with the brand and legal links on the left, a framed product moment on the right. */
export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-panel text-ink">
      <main className="flex w-1/2 flex-col max-lg:w-full">
        <header className="flex h-18 items-center gap-2 px-10 max-sm:px-5">
          <WargMark size={22} className="text-ink" />
          <span className="text-title font-semibold tracking-tight">Warg</span>
        </header>
        <div className="flex flex-1 flex-col items-center justify-center px-5 pb-10">
          <div className="w-90 max-w-full">{children}</div>
        </div>
        <footer className="flex h-14 items-center gap-5 px-10 text-label text-ink-secondary max-sm:px-5">
          <span>Warg, Inc.</span>
          <Link href="#" className="focus-ring rounded-tiny hover:text-ink">
            Terms
          </Link>
          <Link href="#" className="focus-ring rounded-tiny hover:text-ink">
            Privacy
          </Link>
          <Link href="#" className="focus-ring rounded-tiny hover:text-ink">
            Security
          </Link>
        </footer>
      </main>
      <Showcase />
    </div>
  );
}

export function AuthTitle({ children, sub, eyebrow }: { children: React.ReactNode; sub?: React.ReactNode; eyebrow?: React.ReactNode }) {
  return (
    <div className="mb-8">
      {eyebrow && <p className="mb-3 text-small text-ink-secondary">{eyebrow}</p>}
      <h1 className="font-serif text-auth font-medium text-ink">{children}</h1>
      {sub && <p className="mt-3 text-body text-ink-secondary">{sub}</p>}
    </div>
  );
}
