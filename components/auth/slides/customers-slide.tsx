import { ActorAvatar } from "@/components/shell/actor";
import { Banner, DateSeparator, TimelineItem } from "@/components/ui";
import { getAgent, getCustomer, getCustomerTimeline, onboarding } from "@/lib/data";
import { dayKey, formatLongDate, formatTime } from "@/lib/format";
import { MockCard, vendorRule } from "./shared";

/** Slide 2: Dana Whitfield's real timeline, with a vendor color rule on each agent event and the overdue promise above it. */
export function CustomersSlide() {
  const c = getCustomer(onboarding.customersSlide.customerId)!;
  const events = [...getCustomerTimeline(c.id)].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 9);
  const days = [...new Set(events.map((e) => dayKey(e.at)))];
  return (
    <MockCard className="min-h-160 w-170">
      <div className="flex items-center gap-3 border-b border-border px-5 py-4">
        <span className="text-title font-semibold">{c.name}</span>
        <span className="text-small text-ink-secondary">{c.email}</span>
      </div>
      <Banner tone="waiting" bleed>
        {onboarding.customersSlide.banner}
      </Banner>
      <div className="flex flex-col gap-3 px-5 pb-6 pt-3">
        {days.map((d) => (
          <div key={d}>
            <DateSeparator>{formatLongDate(events.find((e) => dayKey(e.at) === d)!.at)}</DateSeparator>
            <ul className="mt-2 flex flex-col gap-3">
              {events
                .filter((e) => dayKey(e.at) === d)
                .map((e) => (
                  <TimelineItem key={e.id} leading={<ActorAvatar actor={e.actor} size={28} />} time={formatTime(e.at)} rule={e.actor.kind === "agent" ? vendorRule[getAgent(e.actor.agentId)?.vendorId ?? ""] : undefined}>
                    {e.text}
                  </TimelineItem>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </MockCard>
  );
}
