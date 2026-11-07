"use client";

import { useEffect, useRef, type RefObject } from "react";
import { hitsCursor, poof } from "./poof";
import { useReducedMotion } from "./use-reduced-motion";

type Point = { x: number; y: number };

export type PointerProps = {
  /** The mockup root. Targets are found inside it by [data-pointer-target="<id>"]. */
  rootRef: RefObject<HTMLElement | null>;
  /** Target to travel to. null keeps the pointer where it is (or hidden before the first move). */
  target: string | null;
  /** Flip to true to click the current target. */
  pressed: boolean;
  /** Flip to true after the last action: drift away and fade out. */
  leaving: boolean;
  /** The person's first name, shown in a tag beside the tip, like a multiplayer cursor. */
  label?: string;
  /** The tag's color, one per person. */
  tone?: string;
};

const EASE_MOVE = "cubic-bezier(.35, 0, .45, 1)";

/**
 * Target point in the pointer's own (unscaled) coordinate space. Scale-aware, so it stays exact
 * when the pointer lives inside a zooming <Camera>.
 */
function centerOf(base: HTMLElement, target: Element): Point {
  const r = base.getBoundingClientRect();
  const k = r.width / base.offsetWidth || 1;
  const t = target.getBoundingClientRect();
  // Aim slightly left of center and a bit low, where a person's pointer tip rests on a button.
  return { x: (t.left - r.left + t.width * 0.45) / k, y: (t.top - r.top + t.height * 0.6) / k };
}

/** Points along a quadratic curve from a to b, bowed perpendicular to the path by 5% of its length: a hand, not a swoop. */
function arc(a: Point, b: Point, samples = 16): Point[] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const bow = len * 0.05;
  const c = { x: (a.x + b.x) / 2 + (-dy / len) * bow, y: (a.y + b.y) / 2 + (dx / len) * bow };
  const pts: Point[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const u = 1 - t;
    pts.push({ x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y });
  }
  return pts;
}

/**
 * A scripted pointer that moves to elements inside a mockup and clicks them.
 * Spec: 03-MOTION.md section 4.12. Hidden under reduced motion and below 768px.
 */
