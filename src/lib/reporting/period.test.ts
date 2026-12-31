import { describe, expect, it } from "vitest";
import { resolvePeriod } from "./period";

describe("resolvePeriod", () => {
  const now = new Date(2026, 4, 15); // May 15, 2026

  it("this-month is the first through last day of the current month", () => {
    const { start, end } = resolvePeriod("this-month", now);
    expect(start).toEqual(new Date(2026, 4, 1));
    expect(end).toEqual(new Date(2026, 5, 1));
  });

  it("last-month is the prior calendar month", () => {
    const { start, end } = resolvePeriod("last-month", now);
    expect(start).toEqual(new Date(2026, 3, 1));
    expect(end).toEqual(new Date(2026, 4, 1));
  });

  it("last-month crosses a year boundary from January", () => {
    const { start, end } = resolvePeriod("last-month", new Date(2026, 0, 10));
    expect(start).toEqual(new Date(2025, 11, 1));
    expect(end).toEqual(new Date(2026, 0, 1));
  });

  it("this-quarter spans the current 3-month quarter", () => {
    const { start, end } = resolvePeriod("this-quarter", now);
    expect(start).toEqual(new Date(2026, 3, 1));
    expect(end).toEqual(new Date(2026, 6, 1));
  });

  it("ytd runs from January 1st through the end of the current month", () => {
    const { start, end } = resolvePeriod("ytd", now);
    expect(start).toEqual(new Date(2026, 0, 1));
    expect(end).toEqual(new Date(2026, 5, 1));
  });
});
