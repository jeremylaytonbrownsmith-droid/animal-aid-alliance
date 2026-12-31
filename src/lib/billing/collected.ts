import type { PaymentMethod, Prisma } from "@prisma/client";

/** Money the clinic actually received: not voided, and not a waived fee.
 * A waived fee settles the owner's balance, but no money came in, so it
 * never counts as revenue. Use this for every revenue query. */
export const COLLECTED_PAYMENTS = {
  voidedAt: null,
  method: { not: "WAIVED" },
} satisfies Prisma.PaymentWhereInput;

/** The same rule for payments already loaded, with waived fees totaled separately. */
export function totalPayments(payments: { amountCents: number; method: PaymentMethod; voidedAt: Date | null }[]) {
  let collectedCents = 0;
  let waivedCents = 0;
  for (const payment of payments) {
    if (payment.voidedAt) continue;
    if (payment.method === "WAIVED") waivedCents += payment.amountCents;
    else collectedCents += payment.amountCents;
  }
  return { collectedCents, waivedCents };
}
