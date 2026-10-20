import { CircleCheck, GitBranch, Zap } from "lucide-react";
import { onboarding } from "@/lib/data";
import { formatCount } from "@/lib/format";
import { MockCard } from "./shared";

const icons = { trigger: Zap, condition: GitBranch, outcome: CircleCheck } as const;
const titles = { trigger: "When", condition: "If", outcome: "Then" } as const;

/** Slide 5: the policy as a sentence, its three steps, and what it would have done last month. */
export function PoliciesSlide() {
  const s = onboarding.policiesSlide;
  return (
    <div className="relative w-170">
      <MockCard className="relative z-10 mr-16 p-5">
        <p className="text-label text-ink-secondary">The policy in one sentence</p>
        <p className="mt-2 font-serif text-title text-ink">{s.sentence}</p>
        <div className="mt-4 flex items-center gap-2 rounded-card bg-accent-soft px-3 py-2 text-small text-accent">
          Would have decided {formatCount(s.impact.automatic)} actions automatically last month, and sent {s.impact.people} to people.
        </div>
      </MockCard>
      <MockCard className="dot-grid -mt-6 flex min-h-160 flex-col items-stretch bg-section px-12 pb-8 pt-12">
        {s.nodes.map((n, i) => {
          const Icon = icons[n.kind];
          return (
            <div key={n.kind} className="flex flex-col items-center">
              {i > 0 && <span aria-hidden className="h-4 w-px bg-border-strong" />}
              <MockCard className="flex w-120 items-center gap-3 px-4 py-3">
                <span className="flex size-7 items-center justify-center rounded-control border border-border bg-sunken text-ink-secondary [&_svg]:size-4">
                  <Icon aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-label text-ink-secondary">{titles[n.kind]}</span>
                  <span className="block truncate text-body text-ink">{n.text}</span>
                </span>
              </MockCard>
            </div>
          );
        })}
      </MockCard>
    </div>
  );
}
