import { cn } from "@/lib/cn";

const sizes = { 16: "size-4", 20: "size-5 text-micro", 24: "size-6 text-micro", 28: "size-7 text-label", 32: "size-8 text-label", 40: "size-10 text-body", 56: "size-14 text-heading" } as const;
export type AvatarSize = keyof typeof sizes;

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : "")).toUpperCase();
}

/** People are circles. */
export function Avatar({ name, src, size = 28, className, pending }: { name: string; src?: string; size?: AvatarSize; className?: string; pending?: boolean }) {
  if (pending) {
    return <span aria-hidden className={cn("inline-block shrink-0 rounded-full border border-dashed border-border-strong", sizes[size], className)} />;
  }
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-selected font-medium text-ink",
        sizes[size],
        className,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        size > 16 && initials(name)
      )}
    </span>
  );
}

const hues = ["bg-agent-1", "bg-agent-2", "bg-agent-3", "bg-agent-4", "bg-agent-5", "bg-agent-6"];

export function agentHue(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return hues[h % hues.length]!;
}

const agentRadius: Record<AvatarSize, string> = { 16: "rounded-tiny", 20: "rounded-tiny", 24: "rounded-tiny", 28: "rounded-control", 32: "rounded-control", 40: "rounded-control", 56: "rounded-card" };

/** Agents are rounded squares, so a person and an agent can always be told apart. */
export function AgentAvatar({ id, name, size = 28, className }: { id: string; name: string; size?: AvatarSize; className?: string }) {
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center font-medium text-on-solid",
        agentHue(id),
        sizes[size],
        agentRadius[size],
        size === 16 && "text-avatar",
        className,
      )}
    >
      {name.trim()[0]?.toUpperCase()}
    </span>
  );
}

/** Up to three overlapping avatars, then "+n". */
export function AvatarStack({
  agents,
  max = 3,
  size = 24,
}: {
  agents: { id: string; name: string }[];
  max?: number;
  size?: AvatarSize;
}) {
  const shown = agents.slice(0, max);
  const rest = agents.length - shown.length;
  return (
    <span className="inline-flex items-center" aria-label={agents.map((a) => a.name).join(", ")} role="group">
      {shown.map((a, i) => (
        <AgentAvatar key={a.id} id={a.id} name={a.name} size={size} className={cn("ring-2 ring-panel", i > 0 && "-ml-1.5")} />
      ))}
      {rest > 0 && <span className="tabular ml-1.5 text-small text-ink-secondary">+{rest}</span>}
    </span>
  );
}
