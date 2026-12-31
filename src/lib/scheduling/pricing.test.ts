import { describe, expect, it } from "vitest";
import { calculateBookingTotalCents } from "./pricing";

describe("calculateBookingTotalCents", () => {
  it("sums multiple line items", () => {
    expect(
      calculateBookingTotalCents([{ priceCents: 13800 }, { priceCents: 1500 }]),
    ).toBe(15300);
  });

  it("returns 0 for no items", () => {
    expect(calculateBookingTotalCents([])).toBe(0);
  });

  it("rejects a negative price", () => {
    expect(() => calculateBookingTotalCents([{ priceCents: -100 }])).toThrow(/negative/);
  });
});
