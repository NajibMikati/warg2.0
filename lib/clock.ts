/** Fixed "now" for the mock product, so screens and screenshots are stable and never mismatch on hydration. */
export let NOW = new Date("2026-10-18T14:30:00-04:00");

/** A signed-in person sees real records, so their clock is the real one (components/live). The demo never calls this. */
export function setNow(d: Date) {
  NOW = d;
}
export const NOW_ISO = NOW.toISOString();
export const TIME_ZONE = "America/New_York";

export function minutesAgo(m: number) {
  return new Date(NOW.getTime() - m * 60_000).toISOString();
}
export function minutesFromNow(m: number) {
  return new Date(NOW.getTime() + m * 60_000).toISOString();
}
export function daysAgo(d: number, hour = 10, minute = 0) {
  const t = new Date(NOW.getTime() - d * 86_400_000);
  // Set wall-clock time in the workspace time zone (EDT, UTC-4, for this period).
  const iso = t.toISOString().slice(0, 10);
  return new Date(`${iso}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00-04:00`).toISOString();
}

/** Today's date in the workspace time zone, as "YYYY-MM-DD". */
export const TODAY = new Date(NOW.getTime() - 4 * 3_600_000).toISOString().slice(0, 10);
