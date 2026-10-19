import { CircleCheck, UserRound } from "lucide-react";
import { WargMark } from "@/components/brand/warg-mark";
import { AgentAvatar } from "@/components/ui";

const rows = [
  { agent: "agt_support", name: "Support agent", text: "Refund $2,000.00 to Grace Liu", meta: "Support agent, 6 min" },
  { agent: "agt_phone", name: "Phone agent", text: "Promise a replacement to Ana Ruiz", meta: "Phone agent, 2 min" },
  { agent: "agt_sales", name: "Sales agent", text: "Give 35% discount to Brightline Hotels", meta: "Sales agent, 42 min" },
  { agent: "agt_it", name: "IT agent", text: "Grant payroll access to Sam Ortiz", meta: "IT agent, 1 hr 5 min" },
];

/** Two equal halves (Unify 279): the form on the left, a quiet dark field with a static product card on the right. */
export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-panel text-ink">
      <main className="relative flex w-1/2 flex-col items-center max-lg:w-full">
        <WargMark size={160} className="pointer-events-none absolute top-12 text-ink opacity-3" />
        <div className="flex w-76 max-w-full px-4 box-content flex-1 flex-col justify-center pb-24">{children}</div>
      </main>
      <aside aria-label="Warg in use" className="relative flex w-1/2 flex-col gap-10 overflow-hidden bg-auth-photo py-16 pl-16 max-lg:hidden">
        <p className="max-w-100 font-serif text-greeting font-medium text-on-photo">
          Every action your agents take with your money and your customers, approved, checked, and on record.
        </p>
        {/* A static, cropped queue card that bleeds off the right edge, like Unify 279. */}
        <div data-theme="light" className="w-155 shrink-0 overflow-hidden rounded-card border border-border bg-panel text-ink">
          <div className="flex h-11 items-center gap-2 border-b border-border px-5">
            <span className="text-body font-medium">Queue</span>
            <span className="rounded-control bg-neutral-tint px-1.5 text-label font-semibold">9</span>
          </div>
          <ul className="p-2">
            {rows.map((r, i) => (
              <li key={r.text} className={`flex h-14 items-center gap-3 rounded-card border px-3 ${i === 0 ? "border-border-strong" : "border-transparent"}`}>
                <AgentAvatar id={r.agent} name={r.name} size={32} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-body text-ink">{r.text}</span>
                  <span className="text-small text-ink-secondary">{r.meta}</span>
                </span>
                <span className="size-5 rounded-full border border-border-control" />
              </li>
            ))}
          </ul>
        </div>
        <div className="flex gap-3">
          <span className="flex h-11 items-center gap-2 rounded-full border border-on-photo-line px-5 text-body text-on-photo">
            <CircleCheck className="size-4" aria-hidden /> Approve within policy
          </span>
          <span className="flex h-11 items-center gap-2 rounded-full border border-on-photo-line px-5 text-body text-on-photo">
            <UserRound className="size-4" aria-hidden /> Send to Maya
          </span>
        </div>
      </aside>
    </div>
  );
}

export function AuthTitle({ children, sub }: { children: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="mb-8 text-center">
      <h1 className="font-serif text-auth font-medium text-ink">{children}</h1>
      {sub && <p className="mt-3 text-body text-ink-secondary">{sub}</p>}
    </div>
  );
}
