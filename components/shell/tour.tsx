"use client";

import { Dialog as D } from "radix-ui";
import { Check, CircleCheck, Inbox, ShieldCheck, Users } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { WargMark } from "@/components/brand/warg-mark";
import { Button, Dialog, DialogContent, Kbd } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useAppState, useIdentity } from "@/lib/store";

type Step = {
  chapter: "Approvals" | "Customers" | "Audits";
  page: string;
  target: string;
  title: string;
  body: React.ReactNode;
  side: "right" | "left" | "top" | "bottom" | "inside";
  /** The step waits for the person to do the thing it teaches, then moves on by itself. */
  waitFor?: "decision";
};

const steps: Step[] = [
  {
    chapter: "Approvals",
    page: "/approvals",
    target: "queue",
    side: "right",
    title: "Everything waiting for you",
    body: "Actions your agents want to take, from every vendor, oldest first. Warg already ran everything inside policy; these are the ones that need a person.",
  },
  {
    chapter: "Approvals",
    page: "/approvals",
    target: "review",
    side: "inside",
    title: "The agent makes its case",
    body: "What it wants to do, its own reasoning, why it needs you, this customer's history across agents, and the evidence it used.",
  },
  {
    chapter: "Approvals",
    page: "/approvals",
    target: "decide",
    side: "top",
    waitFor: "decision",
    title: "Try it: decide in two keys",
    body: (
      <>
        Press <Kbd>A</Kbd>, then <Kbd>Enter</Kbd>. The reason is filled in for you, and the next action opens on its own. <Kbd>R</Kbd> rejects and <Kbd>E</Kbd> approves a safer version.
      </>
    ),
  },
  {
    chapter: "Customers",
    page: "/customers/cus_7HX2Q",
    target: "customer-metrics",
    side: "bottom",
    title: "One customer, every agent",
    body: "Dana talked to a Decagon agent and a Sierra agent. The money, the promises, and the flags sit in one place, and the broken promise is called out.",
  },
  {
    chapter: "Customers",
    page: "/customers/cus_7HX2Q",
    target: "customer-timeline",
    side: "inside",
    title: "The whole story, in order",
    body: "Messages, decisions, payments confirmed by Stripe, and data the agents read. Open any message to see exactly what the agent said.",
  },
  {
    chapter: "Audits",
    page: "/audits",
    target: "audit-status",
    side: "bottom",
    title: "Know in five seconds if the month can close",
    body: "Warg matches every payment against Stripe, Shopify, and NetSuite and checks every customer conversation. This line says what still blocks sign-off.",
  },
  {
    chapter: "Audits",
    page: "/audits",
    target: "audit-tabs",
    side: "bottom",
    title: "Review only the exceptions",
    body: "Explain each exception with a note, then sign off. The report locks with your name and a hash, ready for finance and compliance.",
  },
];

const chapters = ["Approvals", "Customers", "Audits"] as const;
const PAD = 8;
const W = 340;

/**
 * The product tour: a welcome, seven steps in three chapters across three pages, one hands-on step,
 * and a closing screen. It highlights the real interface and never loops any motion.
 */
