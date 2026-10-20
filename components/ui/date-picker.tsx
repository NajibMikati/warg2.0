"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { fieldBase } from "./input";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

/**
 * One date picker for the whole product (ADDENDUM-02 A2.8), replacing native date inputs.
 * Dates are plain "YYYY-MM-DD" strings, so no time zone can shift a day.
 */
export type DateRange = { start: string; end: string };

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!));
};
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (s: string, n: number) => iso(new Date(parse(s).getTime() + n * 86_400_000));
const addMonths = (s: string, n: number) => {
  const d = parse(s);
  return iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1)));
};

/** "Mon, Oct 19, 2026" */
export function formatDay(s: string) {
  const d = parse(s);
  return `${DAYS[d.getUTCDay()]}, ${SHORT[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}
/** "Oct 1 to Oct 18, 2026", or across years "Dec 28, 2026 to Jan 3, 2027" */
export function formatRange(r: DateRange) {
  const a = parse(r.start);
  const b = parse(r.end);
  const sameYear = a.getUTCFullYear() === b.getUTCFullYear();
  const left = `${SHORT[a.getUTCMonth()]} ${a.getUTCDate()}${sameYear ? "" : `, ${a.getUTCFullYear()}`}`;
  return `${left} to ${SHORT[b.getUTCMonth()]} ${b.getUTCDate()}, ${b.getUTCFullYear()}`;
}

function Calendar({
  month,
  onMonth,
  selected,
  range,
  hover,
  onHover,
  onPick,
  min,
  max,
}: {
  month: string;
  onMonth: (m: string) => void;
  selected?: string;
  range?: { start?: string; end?: string };
  hover?: string;
  onHover?: (d: string | undefined) => void;
  onPick: (d: string) => void;
  min?: string;
  max?: string;
}) {
  const first = parse(month);
  const y = first.getUTCFullYear();
  const m = first.getUTCMonth();
  const startPad = first.getUTCDay();
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const [focus, setFocus] = useState(selected ?? range?.start ?? month);
  const grid = useRef<HTMLDivElement>(null);
  useEffect(() => {
    grid.current?.querySelector<HTMLButtonElement>(`[data-day="${focus}"]`)?.focus();
  }, [focus]);

  const move = (n: number) => {
    const next = addDays(focus, n);
    if (next.slice(0, 7) !== month.slice(0, 7)) onMonth(`${next.slice(0, 7)}-01`);
    setFocus(next);
  };
  const lo = range?.start;
  const hi = range?.end ?? (range?.start && hover && hover > range.start ? hover : undefined);

  return (
    <div className="w-72 p-3">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" aria-label="Previous month" onClick={() => onMonth(addMonths(month, -1))} className="focus-ring flex size-8 items-center justify-center rounded-control text-ink-secondary hover:bg-hover hover:text-ink">
          <ChevronLeft className="size-4" aria-hidden />
        </button>
        <span className="text-body font-medium text-ink" aria-live="polite">
          {MONTHS[m]} {y}
        </span>
        <button type="button" aria-label="Next month" onClick={() => onMonth(addMonths(month, 1))} className="focus-ring flex size-8 items-center justify-center rounded-control text-ink-secondary hover:bg-hover hover:text-ink">
          <ChevronRight className="size-4" aria-hidden />
        </button>
      </div>
      <div role="grid" aria-label={`${MONTHS[m]} ${y}`} ref={grid} onMouseLeave={() => onHover?.(undefined)}>
        <div role="row" className="grid grid-cols-7">
          {WEEKDAYS.map((w) => (
            <span key={w} role="columnheader" className="flex h-8 items-center justify-center text-label text-ink-secondary">
              {w}
            </span>
          ))}
        </div>
        <div role="row" className="grid grid-cols-7">
          {Array.from({ length: startPad }, (_, i) => (
            <span key={`p${i}`} role="gridcell" />
          ))}
          {Array.from({ length: days }, (_, i) => {
            const d = iso(new Date(Date.UTC(y, m, i + 1)));
            const disabled = (min && d < min) || (max && d > max);
            const isEdge = d === selected || d === lo || d === hi;
            const inRange = lo && hi && d > lo && d < hi;
            return (
              <span key={d} role="gridcell" aria-selected={isEdge || !!inRange} className={cn("flex h-9 items-center justify-center", inRange && "bg-accent-soft", d === lo && hi && "rounded-l-control bg-accent-soft", d === hi && lo && "rounded-r-control bg-accent-soft")}>
                <button
                  type="button"
                  data-day={d}
                  tabIndex={d === focus ? 0 : -1}
                  disabled={!!disabled}
                  aria-label={formatDay(d)}
                  onClick={() => onPick(d)}
                  onMouseEnter={() => onHover?.(d)}
                  onFocus={() => setFocus(d)}
                  onKeyDown={(e) => {
                    const k = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
                    if (k) {
                      e.preventDefault();
                      move(k);
                    }
                  }}
                  className={cn(
                    "focus-ring tabular flex size-9 items-center justify-center rounded-control text-body",
                    isEdge ? "bg-primary font-medium text-primary-ink" : "text-ink hover:bg-hover",
                    disabled && "pointer-events-none text-ink-tertiary",
                  )}
                >
                  {i + 1}
                </button>
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Trigger({ id, label, invalid, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: React.ReactNode; invalid?: boolean }) {
  return (
    <button type="button" id={id} className={cn(fieldBase, "flex h-9 items-center gap-2 border-border-strong px-3 text-left", invalid && "border-rejected-solid")} {...props}>
      <CalendarDays className="size-4 shrink-0 text-ink-secondary" aria-hidden />
      <span className="tabular min-w-0 flex-1 truncate">{label}</span>
    </button>
  );
}

export function DatePicker({ id, value, onChange, min, max, invalid, describedBy }: { id?: string; value: string; onChange: (v: string) => void; min?: string; max?: string; invalid?: boolean; describedBy?: string }) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(`${value.slice(0, 7)}-01`);
  return (
    <Popover open={open} onOpenChange={(o) => (setOpen(o), o && setMonth(`${value.slice(0, 7)}-01`))}>
      <PopoverTrigger asChild>
        <Trigger id={id} label={formatDay(value)} invalid={invalid} aria-describedby={describedBy} aria-haspopup="dialog" />
      </PopoverTrigger>
      <PopoverContent align="start" aria-label="Choose a date">
        <Calendar
          month={month}
          onMonth={setMonth}
          selected={value}
          min={min}
          max={max}
          onPick={(d) => {
            onChange(d);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

/** Two clicks: the first sets the start, the second the end. Presets cover the common cases. */
export function DateRangePicker({
  id,
  value,
  onChange,
  min,
  max,
  presets,
  open: openProp,
  onOpenChange,
  describedBy,
}: {
  id?: string;
  value: DateRange;
  onChange: (r: DateRange) => void;
  min?: string;
  max?: string;
  presets?: { label: string; range: DateRange }[];
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
  describedBy?: string;
}) {
  const [own, setOwn] = useState(false);
  const open = openProp ?? own;
  const setOpen = onOpenChange ?? setOwn;
  const [month, setMonth] = useState(`${value.start.slice(0, 7)}-01`);
  const [draft, setDraft] = useState<{ start?: string; end?: string }>({});
  const [hover, setHover] = useState<string>();
  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          setDraft({});
          setMonth(`${value.start.slice(0, 7)}-01`);
        }
      }}
    >
      <PopoverTrigger asChild>
        <Trigger id={id} label={formatRange(value)} aria-describedby={describedBy} aria-haspopup="dialog" />
      </PopoverTrigger>
      <PopoverContent align="start" aria-label="Choose a date range">
        <div className="flex">
          {presets && (
            <ul className="flex w-36 flex-col gap-0.5 border-r border-border p-2">
              {presets.map((p) => (
                <li key={p.label}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(p.range);
                      setOpen(false);
                    }}
                    className={cn("focus-ring w-full rounded-control px-2.5 py-1.5 text-left text-small hover:bg-hover", p.range.start === value.start && p.range.end === value.end ? "bg-selected text-ink" : "text-ink-secondary")}
                  >
                    {p.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div>
            <Calendar
              month={month}
              onMonth={setMonth}
              range={draft.start ? draft : value}
              hover={hover}
              onHover={setHover}
              min={min}
              max={max}
              onPick={(d) => {
                if (!draft.start || draft.end || d < draft.start) setDraft({ start: d });
                else {
                  onChange({ start: draft.start, end: d });
                  setOpen(false);
                }
              }}
            />
            <p className="px-4 pb-3 text-label text-ink-secondary">{draft.start ? "Now choose the last day." : "Choose the first day."}</p>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
