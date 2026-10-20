import type { CSSProperties } from "react";

/**
 * Feature windows sit 48px from the panel's top and left and run off its right and bottom edges, like Cursor's,
 * so the window reads as larger than its panel. Content keeps a right margin so nothing it needs is cut.
 */
export const FEATURE_FRAME = { width: 840, height: 680 } as const;
export type Side = "right" | "left";

export function windowPlace(_side: Side, width = 800, height = 660): CSSProperties {
  return { left: 48, top: 48, width, height };
}
