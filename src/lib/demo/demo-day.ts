/** Demo rows are recognized only by these id prefixes, so nothing here can
 * touch a record created through the app. */
export const DEMO_TODAY_PREFIX = "demo-today-";
export const DEMO_UPCOMING_PREFIX = "demo-upcoming-";

/** Pure. Whole calendar days from `from` to `to`; the rounding absorbs the
 * 23- and 25-hour days around daylight-saving changes. */
export function calendarDaysBetween(from: Date, to: Date): number {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((end.getTime() - start.getTime()) / 86_400_000);
}

/** Pure. Believable, varied time-in-stage values for the live board. */
export function minutesInStage(index: number): number {
  return [14, 38, 9, 26, 52, 19, 7, 33][index % 8];
}
