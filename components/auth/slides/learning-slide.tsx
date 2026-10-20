import { Banner, LineChart } from "@/components/ui";
import { onboarding } from "@/lib/data";
import { formatMoney } from "@/lib/format";
import { MockCard } from "./shared";

/** Slide 4: weekly autonomy rising, the week a limit was raised, and the next suggestion with its evidence. */
export function LearningSlide() {
  const s = onboarding.learningSlide;
  return (
    <MockCard className="min-h-160 w-170">
      <div className="px-5 pt-4">
        <p className="text-body font-medium">Autonomy, weekly</p>
        <p className="text-small text-ink-secondary">Share of support agent actions decided by policy</p>
      </div>
      <div className="px-5 pb-4 pt-3">
        <LineChart preview label="Weekly autonomy" values={s.weeks} labels={s.labels} min={0.3} max={0.8} markers={[{ index: s.marker.week, label: s.marker.label }]} height={170} />
      </div>
      <div className="border-t border-border p-4">
        <Banner tone="info">
          Raise the refund limit from {formatMoney(s.suggestion.from)} to {formatMoney(s.suggestion.to)}? You approved {s.suggestion.approved} of {s.suggestion.total} refunds in that range without changes.
        </Banner>
      </div>
    </MockCard>
  );
}
