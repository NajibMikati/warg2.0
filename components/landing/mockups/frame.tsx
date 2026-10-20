import type { CSSProperties } from "react";

/**
 * Feature windows sit 56px from the top and from the side nearest the text, and bleed about 20px off the far edge,
 * so the window reads as larger than its panel without hiding any of its content.
 */
export const FEATURE_FRAME = { width: 870, height: 680 } as const;
export type Side = "right" | "left";

export function windowPlace(side: Side, width = 830, height = 640): CSSProperties {
  return side === "right" ? { left: 56, top: 56, width, height } : { left: -16, top: 56, width, height };
}