export function Tour() {
  const { tourOpen, setTourOpen, setTourSeen, decisions, setSetupOpen, setupDone } = useAppState();
  const me = useIdentity();
  const router = useRouter();
  const pathname = usePathname();
  const [phase, setPhase] = useState<"welcome" | "steps" | "done">("welcome");
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [cardH, setCardH] = useState(200);
  const [baseline, setBaseline] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const step = steps[i]!;
  const decisionCount = Object.keys(decisions).length;

  const close = useCallback(
    (finished: boolean) => {
      setTourOpen(false);
      setTourSeen(true);
      setPhase("welcome");
      setI(0);
      // Guided setup follows the tour, whether it was finished or skipped, and never shows alongside it (ADDENDUM-02 A4).
      void finished;
      if (setupDone.length < 4) setSetupOpen(true);
    },
    [setTourOpen, setTourSeen, setSetupOpen, setupDone.length],
  );

  const goTo = useCallback(
    (n: number) => {
      setI(n);
      setBaseline(decisionCount);
    },
    [decisionCount],
  );

  const next = useCallback(() => {
    if (i < steps.length - 1) goTo(i + 1);
    else setPhase("done");
  }, [i, goTo]);

  // Go to the step's page.
  useEffect(() => {
    if (tourOpen && phase === "steps" && pathname !== step.page) router.push(step.page);
  }, [tourOpen, phase, pathname, step.page, router]);

  // Find the target, and follow it if the page moves.
  useLayoutEffect(() => {
    if (!tourOpen || phase !== "steps") return;
    const measure = () => {
      const el = pathname === step.page ? document.querySelector(`[data-tour="${step.target}"]`) : null;
      setRect(el ? el.getBoundingClientRect() : null);
    };
    measure();
    const t = window.setInterval(measure, 200);
    window.addEventListener("resize", measure);
    return () => {
      window.clearInterval(t);
      window.removeEventListener("resize", measure);
    };
  }, [tourOpen, phase, step.target, step.page, pathname]);

  const hasRect = rect !== null;
  useLayoutEffect(() => {
    if (cardRef.current) setCardH(cardRef.current.offsetHeight);
  }, [i, phase, hasRect]);

  // The hands-on step moves on by itself once a decision is made.
  const decided = step.waitFor === "decision" && decisionCount > baseline;
  useEffect(() => {
    if (!tourOpen || phase !== "steps" || !decided) return;
    const t = window.setTimeout(next, 1200);
    return () => window.clearTimeout(t);
  }, [decided, tourOpen, phase, next]);

  useEffect(() => {
    if (!tourOpen || phase !== "steps") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        close(false);
      } else if (e.key === "ArrowRight" && !step.waitFor) {
        e.preventDefault();
        e.stopImmediatePropagation();
        next();
      } else if (e.key === "ArrowLeft" && i > 0) {
        e.preventDefault();
        e.stopImmediatePropagation();
        goTo(i - 1);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [tourOpen, phase, i, step.waitFor, next, goTo, close]);

  if (!tourOpen) return null;

  if (phase !== "steps") {
    const done = phase === "done";
    return (
      <Dialog open onOpenChange={(o) => !o && close(done)}>
        <DialogContent width={520} aria-describedby="tour-intro">
          <div className="flex flex-col px-10 pb-8 pt-10 max-sm:px-6">
            {done ? (
              <span className="flex size-11 items-center justify-center rounded-card bg-approved-solid text-on-solid">
                <Check className="size-5" strokeWidth={2} aria-hidden />
              </span>
            ) : (
              <WargMark size={52} />
            )}
            <D.Title className="mt-6 font-serif text-greeting font-medium text-ink">{done ? "You're ready." : `Welcome to Warg, ${me.name.split(" ")[0]}.`}</D.Title>
            <p id="tour-intro" className="mt-2 text-body text-ink-secondary">
              {done
                ? "That is the whole loop: decide what needs you, see each customer's story, and close the month with proof. Finish setup to point Warg at your own agents."
                : "A two-minute tour of the loop your team runs every day. You will decide one real action along the way."}
            </p>
            <ul className="mt-6 flex flex-col gap-3">
              {[
                { icon: Inbox, t: "Approve what needs a person", d: "In two keys, with the agent's case in front of you." },
                { icon: Users, t: "See one story per customer", d: "Every agent and vendor, every promise and payment." },
                { icon: ShieldCheck, t: "Close the month with proof", d: "Audits run on their own. You review the exceptions." },
              ].map((r) => (
                <li key={r.t} className="flex items-start gap-3">
                  <span className={cn("mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full [&_svg]:size-3.5", done ? "bg-approved-solid text-on-solid" : "border border-border text-ink-secondary")}>
                    {done ? <Check strokeWidth={3} aria-hidden /> : <r.icon aria-hidden />}
                  </span>
                  <span>
                    <span className="block text-body font-medium text-ink">{r.t}</span>
                    <span className="block text-small text-ink-secondary">{r.d}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex items-center gap-3">
              {done ? (
                <Button variant="primary" size="footer" block data-autofocus onClick={() => close(true)} icon={<CircleCheck />}>
                  Finish setup
                </Button>
              ) : (
                <>
                  <Button variant="ghost" size="footer" onClick={() => close(false)}>
                    Explore on my own
                  </Button>
                  <div className="flex-1" />
                  <Button
                    variant="primary"
                    size="footer"
                    data-autofocus
                    onClick={() => {
                      goTo(0);
                      setPhase("steps");
                    }}
                  >
                    Start the tour
                  </Button>
                </>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (typeof document === "undefined") return null;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let left = vw / 2 - W / 2;
  let top = vh / 2 - cardH / 2;
  if (rect) {
    const roomRight = vw - rect.right - 16 >= W + 16;
    const roomLeft = rect.left - 16 >= W + 16;
    if (step.side === "right" && roomRight) {
      left = rect.right + 20;
      top = rect.top + 8;
    } else if (step.side === "left" && roomLeft) {
      left = rect.left - W - 20;
      top = rect.top + 40;
    } else if (step.side === "top") {
      left = rect.left + rect.width / 2 - W / 2;
      top = rect.top - cardH - 24;
    } else if (step.side === "bottom") {
      left = rect.left + 24;
      top = rect.bottom + 20;
    } else {
      left = rect.right - W - 24;
      top = rect.top + 24;
    }
    left = Math.max(16, Math.min(left, vw - W - 16));
    top = Math.max(16, Math.min(top, vh - cardH - 16));
  }
  const hole = rect ? `M${rect.left - PAD} ${rect.top - PAD}h${rect.width + PAD * 2}v${rect.height + PAD * 2}h-${rect.width + PAD * 2}z` : "";
  const chapterIndex = chapters.indexOf(step.chapter);
  const inChapter = steps.filter((s) => s.chapter === step.chapter);
  const posInChapter = inChapter.indexOf(step) + 1;

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-70">
      {/* The scrim leaves the target uncovered and clickable, so the hands-on step can be done for real. */}
      <svg className="absolute inset-0 size-full" aria-hidden>
        <path fillRule="evenodd" fill="var(--scrim)" className="pointer-events-auto" d={`M0 0h${vw}v${vh}H0z ${hole}`} />
        {rect && <rect x={rect.left - PAD} y={rect.top - PAD} width={rect.width + PAD * 2} height={rect.height + PAD * 2} rx={12} fill="none" stroke="var(--accent)" strokeWidth={2} />}
      </svg>
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="false"
        data-tour-card
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        className="motion-dialog pointer-events-auto absolute flex flex-col rounded-card border border-border bg-panel p-5 text-ink shadow-dialog"
        data-state="open"
        style={{ left, top, width: W }}
      >
        <div className="flex items-center gap-2 text-label">
          {chapters.map((c, n) => (
            <span key={c} className={cn("flex items-center gap-2", n === chapterIndex ? "text-ink" : "text-ink-secondary")}>
              {n > 0 && <span aria-hidden className="inline-block h-3 w-px bg-border-strong" />}
              {n < chapterIndex ? (
                <span className="flex items-center gap-1">
                  <Check className="size-3 text-approved" aria-hidden strokeWidth={3} />
                  {c}
                </span>
              ) : (
                c
              )}
            </span>
          ))}
        </div>
        <div className="mt-3 flex gap-1" aria-hidden>
          {steps.map((_, n) => (
            <span key={n} className={cn("h-1 flex-1 rounded-full", n < i ? "bg-ink" : n === i ? "bg-accent" : "bg-border")} />
          ))}
        </div>
        <h2 id="tour-title" className="mt-4 text-heading font-medium">
          {decided ? "Decided." : step.title}
        </h2>
        <p id="tour-body" className="mt-1.5 text-body text-ink-secondary [&_kbd]:mx-0.5">
          {decided ? "It is recorded with your reason, and the next action is already open. Next, the customer behind it." : step.body}
        </p>
        <p className="sr-only" aria-live="polite">
          {step.chapter}, step {posInChapter} of {inChapter.length}.
        </p>
        <div className="mt-5 flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => close(false)}>
            Exit tour
          </Button>
          <div className="flex-1" />
          {i > 0 && (
            <Button size="sm" onClick={() => goTo(i - 1)}>
              Back
            </Button>
          )}
          {step.waitFor && !decided ? (
            <Button size="sm" onClick={next}>
              Skip this step
            </Button>
          ) : (
            <Button size="sm" variant="primary" onClick={next}>
              {i < steps.length - 1 ? "Next" : "Finish"}
            </Button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
