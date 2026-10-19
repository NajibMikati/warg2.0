"use client";

import { Command } from "cmdk";
import { Check, ChevronDown, Search } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { menuItem } from "./menu-styles";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

export type ComboboxOption = { value: string; label: string; description?: string; leading?: React.ReactNode; keywords?: string[] };

/** Searchable single select, used for person pickers (Assign, Delegate, Send to). */
export function Combobox({
  value,
  onValueChange,
  options,
  placeholder = "Select",
  searchPlaceholder = "Search",
  emptyText = "No matches.",
  id,
  invalid,
  className,
  "aria-label": ariaLabel,
}: {
  value?: string;
  onValueChange: (v: string) => void;
  options: ComboboxOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  id?: string;
  invalid?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          aria-label={ariaLabel}
          data-invalid={invalid || undefined}
          className={cn(
            "focus-ring flex h-9 w-full min-w-0 items-center gap-2 rounded-control border border-border-strong bg-panel px-3 text-left text-body",
            "hover:border-ink-tertiary data-[invalid]:border-rejected-solid",
            className,
          )}
        >
          {selected?.leading}
          <span className={cn("min-w-0 flex-1 truncate", selected ? "text-ink" : "text-ink-secondary")}>{selected?.label ?? placeholder}</span>
          <ChevronDown className="size-4 shrink-0 text-ink-secondary" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] min-w-64">
        <Command loop>
          <div className="flex items-center gap-2 border-b border-border px-3">
            <Search className="size-4 text-ink-tertiary" aria-hidden />
            <Command.Input
              placeholder={searchPlaceholder}
              className="h-10 w-full bg-transparent text-body text-ink outline-none placeholder:text-ink-tertiary"
            />
          </div>
          <Command.List className="max-h-72 overflow-y-auto p-1">
            <Command.Empty className="px-2 py-3 text-body text-ink-secondary">{emptyText}</Command.Empty>
            {options.map((o) => (
              <Command.Item
                key={o.value}
                value={o.label}
                keywords={[o.value, ...(o.keywords ?? [])]}
                onSelect={() => {
                  onValueChange(o.value);
                  setOpen(false);
                }}
                className={cn(menuItem, "data-[selected=true]:bg-selected", o.description && "h-auto py-1.5")}
              >
                {o.leading}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate">{o.label}</span>
                  {o.description && <span className="truncate text-small text-ink-secondary">{o.description}</span>}
                </span>
                {o.value === value && <Check className="text-ink" aria-hidden />}
              </Command.Item>
            ))}
          </Command.List>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
