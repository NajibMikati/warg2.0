/** "$600" or "600.50" is a new amount, in cents for the API. Anything else describes a new version in words. */
export function parseChange(change: string): { amount: number } | { description: string } {
  const m = /^\$?\s*(\d{1,3}(?:,\d{3})+|\d+)(\.\d{1,2})?$/.exec(change.trim());
  if (!m) return { description: change.trim() };
  return { amount: Math.round(Number(m[1]!.replace(/,/g, "") + (m[2] ?? "")) * 100) };
}
