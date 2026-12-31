/** One way to write dates, times, and money across the app. */

/** "Dec 31, 2026" */
export function formatDate(value: Date | string): string {
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** "8:35 AM" */
export function formatTime(value: Date | string): string {
  return new Date(value).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

/** "Dec 31, 2026, 8:35 AM" */
export function formatDateTime(value: Date | string): string {
  return `${formatDate(value)}, ${formatTime(value)}`;
}

/** "$1,437.00", or "-$20.00" */
export function formatCents(cents: number): string {
  const dollars = (Math.abs(cents) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${cents < 0 ? "-" : ""}$${dollars}`;
}
