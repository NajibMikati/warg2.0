import { BrandLogo } from "@/components/brand/brand-logo";
import { WargMark } from "@/components/brand/warg-mark";
import { AgentAvatar } from "@/components/ui";
import { getAgent, getVendor } from "@/lib/workspace";
import type { Action } from "@/lib/types";

/** How an approval reads in Slack: the agent, the action, why it waits, Approve and Reject, and a reason (ADDENDUM-02 B5.36). Static. */
export function SlackPreview({ action, channel = "#approvals" , approveTarget }: { action: Action; channel?: string ; /** Marks Approve for a scripted pointer to press. */ approveTarget?: string }) {
  const agent = getAgent(action.agentId);
  return (
    <div aria-label={`Slack preview for ${action.summary}`} role="img" className="overflow-hidden rounded-card border border-border bg-panel">
      <div className="flex items-center gap-2 border-b border-border px-4 py-2.5 text-small text-ink-secondary">
        <BrandLogo name="Slack" size={16} />
        <span className="font-medium text-ink">{channel}</span>
      </div>
      <div className="flex gap-3 px-4 py-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-control border border-border">
          <WargMark size={14} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-small">
            <b className="font-medium text-ink">Warg</b> <span className="text-ink-secondary">app</span>
          </p>
          <div className="mt-1.5 rounded-control border border-border p-3">
            <div className="flex items-center gap-2">
              <AgentAvatar id={action.agentId} name={agent?.name ?? "Agent"} size={20} vendor={getVendor(agent?.vendorId ?? "")?.name} />
              <span className="text-small font-medium text-ink">{action.summary}</span>
            </div>
            <p className="mt-1.5 text-small text-ink-secondary">{action.whyNeedsYou}</p>
            <div className="mt-2.5 flex h-8 items-center rounded-control border border-border-strong px-2.5 text-small text-ink-secondary">Add a reason</div>
            <div className="mt-2.5 flex gap-2">
              <span data-pointer-target={approveTarget} className="flex h-7 items-center rounded-control bg-approved-solid px-3 text-small font-medium text-on-solid dark:text-ink-inverse">Approve</span>
              <span className="flex h-7 items-center rounded-control border border-border px-3 text-small text-ink">Reject</span>
              <span className="flex h-7 items-center px-1 text-small text-ink-secondary underline decoration-1 underline-offset-3">Open in Warg</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
