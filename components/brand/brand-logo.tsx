import { Code2, Plug } from "lucide-react";
import { cn } from "@/lib/cn";
import { brandFor } from "@/lib/brands";

const sizes = {
  16: "size-4 rounded-tiny",
  20: "size-5 rounded-tiny",
  24: "size-6 rounded-tiny",
  32: "size-8 rounded-control",
  40: "size-10 rounded-control",
} as const;

/**
 * A brand's real mark on a light tile, like an app icon. Full app icons fill the tile.
 * Things that are not brands (an in-house agent, the Warg API) get a plain glyph, never letters.
 */
export function BrandLogo({ name, size = 32, className }: { name: string; size?: keyof typeof sizes; className?: string }) {
  const b = brandFor(name);
  const tile = cn("inline-flex shrink-0 items-center justify-center overflow-hidden", sizes[size], className);
  const inner = size <= 20 ? "62%" : "60%";

  if (b?.src && b.fill) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={b.src} alt={b.name} width={size} height={size} className={cn(tile, "avatar-shine object-cover")} />;
  }
  if (b?.src) {
    return (
      <span role="img" aria-label={b.name} className={cn(tile, "border border-border bg-logo-tile")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={b.src} alt="" style={{ width: inner, height: inner }} className="object-contain" />
      </span>
    );
  }
  if (b?.path) {
    return (
      <span role="img" aria-label={b.name} className={cn(tile, "border border-border bg-logo-tile")}>
        <svg viewBox="0 0 24 24" width={inner} height={inner} aria-hidden>
          <path d={b.path} fill={b.color} />
        </svg>
      </span>
    );
  }
  const Glyph = /api|custom/i.test(name) ? Code2 : Plug;
  return (
    <span role="img" aria-label={name} className={cn(tile, "border border-border bg-logo-tile text-ink-secondary [&_svg]:size-[55%]")}>
      <Glyph aria-hidden strokeWidth={1.5} />
    </span>
  );
}
