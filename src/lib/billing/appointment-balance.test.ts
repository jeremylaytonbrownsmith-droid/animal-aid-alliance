import { describe, expect, it } from "vitest";
import { calculateAppointmentBalance } from "./appointment-balance";

describe("calculateAppointmentBalance", () => {
  it("sums charges and payments to a zero balance when paid in full", () => {
    const result = calculateAppointmentBalance(
      [{ priceCentsAtBooking: 4500 }, { priceCentsAtBooking: 1500 }],
      [{ amountCents: 6000, voidedAt: null }],
    );
    expect(result).toEqual({ chargedCents: 6000, paidCents: 6000, balanceCents: 0 });
  });

  it("reports a positive balance due when underpaid", () => {
    const result = calculateAppointmentBalance([{ priceCentsAtBooking: 6000 }], [{ amountCents: 2000, voidedAt: null }]);
    expect(result.balanceCents).toBe(4000);
  });

  it("reports a negative balance (credit) when overpaid", () => {
    const result = calculateAppointmentBalance([{ priceCentsAtBooking: 5000 }], [{ amountCents: 6000, voidedAt: null }]);
    expect(result.balanceCents).toBe(-1000);
  });

  it("excludes voided payments from paidCents", () => {
    const result = calculateAppointmentBalance(
      [{ priceCentsAtBooking: 5000 }],
      [
        { amountCents: 5000, voidedAt: new Date("2026-01-01") },
        { amountCents: 3000, voidedAt: null },
      ],
    );
    expect(result).toEqual({ chargedCents: 5000, paidCents: 3000, balanceCents: 2000 });
  });

  it("handles no charges and no payments", () => {
    expect(calculateAppointmentBalance([], [])).toEqual({ chargedCents: 0, paidCents: 0, balanceCents: 0 });
  });
});
