"use client";

/**
 * Worked example: Feature 3, "Money that matches". Shows the full pattern every mockup follows:
 *   1. one cue script (scripts.ts), 2. useCueTimeline, 3. render purely from has(),
 *   4. fixed size, inert, labelled frame, 5. primitives for steps and reveals.
 *
 * The markup here is plain Tailwind so the example stands alone. In the real build, replace the
 * table, badges and buttons with the app's own components (components/ui/table, badge, button)
 * so the landing page and the product are pixel-identical.
 */
import { useCueTimeline } from "../motion/use-cue-timeline";
import { AppWindow, MockupFrame, Reveal, StepLine, stepState } from "../motion/primitives";
import { moneyCues } from "../scripts/scripts";

type Row = {
  cue: "r1" | "r2" | "r3" | "r4" | "r5" | "r6";
  kind: string;
  agent: string;
  amount: string;
  ref: string;
  problem?: string;
};

// In the build, import these from the shared mock data module, never retype them.
const ROWS: Row[] = [
  { cue: "r1", kind: "Refund", agent: "Chat agent", amount: "$32.00", ref: "re_3Q7aL1" },
  { cue: "r2", kind: "Store credit", agent: "Phone agent", amount: "$60.00", ref: "Shopify gift card" },
  { cue: "r3", kind: "Refund", agent: "Support agent", amount: "$240.00", ref: "re_3Q8b2P" },
  { cue: "r4", kind: "Refund", agent: "Returns agent", amount: "$84.00", ref: "re_3Q8x and re_3Q9a", problem: "Refunded twice" },
  { cue: "r5", kind: "Refund", agent: "Chat agent", amount: "$18.40", ref: "re_3Q9cD4" },
  { cue: "r6", kind: "Credit", agent: "Support agent", amount: "$500.00", ref: "Stripe balance" },
];

export function MoneyMockup() {
  const { ref, has } = useCueTimeline(moneyCues, { trigger: "in-view" });

  return (
    <MockupFrame
      rootRef={ref}
      width={920}
      height={600}
      label="Warg matching October refunds against Stripe and catching an $84 refund that was paid twice."
    >
      <AppWindow title="Warg" className="left-0 top-10" style={{ width: 920, height: 560 }} dark>
        <div className="flex h-full flex-col p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-[13px] text-ink">Audits · Money</div>
            <StepLine
              state={stepState(has("start"), has("done"))}
              running="Matching October refunds"
              verb="Matched"
              object="1,280 money actions"
              detail="1 needs attention"
            />
          </div>

          <div className="overflow-hidden rounded-[8px] border border-border">
            <div className="grid grid-cols-[1.2fr_1fr_.8fr_1.4fr_1.2fr] bg-section px-3 py-2 text-[11px] text-ink-tertiary">
              <span>Action</span>
              <span>Agent</span>
              <span className="text-right">Amount</span>
              <span className="pl-6">Stripe</span>
              <span>Status</span>
            </div>
            {ROWS.map((row) => {
              const matched = has(row.cue);
              const bad = matched && row.problem;
              return (
                <div
                  key={row.cue}
                  className="grid grid-cols-[1.2fr_1fr_.8fr_1.4fr_1.2fr] items-center border-t border-border px-3 py-2.5 text-[12px]"
                >
                  <span className="text-ink">{row.kind}</span>
                  <span className="text-ink-secondary">{row.agent}</span>
                  <span
                    className={`text-right font-mono tabular-nums ${bad ? "text-rejected" : matched ? "text-approved" : "text-ink"}`}
                  >
                    {row.amount}
                  </span>
                  <span className="truncate pl-6 font-mono text-[11px] text-ink-secondary">{row.ref}</span>
                  {/* Status: shimmer while matching, tense change when matched. No transition between them. */}
                  {matched ? (
                    <span className={bad ? "text-rejected" : "text-ink"}>{bad ? row.problem : "Matched"}</span>
                  ) : (
                    <span className={has("start") ? "shimmer" : "text-ink-tertiary"}>Matching</span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Output group: reserved space, fades in with the 8px settle, primary button 80ms later. */}
          <Reveal show={has("alert")} className="mt-4">
            <div className="flex items-start justify-between gap-6 rounded-[8px] border border-rejected-border bg-rejected-tint p-4">
              <p className="max-w-[560px] text-[13px] leading-[19px] text-ink">
                $84.00 was refunded twice to Dana Whitfield. Stripe re_3Q8x and re_3Q9a, 4 minutes apart, both from
                the Returns agent.
              </p>
              <div className="flex shrink-0 items-center gap-3">
                <span className="text-[12px] text-accent">Why this happened</span>
                <span className="reveal-late rounded-[8px] bg-primary px-3 py-1.5 text-[12px] text-primary-ink">Open case</span>
              </div>
            </div>
          </Reveal>
        </div>
      </AppWindow>
    </MockupFrame>
  );
}
