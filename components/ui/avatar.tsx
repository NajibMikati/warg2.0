import { Bot, Headphones, KeyRound, Megaphone, Package, Phone, RotateCcw, Tag, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { BrandLogo } from "@/components/brand/brand-logo";

const glyphs: Record<string, LucideIcon> = { phone: Phone, support: Headphones, sales: Tag, procurement: Package, it: KeyRound, marketing: Megaphone, returns: RotateCcw, bot: Bot };

/** Which glyph an agent wears, from what it does. No letters: agents read like app icons. */
function agentGlyphKey(name: string) {
  const n = name.toLowerCase();
  if (n.includes("phone") || n.includes("voice") || n.includes("call")) return "phone";
  if (n.includes("support") || n.includes("service") || n.includes("help")) return "support";
  if (n.includes("sales") || n.includes("discount") || n.includes("deal")) return "sales";
  if (n.includes("procure") || n.includes("purchas") || n.includes("supply")) return "procurement";
  if (n.startsWith("it ") || n.includes("access") || n.includes("security")) return "it";
  if (n.includes("market") || n.includes("email") || n.includes("campaign")) return "marketing";
  if (n.includes("return") || n.includes("refund")) return "returns";
  return "bot";
}

function AgentGlyph({ name, size }: { name: string; size: number }) {
  const Icon = glyphs[agentGlyphKey(name)]!;
  const px = glyphPx[size] ?? Math.round(size * 0.42);
  // Sized inline: a parent that sizes its icons (the sidebar, menus) must never stretch the glyph to fill the tile.
  return <Icon aria-hidden strokeWidth={size >= 32 ? 1.75 : 2} style={{ width: px, height: px, flex: "none" }} />;
}

/** About 42% of the tile, so the glyph sits inside it like an app icon instead of filling it. */
const glyphPx: Record<number, number> = { 16: 8, 20: 9, 24: 10, 28: 12, 32: 13, 40: 16, 56: 22 };

const sizes = {
  16: "size-4 text-avatar",
  20: "size-5 text-avatar",
  24: "size-6 text-micro",
  28: "size-7 text-label",
  32: "size-8 text-label",
  40: "size-10 text-body",
  56: "size-14 text-title",
} as const;
export type AvatarSize = keyof typeof sizes;

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : "")).toUpperCase();
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** People are circles: an Apple Contacts style monogram, one hue per person, or their photo. */
export function Avatar({ name, src, size = 28, className, pending }: { name: string; src?: string; size?: AvatarSize; className?: string; pending?: boolean }) {
  if (pending) {
    return <span aria-hidden className={cn("inline-block shrink-0 rounded-full border border-dashed border-border-control", sizes[size], className)} />;
  }
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        "avatar-person inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full font-medium tracking-wide text-ink-secondary",
        sizes[size],
        className,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        <span aria-hidden>{size >= 20 ? initials(name) : initials(name).slice(0, 1)}</span>
      )}
    </span>
  );
}

/** Every agent wears the same calm tile; its glyph, not a color, says what it does. */
export function agentHue(id: string) {
  void id;
  return "avatar-agent";
}

const agentRadius: Record<AvatarSize, string> = {
  16: "rounded-tiny",
  20: "rounded-tiny",
  24: "rounded-tiny",
  28: "rounded-control",
  32: "rounded-control",
  40: "rounded-card",
  56: "rounded-dialog",
};

/** Agents are rounded squares, like app icons, so a person and an agent are never confused. */
export function AgentAvatar({
  id,
  name,
  size = 28,
  className,
  vendor,
}: {
  id: string;
  name: string;
  size?: AvatarSize;
  className?: string;
  /** Vendor name, shown as a small logo badge on larger avatars. */
  vendor?: string;
}) {
  const showBadge = vendor && vendor !== "In-house" && size >= 32;
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <span
        role="img"
        aria-label={vendor ? `${name}, ${vendor}` : name}
        className={cn("inline-flex select-none items-center justify-center font-semibold text-ink-secondary", agentHue(id), sizes[size], agentRadius[size])}
      >
        <AgentGlyph name={name} size={size} />
      </span>
      {showBadge && <BrandLogo name={vendor} size={16} className="absolute -bottom-1 -right-1 ring-2 ring-panel" />}
    </span>
  );
}

/** Up to three overlapping avatars, then "+n". */
export function AvatarStack({ agents, max = 3, size = 24 }: { agents: { id: string; name: string }[]; max?: number; size?: AvatarSize }) {
  const shown = agents.slice(0, max);
  const rest = agents.length - shown.length;
  return (
    <span className="inline-flex items-center" aria-label={agents.map((a) => a.name).join(", ")} role="group">
      {shown.map((a, i) => (
        <AgentAvatar key={a.id} id={a.id} name={a.name} size={size} className={cn("rounded-control ring-2 ring-panel", i > 0 && "-ml-1.5")} />
      ))}
      {rest > 0 && <span className="tabular ml-1.5 text-small text-ink-secondary">+{rest}</span>}
    </span>
  );
}
