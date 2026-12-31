import { describe, expect, it } from "vitest";
import { formatCents, formatDate, formatDateTime, formatMonth } from "./format";

describe("formatCents", () => {
  it("writes cents as dollars", () => {
    expect(formatCents(13800)).toBe("$138.00");
    expect(formatCents(105)).toBe("$1.05");
    expect(formatCents(0)).toBe("$0.00");
  });

  it("separates thousands and keeps the sign in front", () => {
    expect(formatCents(143700)).toBe("$1,437.00");
    expect(formatCents(-2000)).toBe("-$20.00");
  });
});

describe("dates", () => {
  it("names the month", () => {
    expect(formatMonth("2026-07")).toBe("July 2026");
    expect(formatMonth("2026-01")).toBe("January 2026");
  });

  it("spells out the month and leaves off seconds", () => {
    const value = new Date(2026, 11, 31, 8, 35, 12);
    expect(formatDate(value)).toBe("Dec 31, 2026");
    expect(formatDateTime(value).replace(/\s/g, " ")).toBe("Dec 31, 2026, 8:35 AM");
  });
});
