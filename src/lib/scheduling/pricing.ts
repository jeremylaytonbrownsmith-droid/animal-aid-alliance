/** Computes an appointment's total from whatever services/packages were
 * selected at booking — the same "Add Package" + "Add Service" pattern
 * seen in ClinicHQ's booking flow. Pure so the booking UI can show a live
 * running total before anything is saved. */
export interface SelectedLineItem {
  priceCents: number;
}

export function calculateBookingTotalCents(items: SelectedLineItem[]): number {
  return items.reduce((sum, item) => {
    if (item.priceCents < 0) {
      throw new Error("priceCents cannot be negative");
    }
    return sum + item.priceCents;
  }, 0);
}

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
