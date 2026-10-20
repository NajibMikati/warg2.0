"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useReducedMotion } from "./use-reduced-motion";

/**
 * Camera: zooms the whole mockup toward the part that matters, then back out for the result.
 * Spec: 03-MOTION.md 4.13. Everything inside (window, pointer, results) moves together.
 *
 * focus: id of an element inside marked [data-camera-target="<id>"], or null for the wide shot.
 * Zoom in 800ms, zoom out 600ms (exits faster than entries), strong ease-in-out, max scale 1.18.
 * The content always covers the frame: it never pans past an edge.
 */
export function Camera({
  focus,
  scale = 1.14,
  children,
}: {
  focus: string | null;
  scale?: number;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const frameRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const current = useRef("translate(0px, 0px) scale(1)");
  const armed = useRef(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      armed.current = true;
    });
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const frame = frameRef.current;
    const stage = stageRef.current;
    if (!frame || !stage) return;

    let next = "translate(0px, 0px) scale(1)";
    // Below 900px the window is cropped to its focus area already, so the camera holds still.
    const narrow = window.matchMedia("(max-width: 899px)").matches;
    if (focus && !reduced && !narrow) {
      const target = stage.querySelector<HTMLElement>(`[data-camera-target="${focus}"]`);
      if (target) {
        const s = Math.min(scale, 1.18);
        const W = frame.clientWidth;
        const H = frame.clientHeight;
        // Unscaled position of the target inside the stage.
        const k = stage.getBoundingClientRect().width / stage.offsetWidth || 1;
        const sr = stage.getBoundingClientRect();
        const tr = target.getBoundingClientRect();
        const cx = (tr.left - sr.left + tr.width / 2) / k;
        const cy = (tr.top - sr.top + tr.height / 2) / k;
        const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
        const tx = clamp(W / 2 - cx * s, W - W * s, 0);
        const ty = clamp(H / 2 - cy * s, H - H * s, 0);
        next = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${s})`;
      }
    }
    if (next === current.current) return;

    // The first commit carries the server's final state: jump, never animate it.
    if (!armed.current || reduced) {
      stage.style.transform = next;
      current.current = next;
      return;
    }
    const zoomingIn = next !== "translate(0px, 0px) scale(1)";
    stage.animate([{ transform: current.current }, { transform: next }], {
      duration: zoomingIn ? 800 : 600,
      easing: "cubic-bezier(0.77, 0, 0.175, 1)",
      fill: "forwards",
    });
    current.current = next;
  }, [focus, scale, reduced]);

  return (
    <div ref={frameRef} className="relative size-full overflow-hidden">
      <div ref={stageRef} className="relative size-full" style={{ transformOrigin: "0 0", willChange: "transform" }}>
        {children}
      </div>
    </div>
  );
}
