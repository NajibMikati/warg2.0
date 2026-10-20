import { NOW, TIME_ZONE } from "./clock";

const money = new Map<string, Intl.NumberFormat>();

/** $2,000.00. Always cents, always the currency symbol. */
export function formatMoney(value: number, currency = "USD") {
  let f = money.get(currency);
  if (!f) {
    f = new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2 });
    money.set(currency, f);
  }
  return f.format(value);
}

/** The short form for rounded summary totals: $412.9K, $1.6M. Under $1,000 a total is shown exactly. Always pair it with the exact amount in a tooltip. */
export const SHORT_MONEY = { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 } as const;
export function formatMoneyShort(value: number) {
  const a = Math.abs(value);
  if (a < 1000) return formatMoney(value);
  // Built by hand: Intl's compact notation differs between Node and browsers ("$829.0K" against "$829K").
  const [n, unit] = a >= 1e9 ? [a / 1e9, "B"] : a >= 1e6 ? [a / 1e6, "M"] : [a / 1e3, "K"];
  const s = (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, "");
  return `${value < 0 ? "-" : ""}$${s}${unit}`;
}

const int = new Intl.NumberFormat("en-US");
export function formatCount(value: number) {
  return int.format(value);
}

export function formatPercent(value: number, digits = 0) {
  return `${(value * 100).toFixed(digits)}%`;
}

const timeF = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: TIME_ZONE });
const shortDateF = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: TIME_ZONE });
const longDateF = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: TIME_ZONE });
const weekdayF = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: TIME_ZONE });
const monthF = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: TIME_ZONE });
const dayKeyF = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: TIME_ZONE });

/** 10:42 AM */
export function formatTime(iso: string) {
  return timeF.format(new Date(iso));
}
/** Oct 12 */
export function formatShortDate(iso: string) {
  return shortDateF.format(new Date(iso));
}
/** Thu, Aug 6, 2026 */
export function formatLongDate(iso: string) {
  return longDateF.format(new Date(iso));
}
/** Fri, Oct 16 */
export function formatWeekday(iso: string) {
  return weekdayF.format(new Date(iso));
}
/** October 2026, from "2026-10" */
export function formatPeriod(period: string) {
  return monthF.format(new Date(`${period}-15T12:00:00Z`));
}
/** Stable day key in the workspace time zone, for grouping timelines. */
export function dayKey(iso: string) {
  return dayKeyF.format(new Date(iso));
}

/** Oct 12 for older dates, 10:42 AM for today. */
export function formatWhen(iso: string) {
  return dayKey(iso) === dayKey(NOW.toISOString()) ? formatTime(iso) : formatShortDate(iso);
}

/** Short wait or duration: "2 min", "1 hr 5 min", "3 hr". */
export function formatDuration(ms: number) {
  const m = Math.max(0, Math.round(ms / 60_000));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h < 24) return r ? `${h} hr ${r} min` : `${h} hr`;
  const d = Math.floor(h / 24);
  return d === 1 ? "1 day" : `${d} days`;
}

export function waitedFor(iso: string) {
  return formatDuration(NOW.getTime() - new Date(iso).getTime());
}

export function timeLeft(iso: string) {
  return NOW.getTime() - new Date(iso).getTime() > 0 ? "Timed out" : `In ${formatDuration(new Date(iso).getTime() - NOW.getTime())}`;
}

export function minutesUntil(iso: string) {
  return (new Date(iso).getTime() - NOW.getTime()) / 60_000;
}

/** "Afternoon" from the mock clock. */
export function greetingWord() {
  const h = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: TIME_ZONE }).format(NOW));
  return h < 12 ? "Morning" : h < 18 ? "Afternoon" : "Evening";
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${formatCount(n)} ${n === 1 ? one : many}`;
}

/** Time saved and other effort totals: "14 hr 15 min", never collapsed into days. */
export function formatEffort(minutes: number) {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${new Intl.NumberFormat("en-US").format(h)} hr ${r} min` : `${new Intl.NumberFormat("en-US").format(h)} hr`;
}
