"use client";

import { useEffect, useRef } from "react";
import { WargMark } from "@/components/brand/warg-mark";

/**
 * The ribbon, flowing. One continuous motion, like a short logo film: the ribbon lifts, twists one way and back as
 * if caught by air, and settles, while a soft band of light travels along it. 1.6s, played when the page loads and
 * whenever the logo is hovered (never while it is already playing). The wordmark beside it never moves.
 * Skipped under reduced motion.
 */
export function RibbonMark({ size = 22 }: { size?: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const body = el.querySelector<HTMLElement>("[data-ribbon-body]");
    const shine = el.querySelector<HTMLElement>("[data-ribbon-shine]");
    if (!body || !shine) return;
    let playing = false;
    const flow = () => {
      if (playing) return;
      playing = true;
      const lift = size * 0.12;
      const a = body.animate(
        [
          { transform: "perspective(140px) translateY(0) rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale(1)", offset: 0 },
          { transform: `perspective(140px) translateY(${-lift}px) rotateX(14deg) rotateY(-28deg) rotateZ(-4deg) scale(0.96)`, offset: 0.28 },
          { transform: `perspective(140px) translateY(${lift * 0.5}px) rotateX(-10deg) rotateY(22deg) rotateZ(3deg) scale(1.03)`, offset: 0.58 },
          { transform: `perspective(140px) translateY(${-lift * 0.2}px) rotateX(4deg) rotateY(-6deg) rotateZ(-1deg) scale(1)`, offset: 0.82 },
          { transform: "perspective(140px) translateY(0) rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale(1)", offset: 1 },
        ],
        { duration: 1600, easing: "cubic-bezier(0.37, 0, 0.18, 1)" },
      );
      shine.animate(
        [
          { transform: "translateX(-120%)", opacity: 0 },
          { opacity: 1, offset: 0.25 },
          { opacity: 1, offset: 0.7 },
          { transform: "translateX(120%)", opacity: 0 },
        ],
        { duration: 1300, delay: 200, easing: "cubic-bezier(0.45, 0, 0.25, 1)" },
      );
      void a.finished.finally(() => {
        playing = false;
      });
    };
    const t = window.setTimeout(flow, 350);
    const link = el.closest("a") ?? el;
    link.addEventListener("pointerenter", flow);
    return () => {
      window.clearTimeout(t);
      link.removeEventListener("pointerenter", flow);
    };
  }, [size]);

  return (
    <span ref={ref} aria-hidden className="ribbon" style={{ height: size }}>
      <span data-ribbon-body="" className="ribbon__body">
        <WargMark size={size} />
        {/* A band of light, clipped to the ribbon's own shape. */}
        <span className="ribbon__mask">
          <span data-ribbon-shine="" className="ribbon__shine" />
        </span>
      </span>
    </span>
  );
}
