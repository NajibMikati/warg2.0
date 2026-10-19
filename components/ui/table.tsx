import { forwardRef } from "react";
import { cn } from "@/lib/cn";

/**
 * Dense table parts (Unify 178). Header 32px at 13 secondary, rows 44px or 60px.
 * The first column can be sticky with a 1px divider on its right.
 * `border-separate` keeps sticky cells opaque so rows never show through.
 */
export const Table = forwardRef<HTMLTableElement, React.TableHTMLAttributes<HTMLTableElement>>(function Table({ className, ...props }, ref) {
  return <table ref={ref} className={cn("w-full border-separate border-spacing-0 text-body", className)} {...props} />;
});

export function THead({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className={cn("sticky top-0 z-10", className)} {...props} />;
}

export function TBody(props: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody {...props} />;
}

export function Th({
  className,
  sticky,
  align = "left",
  ...props
}: React.ThHTMLAttributes<HTMLTableCellElement> & { sticky?: boolean; align?: "left" | "right" }) {
  return (
    <th
      scope="col"
      className={cn(
        "h-8 whitespace-nowrap border-b border-border bg-panel px-4 text-label font-normal text-ink-secondary first:pl-8 last:pr-8",
        align === "right" ? "text-right" : "text-left",
        sticky && "sticky left-0 z-20 border-r",
        className,
      )}
      {...props}
    />
  );
}

export const Tr = forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement> & { interactive?: boolean; selected?: boolean; size?: "one" | "two" }
>(function Tr({ className, interactive, selected, size = "one", ...props }, ref) {
  return (
    <tr
      ref={ref}
      data-selected={selected || undefined}
      className={cn(
        "group/row",
        size === "one" ? "h-11" : "h-15",
        interactive && "cursor-pointer",
        className,
      )}
      {...props}
    />
  );
});

/** Cells carry the row background so the sticky column stays opaque on hover and selection. */
export function Td({
  className,
  sticky,
  align = "left",
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement> & { sticky?: boolean; align?: "left" | "right" }) {
  return (
    <td
      className={cn(
        "border-b border-border bg-panel px-4 align-middle first:pl-8 last:pr-8",
        "group-hover/row:bg-hover group-data-[selected]/row:bg-selected",
        align === "right" ? "tabular text-right" : "text-left",
        sticky && "sticky left-0 z-1 border-r",
        className,
      )}
      {...props}
    />
  );
}

/** Group header row (Unify 107): 36px, tinted with the group's status tint. */
export function GroupRow({
  colSpan,
  tone = "neutral",
  label,
  count,
}: {
  colSpan: number;
  tone?: "approved" | "changed" | "waiting" | "rejected" | "reversed" | "neutral";
  label: React.ReactNode;
  count: number;
}) {
  const tint = {
    approved: "bg-approved-tint text-approved",
    changed: "bg-changed-tint text-changed",
    waiting: "bg-waiting-tint text-waiting",
    rejected: "bg-rejected-tint text-rejected",
    reversed: "bg-reversed-tint text-reversed",
    neutral: "bg-sunken text-ink",
  }[tone];
  return (
    <tr className="h-9">
      <td colSpan={colSpan} className={cn("border-b border-border px-8", tint)}>
        <span className="flex items-center gap-2 text-body">
          {label}
          <span className="tabular text-ink">{count}</span>
        </span>
      </td>
    </tr>
  );
}
