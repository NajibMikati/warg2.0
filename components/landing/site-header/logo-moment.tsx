"use client";

import { useEffect, useRef } from "react";
import { WargMark } from "@/components/brand/warg-mark";

const RATIO = 512 / 360;
const STRIPS = 28;

/**
 * The ribbon, flowing. The mark is cut into thin vertical strips and a wave runs through them from left to right,
 * each strip rising and dipping a moment after the one before, so the ribbon ripples like a strip of
 * cloth moving through air. Plays once when the page loads and again whenever the logo is hovered. The wordmark
 * beside it never moves. Skipped under reduced motion.
 */
export function RibbonMark({ size = 22 }: { size?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const width = Math.round(size * RATIO);
  const strip = width / STRIPS;

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const strips = [...el.querySelectorAll<HTMLElement>("[data-strip]")];
    let running = false;
    const flow = () => {
      if (running) return;
      running = true;
      el.dataset.flowing = "";
      // A travelling sine wave: neighbouring strips are only a few degrees of phase apart, so the ribbon bends
      // smoothly instead of breaking into steps.
      const anims = strips.map((s, i) =>
        s.animate(
          [
            { transform: "translateY(0px) scaleY(1)" },
            { transform: `translateY(${(-size * 0.13).toFixed(2)}px) scaleY(0.94)`, offset: 0.25 },
            { transform: `translateY(${(size * 0.09).toFixed(2)}px) scaleY(1.04)`, offset: 0.6 },
            { transform: "translateY(0px) scaleY(1)" },
          ],
          { duration: 1500, delay: i * 26, easing: "ease-in-out" },
        ),
      );
      void Promise.all(anims.map((a) => a.finished)).finally(() => {
        running = false;
        delete el.dataset.flowing;
      });
    };
    const t = window.setTimeout(flow, 450);
    const link = el.closest("a") ?? el;
    link.addEventListener("pointerenter", flow);
    return () => {
      window.clearTimeout(t);
      link.removeEventListener("pointerenter", flow);
    };
  }, [size]);

  return (
    <span ref={ref} aria-hidden className="ribbon" style={{ width, height: size }}>
      {/* At rest the ribbon is one solid image; the strips take over only while it flows. */}
      <WargMark size={size} className="ribbon__still" />
      {Array.from({ length: STRIPS }, (_, i) => (
        <span
          key={i}
          data-strip=""
          className="ribbon__strip"
          style={{ left: i * strip, width: strip + 1, height: size, backgroundSize: `${width}px ${size}px`, backgroundPosition: `${-i * strip}px 0` }}
        />
      ))}
    </span>
  );
}
