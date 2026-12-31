export type PeriodKey = "this-month" | "last-month" | "this-quarter" | "ytd";

export interface Period {
  start: Date;
  end: Date;
  label: string;
}

const PERIOD_LABELS: Record<PeriodKey, string> = {
  "this-month": "This month",
  "last-month": "Last month",
  "this-quarter": "This quarter",
  ytd: "Year to date",
};

/** Pure. Resolves a period key to a [start, end) date range anchored to
 * `now` — `end` is exclusive, matching how every other date-range query
 * in this app (Prisma's `lt`) already works. */
export function resolvePeriod(period: PeriodKey, now: Date): Period {
  const year = now.getFullYear();
  const month = now.getMonth();

  switch (period) {
    case "last-month":
      return { start: new Date(year, month - 1, 1), end: new Date(year, month, 1), label: PERIOD_LABELS[period] };
    case "this-quarter": {
      const quarterStartMonth = Math.floor(month / 3) * 3;
      return {
        start: new Date(year, quarterStartMonth, 1),
        end: new Date(year, quarterStartMonth + 3, 1),
        label: PERIOD_LABELS[period],
      };
    }
    case "ytd":
      return { start: new Date(year, 0, 1), end: new Date(year, month + 1, 1), label: PERIOD_LABELS[period] };
    case "this-month":
    default:
      return { start: new Date(year, month, 1), end: new Date(year, month + 1, 1), label: PERIOD_LABELS["this-month"] };
  }
}

export function isPeriodKey(value: string | undefined): value is PeriodKey {
  return value === "this-month" || value === "last-month" || value === "this-quarter" || value === "ytd";
}
