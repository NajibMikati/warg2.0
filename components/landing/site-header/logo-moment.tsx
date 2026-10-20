"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Warg's version of Cursor's one-time cube tumble: on the first scroll of a page view, the ribbon turns once about
 * its vertical axis, as if a folded strip were flipped over, and settles. 1.3s, strong ease-in-out, with a light
 * dip in scale at the half turn so it reads as depth. Wraps the mark only; the wordmark never moves.
 * Plays once. Skipped under reduced motion.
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
          { transform: "perspective(120px) rotateY(0deg) scale(1)" },
          { transform: "perspective(120px) rotateY(180deg) scale(0.86)", offset: 0.5 },
          { transform: "perspective(120px) rotateY(360deg) scale(1)" },
        ],
        { duration: 1300, easing: "cubic-bezier(0.65, 0, 0.35, 1)" },
      );
    };
    window.addEventListener("scroll", play, { passive: true });
    return () => window.removeEventListener("scroll", play);
  }, []);

  return (
    <span ref={ref} className="inline-flex" style={{ transformStyle: "preserve-3d" }}>
      {children}
    </span>
  );
}
