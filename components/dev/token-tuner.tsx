"use client";

import { useControls } from "leva";
import { useEffect } from "react";

/** Development only. Tunes radius tokens live by writing CSS variables on the root. */
export default function TokenTuner() {
  const v = useControls("Tokens", {
    control: { value: 8, min: 0, max: 12, step: 1 },
    card: { value: 12, min: 0, max: 16, step: 1 },
    dialog: { value: 16, min: 0, max: 20, step: 1 },
  });
  useEffect(() => {
    const s = document.documentElement.style;
    s.setProperty("--radius-control", `${v.control}px`);
    s.setProperty("--radius-card", `${v.card}px`);
    s.setProperty("--radius-dialog", `${v.dialog}px`);
  }, [v.control, v.card, v.dialog]);
  return null;
}
