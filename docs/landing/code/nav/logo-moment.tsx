"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Wraps Warg's CURRENT logo (pass the real logo component as children; do not redraw it here).
 * Our version of Cursor's one-time cube tumble: on the first scroll of a page view, the mark is
 * revealed left to right with a clip-path wipe and a 4px settle. 650ms, strong ease-in-out.
 * Plays once. Skipped under reduced motion. If the new logo is stroke-based, a stroke draw
 * (stroke-dashoffset) is an equally good choice; record which in DECISIONS.md.
 */
export function LogoMoment({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current;
    if (!el) return;
    let played = false;
    const play = () => {
      if (played || window.scrollY <= 8) return;
      played = true;
      window.removeEventListener("scroll", play);
      el.animate(
        [
          { clipPath: "inset(0 100% 0 0)", transform: "translateX(-4px)" },
          { clipPath: "inset(0 0 0 0)", transform: "translateX(0)" },
        ],
        { duration: 650, easing: "cubic-bezier(0.77, 0, 0.175, 1)", fill: "both" },
      );
    };
    window.addEventListener("scroll", play, { passive: true });
    return () => window.removeEventListener("scroll", play);
  }, []);

  return (
    <span ref={ref} className="inline-flex">
      {children}
    </span>
  );
}
