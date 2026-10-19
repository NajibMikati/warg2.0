"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button, Kbd } from "@/components/ui";
import { useAppState } from "@/lib/store";

type Step = { target: string; page: string; title: string; body: React.ReactNode; side: "right" | "left" | "top" | "bottom" | "inside" };

const steps: Step[] = [
  {
    target: "queue",
    page: "/approvals",
    side: "right",
    title: "Everything waiting for you",
    body: "Actions your agents want to take, from every vendor, oldest first. The circle on the right selects an action for bulk approval.",
  },
  {
    target: "review",
    page: "/approvals",
    side: "inside",
    title: "The agent makes its case",
    body: "What it wants to do, its own reasoning, why it needs a person, the customer's history, and the evidence it used.",
  },
  {
    target: "decide",
    page: "/approvals",
    side: "top",
    title: "Decide in two keys",
    body: (
      <>
        Press <Kbd>A</Kbd> then <Kbd>Enter</Kbd> to approve with the suggested reason. <Kbd>R</Kbd> rejects and <Kbd>E</Kbd> offers a safer version. Every decision is recorded with its reason.
      </>
    ),
  },
  {
    target: "nav-customers",
    page: "/approvals",
    side: "right",
    title: "One story per customer",
    body: "Every action, message, promise, and payment, across every agent and vendor, on one page per customer.",
  },
  {
    target: "nav-audits",
    page: "/approvals",
    side: "right",
    title: "Audits run on their own",
    body: "Warg matches money against Stripe, Shopify, and NetSuite and checks every customer conversation. You only review exceptions, then sign off the month.",
  },
];

const PAD = 6;

/** A short coach-mark tour. It highlights one real element at a time and never animates in a loop. */
export function Tour() {
  const { tourOpen, setTourOpen, setTourSeen } = useAppState();
  const router = useRouter();
  const pathname = usePathname();
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [cardH, setCardH] = useState(180);
  const cardRef = useRef<HTMLDivElement>(null);
  // Re-measure the card when the step changes, so it can sit above or beside its target.
  useLayoutEffect(() => {
    if (cardRef.current) setCardH(cardRef.current.offsetHeight);
  }, [i, tourOpen]);
  const step = steps[i]!;

  const close = useCallback(() => {
    setTourOpen(false);
    setTourSeen(true);
    setI(0);
  }, [setTourOpen, setTourSeen]);

  useEffect(() => {
    if (tourOpen && pathname !== step.page) router.push(step.page);
  }, [tourOpen, pathname, step.page, router]);

  useLayoutEffect(() => {
    if (!tourOpen) return;
    const measure = () => {
      const el = document.querySelector(`[data-tour="${step.target}"]`);
      setRect(el ? el.getBoundingClientRect() : null);
    };
    measure();
    const t = window.setInterval(measure, 250);
    window.addEventListener("resize", measure);
    return () => {
      window.clearInterval(t);
      window.removeEventListener("resize", measure);
    };
  }, [tourOpen, step.target, pathname]);

  useEffect(() => {
    if (!tourOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        e.stopPropagation();
        if (i < steps.length - 1) setI(i + 1);
        else close();
      } else if (e.key === "ArrowLeft" && i > 0) {
        e.preventDefault();
        e.stopPropagation();
        setI(i - 1);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [tourOpen, i, close]);

  if (!tourOpen || typeof document === "undefined") return null;

  const W = 320;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let left = vw / 2 - W / 2;
  let top = vh / 2 - 100;
  if (rect) {
    const roomRight = vw - rect.right - 16 >= W + 16;
    const roomLeft = rect.left - 16 >= W + 16;
    if (step.side === "right" && roomRight) {
      left = rect.right + 16;
      top = rect.top + 8;
    } else if (step.side === "inside") {
      left = rect.right - W - 24;
      top = rect.top + 64;
    } else if (step.side === "left" && roomLeft) {
      left = rect.left - W - 16;
      top = rect.top + 40;
    } else if (step.side === "top") {
      left = rect.left + rect.width / 2 - W / 2;
      top = rect.top - cardH - 20;
    } else if (step.side === "bottom") {
      left = rect.left;
      top = rect.bottom + 16;
    } else {
      // No room beside a large target: sit inside its top-left corner.
      left = rect.left + 24;
      top = rect.top + 24;
    }
    left = Math.max(16, Math.min(left, vw - W - 16));
    top = Math.max(16, Math.min(top, vh - cardH - 16));
  }

  const hole = rect ? `M${rect.left - PAD} ${rect.top - PAD}h${rect.width + PAD * 2}v${rect.height + PAD * 2}h-${rect.width + PAD * 2}z` : "";

  return createPortal(
    <div className="fixed inset-0 z-70" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body">
      <svg className="absolute inset-0 size-full" aria-hidden onClick={close}>
        <path fillRule="evenodd" fill="var(--scrim)" d={`M0 0h${vw}v${vh}H0z ${hole}`} />
        {rect && <rect x={rect.left - PAD} y={rect.top - PAD} width={rect.width + PAD * 2} height={rect.height + PAD * 2} rx={10} fill="none" stroke="var(--accent)" strokeWidth={2} />}
      </svg>
      <div
        ref={cardRef}
        className="motion-dialog absolute flex flex-col gap-3 rounded-card border border-border bg-panel p-5 text-ink shadow-dialog"
        data-state="open"
        style={{ left, top, width: W }}
      >
        <p className="tabular text-label text-ink-secondary">
          {i + 1} of {steps.length}
        </p>
        <h2 id="tour-title" className="text-heading font-medium">
          {step.title}
        </h2>
        <p id="tour-body" className="text-body text-ink-secondary [&_kbd]:mx-0.5">
          {step.body}
        </p>
        <div className="mt-1 flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={close}>
            Skip tour
          </Button>
          <div className="flex-1" />
          {i > 0 && (
            <Button size="sm" onClick={() => setI(i - 1)}>
              Back
            </Button>
          )}
          <Button size="sm" variant="primary" autoFocus onClick={() => (i < steps.length - 1 ? setI(i + 1) : close())}>
            {i < steps.length - 1 ? "Next" : "Finish"}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
