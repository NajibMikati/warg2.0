import { ReviewCard } from "@/components/approvals/review-card";
import { Kbd, ToastView } from "@/components/ui";
import { listWaitingActions, onboarding } from "@/lib/data";
import { MockCard } from "./shared";

/** Slide 1: the real review card for Grace Liu's refund, the floating decision bar, and the toast that follows. */
export function ApprovalsSlide() {
  const action = listWaitingActions().find((a) => a.id === onboarding.approvalsSlide.actionId)!;
  return (
    <div className="relative w-170">
      <MockCard>
        <ReviewCard action={action} preview className="max-w-none rounded-none border-0" />
      </MockCard>
      <div className="absolute left-1/2 top-80 flex -translate-x-1/2 items-center gap-1 rounded-full border border-border bg-panel p-1 shadow-bar">
        <span className="flex h-9 items-center gap-2 rounded-full border border-border px-4 text-body text-ink">
          Reject <Kbd>R</Kbd>
        </span>
        <span className="flex h-9 items-center gap-2 rounded-full border border-border px-4 text-body text-ink">
          Change <Kbd>E</Kbd>
        </span>
        <span className="flex h-9 items-center gap-2 rounded-full bg-primary px-4 text-body font-medium text-primary-ink">
          Approve <Kbd tone="on-primary">A</Kbd>
        </span>
      </div>
      <div className="absolute right-24 top-96 shadow-dialog">
        <ToastView id="slide" preview className="w-85" title={onboarding.approvalsSlide.toast.title} body={onboarding.approvalsSlide.toast.body} />
      </div>
    </div>
  );
}
