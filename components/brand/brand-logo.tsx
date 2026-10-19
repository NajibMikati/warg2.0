import { cn } from "@/lib/cn";
import { brandFor } from "@/lib/brands";

const sizes = { 16: "size-4 rounded-tiny", 20: "size-5 rounded-tiny", 24: "size-6 rounded-tiny", 32: "size-8 rounded-control", 40: "size-10 rounded-control" } as const;

/** A brand mark on a light tile, like an app icon. The tile stays light in both themes so every mark reads. */
export function BrandLogo({ name, size = 32, className }: { name: string; size?: keyof typeof sizes; className?: string }) {
  const b = brandFor(name);
  const glyph = size <= 20 ? "55%" : "58%";
  return (
    <span
      role="img"
      aria-label={b?.name ?? name}
      className={cn("inline-flex shrink-0 items-center justify-center", b?.path ? "border border-border bg-logo-tile" : "avatar-shine", sizes[size], className)}
      style={b?.path ? undefined : { background: b?.color ?? "var(--ink-secondary)" }}
    >
      {b?.path ? (
        <svg viewBox="0 0 24 24" width={glyph} height={glyph} aria-hidden>
          <path d={b.path} fill={b.color} />
        </svg>
      ) : (
        <span className={cn("font-semibold leading-none text-on-solid", size <= 20 ? "text-avatar" : size <= 24 ? "text-micro" : "text-body")}>
          {(b?.name ?? name).replace(/[^A-Za-z]/g, "").slice(0, 1)}
        </span>
      )}
    </span>
  );
}
