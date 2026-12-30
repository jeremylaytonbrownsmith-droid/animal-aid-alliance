export interface ChargeLine {
  priceCentsAtBooking: number;
}

export interface PaymentLine {
  amountCents: number;
  voidedAt: Date | null;
}

export interface AppointmentBalance {
  chargedCents: number;
  paidCents: number;
  balanceCents: number;
}

/**
 * Pure. Voided payments never count toward what's been paid — hard rule
 * 4 (nothing hard deleted) means a correction stays in the record as a
 * voided row, not a deletion, but it must not double-count.
 * balanceCents can go negative (a credit/overpayment) — that's a real
 * state staff need to see, not an error.
 */
export function calculateAppointmentBalance(charges: ChargeLine[], payments: PaymentLine[]): AppointmentBalance {
  const chargedCents = charges.reduce((sum, line) => sum + line.priceCentsAtBooking, 0);
  const paidCents = payments
    .filter((payment) => payment.voidedAt === null)
    .reduce((sum, payment) => sum + payment.amountCents, 0);

  return { chargedCents, paidCents, balanceCents: chargedCents - paidCents };
}
