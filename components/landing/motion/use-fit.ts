"use client";

import { useLayoutEffect, type RefObject } from "react";

/**
 * A product window keeps its exact layout and is scaled down as a whole whenever its panel is narrower than it,
 * never cropped or reflowed, so every edge and corner of the screen stays in view. The panel takes the scaled
 * height so nothing below it moves.
 */
export function useFit(ref: RefObject<HTMLElement | null>, width: number, height: number, enabled = true) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!enabled) {
      if (el) {
        el.style.transform = "";
        const panel = el.closest<HTMLElement>("[data-cue-trigger]");
        if (panel) panel.style.height = "";
      }
      return;
    }
    const panel = el?.closest<HTMLElement>("[data-cue-trigger]");
    if (!el || !panel) return;
    const mq = window.matchMedia("(max-width: 899px)");
    const fit = () => {
      const s = Math.min(1, panel.clientWidth / width);
      if (s >= 1) {
        el.style.transform = "";
        el.style.transformOrigin = "";
        panel.style.height = "";
        return;
      }
      el.style.transformOrigin = "0 0";
      el.style.transform = `scale(${s.toFixed(4)})`;
      panel.style.height = `${Math.round(height * s)}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(panel);
    mq.addEventListener("change", fit);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", fit);
    };
  }, [ref, width, height, enabled]);
}