export function ScriptedPointer({ rootRef, target, pressed, leaving, label, tone = "var(--ink)" }: PointerProps) {
  const reduced = useReducedMotion();
  // The pointer shows on every screen size: on a phone it is what makes each change read as caused by a person.
  const wide = true;
  const moverRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const pos = useRef<Point | null>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  const labelRef = useRef<HTMLSpanElement>(null);
  /** Clicked away: it stays gone for the rest of this run, and comes back when the mockup plays again. */
  const dismissed = useRef(false);

  // Clicking the cursor sends it off in a puff. The mockup takes no input, so the click lands on its root.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || reduced) return;
    const onDown = (e: PointerEvent) => {
      const mover = moverRef.current;
      const body = bodyRef.current;
      if (dismissed.current || !mover || !body || Number(getComputedStyle(mover).opacity) < 0.1) return;
      if (!hitsCursor(body, e.clientX, e.clientY)) return;
      dismissed.current = true;
      root.querySelectorAll("[data-pointer-hover]").forEach((n) => n.removeAttribute("data-pointer-hover"));
      // The mockup stops where it is, as the live windows' tours do (useCueTimeline listens for this).
      root.dispatchEvent(new CustomEvent("cursor-dismiss"));
      void poof(body, body.parentElement ?? mover, tone).then(() => {
        mover.getAnimations().forEach((a) => a.cancel());
        mover.style.opacity = "0";
        body.getAnimations().forEach((a) => a.cancel());
        pos.current = null;
      });
    };
    root.addEventListener("pointerdown", onDown);
    return () => root.removeEventListener("pointerdown", onDown);
  }, [rootRef, reduced, tone]);

  // The first render carries the server's final state (every cue fired). Ignore it: the pointer only
  // reacts to cue changes that happen after mount, once the timeline has reset and started playing.
  const armed = useRef(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      armed.current = true;
    });
    return () => cancelAnimationFrame(id);
  }, []);

  // Travel.
  useEffect(() => {
    const root = rootRef.current;
    const mover = moverRef.current;
    if (!armed.current || !root || !mover || reduced || !wide) return;
    if (!target) {
      // The timeline rewound (the mockup left the screen): hide the pointer and start the next run from off screen.
      dismissed.current = false;
      if (pos.current) {
        mover.getAnimations().forEach((a) => a.cancel());
        mover.style.opacity = "0";
        pos.current = null;
      }
      return;
    }
    if (dismissed.current) return;
    const el = root.querySelector(`[data-pointer-target="${target}"]`);
    if (!el) return;

    const base = (mover.offsetParent as HTMLElement | null) ?? root;
    const to = centerOf(base, el);
    // Near the right edge, the name sits to the left of the pointer, so the panel's edge never cuts it off.
    const flip = to.x > base.offsetWidth - 84;
    if (labelRef.current) Object.assign(labelRef.current.style, flip ? { left: "auto", right: "10px" } : { left: "14px", right: "auto" });
    const from = pos.current ?? { x: base.offsetWidth * 0.86, y: base.offsetHeight + 24 };
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const duration = Math.min(1050, Math.max(520, 360 + distance * 0.75));

    const frames: Keyframe[] = arc(from, to).map((p, i, all) => ({
      transform: `translate3d(${p.x}px, ${p.y}px, 0)`,
      opacity: pos.current ? 1 : Math.min(1, (i / all.length) * 4),
    }));
    const anim = mover.animate(frames, { duration, easing: EASE_MOVE, fill: "forwards" });
    pos.current = to;

    root.querySelectorAll("[data-pointer-hover]").forEach((n) => n.removeAttribute("data-pointer-hover"));
    anim.onfinish = () => {
      hoverTimer.current = window.setTimeout(() => el.setAttribute("data-pointer-hover", "true"), 60);
    };
    return () => {
      window.clearTimeout(hoverTimer.current);
      anim.onfinish = null;
    };
  }, [rootRef, target, reduced, wide]);

  // Click.
  useEffect(() => {
    const root = rootRef.current;
    const body = bodyRef.current;
    if (!armed.current || dismissed.current || !pressed || !root || !body || !target || reduced || !wide) return;
    const el = root.querySelector(`[data-pointer-target="${target}"]`);
    body.animate(
      [{ transform: "scale(1)" }, { transform: "scale(0.88)", offset: 0.4 }, { transform: "scale(1)" }],
      { duration: 180, easing: "cubic-bezier(.25, 1, .5, 1)" },
    );
    // Where the press landed, for a moment, so the click reads even when the change it causes is small.
    const ripple = document.createElement("span");
    ripple.className = "pointer-ripple";
    moverRef.current?.prepend(ripple);
    window.setTimeout(() => ripple.remove(), 500);
    el?.setAttribute("data-pointer-pressed", "true");
    const t = window.setTimeout(() => el?.removeAttribute("data-pointer-pressed"), 120);
    return () => {
      window.clearTimeout(t);
      el?.removeAttribute("data-pointer-pressed");
    };
  }, [pressed, rootRef, target, reduced, wide]);

  // Leave.
  useEffect(() => {
    const mover = moverRef.current;
    const root = rootRef.current;
    if (!armed.current || dismissed.current || !leaving || !mover || !pos.current || reduced || !wide) return;
    root?.querySelectorAll("[data-pointer-hover]").forEach((n) => n.removeAttribute("data-pointer-hover"));
    const { x, y } = pos.current;
    mover.animate(
      [
        { transform: `translate3d(${x}px, ${y}px, 0)`, opacity: 1 },
        { transform: `translate3d(${x + 40}px, ${y + 40}px, 0)`, opacity: 0 },
      ],
      { duration: 300, easing: "cubic-bezier(.25, 1, .5, 1)", fill: "forwards" },
    );
    pos.current = null;
  }, [leaving, rootRef, reduced, wide]);

  if (reduced || !wide) return null;

  return (
    <div
      ref={moverRef}
      aria-hidden
      style={{ position: "absolute", left: 0, top: 0, opacity: 0, pointerEvents: "none", zIndex: 30 }}
    >
      {/* Drawn a quarter larger than life, the same as the live windows' pointer. */}
      <div style={{ transformOrigin: "2px 2px", transform: "scale(1.25)" }}>
      <div ref={bodyRef} style={{ transformOrigin: "2px 2px" }}>
        <svg width="18" height="18" viewBox="0 0 18 18" style={{ display: "block", filter: "drop-shadow(0 1px 2px rgba(0,0,0,.18))" }}>
          <path
            d="M2.2 1.6 15.4 8.4c.6.3.5 1.2-.1 1.4l-5.3 1.5-2.4 5c-.3.6-1.2.6-1.4-.1L1.2 2.6c-.2-.7.4-1.3 1-1Z"
            fill={tone}
            stroke="var(--panel, white)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
        {label ? (
          <span
            ref={labelRef}
            style={{
              position: "absolute",
              left: 14,
              top: 18,
              padding: "2px 6px",
              borderRadius: 9999,
              background: tone,
              color: "white",
              fontWeight: 500,
              fontSize: 11,
              lineHeight: "14px",
              whiteSpace: "nowrap",
            }}
          >
            {label}
          </span>
        ) : null}
      </div>
      </div>
    </div>
  );
}
