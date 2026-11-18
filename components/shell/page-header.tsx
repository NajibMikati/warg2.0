"use client";

import { ChevronLeft, MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { IconButton, Popover, PopoverContent, PopoverTrigger } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useIsPhone } from "@/lib/use-media";

/** Below 768px, header actions collapse into one menu button (ADDENDUM-02 A5.15). */
export function HeaderActions({ children, label = "Page actions" }: { children: React.ReactNode; label?: string }) {
  const phone = useIsPhone();
  if (!phone) return <div className="flex items-center gap-1.5">{children}</div>;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <IconButton label={label} variant="outline">
          <MoreHorizontal />
        </IconButton>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-64 flex-col items-stretch gap-2 p-3 [&>*]:w-full [&_button]:justify-start">
        {children}
      </PopoverContent>
    </Popover>
  );
}

/**
 * A page's top bar, as Linear's: 44px, the page's icon and name, its views inline beside it, and its actions right. One
 * row does the work of a header and a toolbar.
 */
export function PageHeader({ title, icon, count, views, actions, className }: { title: string; icon?: React.ReactNode; count?: React.ReactNode; views?: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return (
    <header className={cn("flex h-11 shrink-0 items-center gap-3 whitespace-nowrap border-b border-border pl-5 pr-3 max-md:pl-4", className)}>
      <h1 className="flex items-center gap-2 text-body font-medium text-ink [&_svg]:size-4 [&_svg]:text-ink-secondary">
        {icon}
        {title}
        {count != null && <span className="tabular font-normal text-ink-tertiary">{count}</span>}
      </h1>
      {views && <div className="flex min-w-0 items-center gap-0.5 overflow-x-auto">{views}</div>}
      <div className="flex-1" />
      {actions && <HeaderActions>{actions}</HeaderActions>}
    </header>
  );
}

/** What a page sends before its script runs, so a slow phone shows the page's name and shape instead of nothing. */
export function PageLoading({ title }: { title: string }) {
  return (
    <>
      <PageHeader title={title} />
      <div aria-busy className="flex flex-col gap-2 p-8 max-md:p-4">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="flex h-14 items-center gap-3">
            <span className="size-8 rounded-control bg-sunken" />
            <span className="flex flex-1 flex-col gap-2">
              <span className="h-3 w-3/5 rounded-tiny bg-sunken" />
              <span className="h-3 w-2/5 rounded-tiny bg-sunken" />
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

/** BRIEF 5.6: 56px toolbar row with 8px between controls. */
export function Toolbar({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex h-10 shrink-0 items-center gap-2 overflow-x-auto border-b border-border px-5 max-md:px-4", className)}>{children}</div>;
}

/** Detail header from Unify 201: back chevron, title 18/500, chips, meta line, actions right. */
export function DetailHeader({
  backHref,
  backLabel,
  leading,
  title,
  chips,
  meta,
  actions,
}: {
  backHref: string;
  backLabel: string;
  leading?: React.ReactNode;
  title: string;
  chips?: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex shrink-0 items-center gap-3 border-b border-border py-5 pl-5 pr-8 max-md:flex-wrap max-md:pr-4">
      <Link
        href={backHref}
        aria-label={backLabel}
        className="focus-ring flex size-8 shrink-0 items-center justify-center rounded-control text-ink-secondary hover:bg-hover hover:text-ink"
      >
        <ChevronLeft className="size-4" aria-hidden />
      </Link>
      {leading}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="truncate text-title font-semibold text-ink">{title}</h1>
          {chips}
        </div>
        {/* On a phone the facts wrap whole, one under another, without the dividers between them. */}
        {meta && <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5 text-small text-ink-secondary [&>span]:whitespace-nowrap max-md:[&>span[aria-hidden]]:hidden">{meta}</div>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2 max-md:w-full max-md:flex-wrap max-md:pl-11">{actions}</div>}
    </header>
  );
}
