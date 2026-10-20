"use client";

import { Pause, Play, RotateCcw, SkipForward, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Dialog, DialogBody, DialogContent, DialogHeader, IconButton, SegmentedControl, toast } from "@/components/ui";
import { openAuditItems } from "@/lib/audit-status";
import { NOW } from "@/lib/clock";
import { getCurrentUser, listWaitingActions } from "@/lib/data";
import { isTyping } from "@/lib/keyboard";
import { demoActions, resetDemo, useAppState } from "@/lib/store";

const grace = listWaitingActions().find((a) => a.id === "act_8NC3T")!;

/** The three-minute scripted story (ADDENDUM-02 B5.38). Each step navigates, then acts, the way a person would. */
const story: { title: string; caption: string; seconds: number; href: string; act?: () => void }[] = [
  { title: "A refund waits", caption: `The support agent wants to ${grace.summary.charAt(0).toLowerCase()}${grace.summary.slice(1)}. It is over the agent's limit, so it waits in Approvals with the agent's case and the policy that held it.`, seconds: 30, href: `/approvals?item=${grace.id}` },
  {
    title: "A decision in two keys",
    caption: "Approve, then Enter. The reason is prefilled, the decision lands on the record, and the next item opens.",
    seconds: 30,
    href: "/approvals?item=act_8NC3T",
    act: () => demoActions.decide({ actionId: "act_8NC3T", status: "approved", reason: "Damage confirmed in photos", at: NOW.toISOString(), userId: getCurrentUser().id }),
  },
  { title: "The customer's story", caption: "Every agent and vendor that touched Grace Liu, in one timeline, with what is still open at the top.", seconds: 35, href: "/customers/cus_3GL5Q" },
  {
    title: "An audit exception, resolved",
    caption: "Stripe paid a different amount than Warg approved. A person explains it, and October is one step closer to sign-off.",
    seconds: 40,
    href: "/audits",
    act: () => {
      const first = openAuditItems({}).money[0];
      if (first) demoActions.resolve(first.id, { note: "Carrier kept part of the shipping fee. Confirmed with finance.", by: getCurrentUser().id, at: NOW.toISOString() });
    },
  },
  {
    title: "A limit, raised with evidence",
    caption: "Warg suggests a higher refund limit from the decisions people already made. One click raises it and writes a new policy version.",
    seconds: 35,
    href: "/agents/agt_support",
    act: () => {
      demoActions.setAgentLimit("agt_support", "refund", 1000);
      demoActions.bumpPolicyVersion("pol_refunds", 5, "Refunds over limit");
    },
  },
  { title: "That is Warg", caption: "Agents act. People decide what matters. Everything lands on the record.", seconds: 10, href: "/approvals" },
];

/** A hidden menu: Shift+D three times. Reset the demo, play the story, or switch to a brand new workspace. */
export function DemoMode() {
  const router = useRouter();
  const { workspaceMode, setWorkspaceMode } = useAppState();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const presses = useRef<number[]>([]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Inside the landing page's windows the app is the product, not a demo: no demo menu.
      if (window.self !== window.top) return;
      if (!(e.shiftKey && e.key.toLowerCase() === "d") || isTyping(e)) return;
      const t = e.timeStamp;
      presses.current = [...presses.current.filter((x) => t - x < 1500), t];
      if (presses.current.length >= 3) {
        presses.current = [];
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const goTo = useCallback(
    (n: number) => {
      const s = story[n];
      if (!s) {
        setStep(null);
        return;
      }
      setStep(n);
      router.push(s.href);
      if (s.act) window.setTimeout(s.act, 1800);
    },
    [router],
  );

  useEffect(() => {
    if (step == null || paused) return;
    const t = window.setTimeout(() => goTo(step + 1), story[step]!.seconds * 1000);
    return () => window.clearTimeout(t);
  }, [step, paused, goTo]);

  const s = step != null ? story[step] : undefined;
  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent width={460}>
          <DialogHeader title="Demo mode" />
          <DialogBody className="flex flex-col gap-5">
            <div>
              <p className="mb-2 text-small text-ink-secondary">Workspace</p>
              <SegmentedControl
                label="Workspace"
                value={workspaceMode}
                onValueChange={(v) => {
                  setWorkspaceMode(v as typeof workspaceMode);
                  toast(v === "new" ? "Showing a brand new workspace." : "Showing Fieldstone.", { tone: "neutral", body: v === "new" ? "One connected agent and no history yet." : "The full record is back." });
                }}
                options={[
                  { value: "fieldstone", label: "Fieldstone" },
                  { value: "new", label: "New, empty" },
                ]}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Button
                variant="primary"
                icon={<Play />}
                onClick={() => {
                  setOpen(false);
                  resetDemo();
                  setPaused(false);
                  goTo(0);
                }}
              >
                Play the three-minute story
              </Button>
              <Button
                icon={<RotateCcw />}
                onClick={() => {
                  resetDemo();
                  setOpen(false);
                  toast("Demo reset.", { body: "Every decision, setting, and change is back to the start." });
                  router.push("/approvals");
                }}
              >
                Reset all data
              </Button>
            </div>
            <p className="text-label text-ink-secondary">Press Shift and D three times to open this menu.</p>
          </DialogBody>
        </DialogContent>
      </Dialog>
      {s && (
        <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-4 z-60 flex justify-center px-4 [&>*]:pointer-events-auto">
          <div className="flex w-full max-w-160 items-start gap-4 rounded-dialog border border-border bg-panel p-4 shadow-dialog">
            <div className="min-w-0 flex-1">
              <p className="text-label text-ink-secondary">
                Step {step! + 1} of {story.length}
              </p>
              <p className="mt-0.5 text-body font-medium text-ink">{s.title}</p>
              <p className="mt-1 text-small text-ink-secondary">{s.caption}</p>
              <div className="mt-3 flex gap-1" aria-hidden>
                {story.map((x, n) => (
                  <span key={x.title} className={n <= step! ? "h-0.75 flex-1 rounded-full bg-ink" : "h-0.75 flex-1 rounded-full bg-border"} />
                ))}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <IconButton label={paused ? "Play" : "Pause"} onClick={() => setPaused(!paused)}>
                {paused ? <Play /> : <Pause />}
              </IconButton>
              <IconButton label="Next step" onClick={() => goTo(step! + 1)}>
                <SkipForward />
              </IconButton>
              <IconButton label="Stop the story" onClick={() => setStep(null)}>
                <X />
              </IconButton>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
