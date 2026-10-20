"use client";

import { useLayoutEffect, type RefObject } from "react";

/**
 * Below 900px a product window keeps its exact desktop layout and is scaled down as a whole to fit its panel's
 * width, never cropped or reflowed. The panel takes the scaled height so nothing below it moves.
 */
export function useFit(ref: RefObject<HTMLElement | null>, width: number, height: number) {
  useLayoutEffect(() => {
    const el = ref.current;
    const panel = el?.closest<HTMLElement>("[data-cue-trigger]");
    if (!el || !panel) return;
    const mq = window.matchMedia("(max-width: 899px)");
    const fit = () => {
      if (!mq.matches) {
        el.style.transform = "";
        el.style.transformOrigin = "";
        panel.style.height = "";
        return;
      }
      const s = Math.min(1, panel.clientWidth / width);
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
  }, [ref, width, height]);
}
