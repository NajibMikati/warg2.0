import { CircleDollarSign, Handshake, MessageSquareWarning } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { Avatar, Badge, MetricCard } from "@/components/ui";
import { onboarding } from "@/lib/data";
import { formatMoney, SHORT_MONEY } from "@/lib/format";
import { MockCard } from "./shared";

/** Slide 3: the Audits metric strip, one exception, and the sign-off that closed last month. */
export function AuditsSlide() {
  const s = onboarding.auditsSlide;
  return (
    <div className="relative w-170">
      <MockCard className="min-h-160 bg-sunken p-4">
        <div className="grid grid-cols-3 gap-3">
          <MetricCard label="Money" icon={<CircleDollarSign />} value={s.money.moved} format={SHORT_MONEY} detail={<>in <b>{s.money.actions.toLocaleString("en-US")}</b> actions</>} />
          <MetricCard label="Customers" icon={<MessageSquareWarning />} value={s.customers.checked} detail="actions checked" />
          <MetricCard label="Commitments" icon={<Handshake />} value={s.commitments.open} detail={`${s.commitments.overdue} overdue`} />
        </div>
        <div className="mt-3 flex items-center gap-3 rounded-card border border-rejected-border bg-panel px-4 py-3">
          <span className="min-w-0 flex-1 truncate text-body text-ink">
            {s.exception.label}, {formatMoney(s.exception.amount)}
            <span className="text-ink-secondary">, {s.exception.customer}</span>
          </span>
          <span className="flex items-center gap-1.5 text-small text-ink-secondary">
            <BrandLogo name={s.exception.system} size={16} />
            {s.exception.system}
          </span>
          <Badge tone="rejected">Exception</Badge>
        </div>
      </MockCard>
      <MockCard className="absolute left-16 top-72 flex w-108 items-center gap-3 border-approved-border bg-approved-tint p-4">
        <Avatar name={s.signedOff.by} size={32} />
        <div className="min-w-0 text-body">
          <p className="text-ink">
            <b className="font-medium">{s.signedOff.by}</b> signed off {s.signedOff.period}
          </p>
          <p className="text-small text-ink-secondary">
            {s.signedOff.title}, {s.signedOff.at}
          </p>
        </div>
      </MockCard>
    </div>
  );
}
