import { describe, expect, it } from "vitest";
import { calculateBookingTotalCents, formatCents } from "./pricing";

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

describe("formatCents", () => {
  it("formats cents as a dollar string", () => {
    expect(formatCents(13800)).toBe("$138.00");
  });

  it("pads a single cent digit", () => {
    expect(formatCents(105)).toBe("$1.05");
  });
});
