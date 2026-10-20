import { BrandLogo } from "@/components/brand/brand-logo";
import { WargMark } from "@/components/brand/warg-mark";
import { AgentAvatar, Avatar } from "@/components/ui";
import { getAgent, onboarding } from "@/lib/data";
import { MockCard } from "./shared";

/** Slide 6: an approval in Slack with the agent's case, Approve and Reject, a reason, and the reply that lands on the record. */
export function SlackSlide() {
  const s = onboarding.slackSlide;
  const agent = getAgent(s.agentId)!;
  return (
    <MockCard className="min-h-160 w-170">
      <div className="flex items-center gap-2 border-b border-border px-5 py-3 text-small text-ink-secondary">
        <BrandLogo name="Slack" size={20} />
        <span className="font-medium text-ink">#support-approvals</span>
        <span>{s.workspace}</span>
      </div>
      <div className="flex gap-3 px-5 py-4">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-control border border-border bg-panel">
          <WargMark size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-body">
            <b className="font-medium">Warg</b> <span className="text-small text-ink-secondary">app</span>
          </p>
          <div className="mt-2 rounded-card border border-border p-3">
            <div className="flex items-center gap-2.5">
              <AgentAvatar id={agent.id} name={agent.name} size={24} vendor="Decagon" />
              <span className="text-body font-medium">{s.action}</span>
            </div>
            <p className="mt-2 text-small text-ink-secondary">{s.why}</p>
            <div className="mt-3 flex h-9 items-center rounded-control border border-border-strong px-3 text-small text-ink-tertiary">Add a reason</div>
            <div className="mt-3 flex gap-2">
              <span className="flex h-8 items-center rounded-control bg-approved-solid px-3 text-small font-medium text-on-solid">Approve</span>
              <span className="flex h-8 items-center rounded-control border border-border px-3 text-small text-ink">Reject</span>
            </div>
          </div>
        </div>
      </div>
      <div className="flex gap-3 border-t border-border bg-section px-5 py-3">
        <Avatar name={s.reply.by} size={28} />
        <p className="min-w-0 text-small text-ink-secondary">
          <b className="font-medium text-ink">{s.reply.by}</b> {s.reply.text}. {s.reply.reason}
        </p>
      </div>
    </MockCard>
  );
}
