import { cn } from "@/lib/cn";

/** Left-aligned first-use empty state with a faded, non-interactive preview (Unify 105, 180). */
export function EmptyState({
  headline,
  description,
  action,
  preview,
  className,
}: {
  headline: React.ReactNode;
  description: React.ReactNode;
  action?: React.ReactNode;
  preview?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex w-full items-start gap-16 px-16 pt-36", className)}>
      <div className="flex w-100 shrink-0 flex-col">
        <h2 className="font-serif text-greeting font-medium text-ink text-balance">{headline}</h2>
        <p className="mt-4 text-body text-ink-secondary">{description}</p>
        {action && <div className="mt-8 flex gap-3">{action}</div>}
      </div>
      {preview && (
        <div aria-hidden inert className="pointer-events-none min-w-0 flex-1 select-none">
          {preview}
        </div>
      )}
    </div>
  );
}

/** Rows inside an empty-state preview step down in opacity instead of fading with a gradient. */
export function PreviewRows({ children }: { children: React.ReactNode[] }) {
  return (
    <div className="overflow-hidden rounded-card border border-border">
      {children.map((row, i) => (
        <div key={i} className={cn("border-b border-border last:border-b-0", i < children.length - 2 ? "opacity-40" : i === children.length - 2 ? "opacity-30" : "opacity-20")}>
          {row}
        </div>
      ))}
    </div>
  );
}

/** Small centered state for filter results with no matches (Unify 166), errors, and loading. */
export function InlineState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-16 text-center", className)}>
      {icon && <span className="mb-4 flex text-ink-secondary [&_svg]:size-5">{icon}</span>}
      <p className="text-body font-medium text-ink">{title}</p>
      {description && <p className="mt-1 max-w-md text-body text-ink-secondary">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
