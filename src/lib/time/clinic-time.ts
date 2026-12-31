/** The clinic is in North Carolina, but hosted servers run in UTC. */
export const CLINIC_TIME_ZONE = "America/New_York";

/** YYYY-MM-DD in server-local time. `toISOString()` would give the UTC
 * date, which is already tomorrow during a North Carolina evening. */
export function localDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}
