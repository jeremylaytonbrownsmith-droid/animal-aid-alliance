/** Pure. YYYY-MM for a date in local time — not `toISOString().slice(0, 9)`,
 * which can roll a late-night local date into the next UTC day and put an
 * appointment in the wrong month's bucket. */
export function monthKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

/** Pure. Sums amountCents per monthKey — generic enough for revenue today
 * and any other per-month money rollup later without rewriting this. */
export function sumCentsByMonth(entries: { monthKey: string; amountCents: number }[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const entry of entries) {
    totals.set(entry.monthKey, (totals.get(entry.monthKey) ?? 0) + entry.amountCents);
  }
  return totals;
}

/** Pure. The last `count` month keys ending at `end` (inclusive), oldest
 * first, so a trend table always shows a stable, gap-free set of months
 * even when a given month has zero records. */
export function lastNMonthKeys(end: Date, count: number): string[] {
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(end.getFullYear(), end.getMonth() - i, 1);
    keys.push(monthKey(d));
  }
  return keys;
}
