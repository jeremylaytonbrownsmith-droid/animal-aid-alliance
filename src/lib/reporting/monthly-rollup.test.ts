import { describe, expect, it } from "vitest";
import { lastNMonthKeys, monthKey, sumCentsByMonth } from "./monthly-rollup";

describe("monthKey", () => {
  it("formats year and month, zero-padded", () => {
    expect(monthKey(new Date(2026, 0, 15))).toBe("2026-01");
    expect(monthKey(new Date(2026, 11, 1))).toBe("2026-12");
  });

  it("uses local time, not a UTC-shifted slice", () => {
    // 11pm local on the last day of the month must not roll into next month.
    const lateNight = new Date(2026, 2, 31, 23, 30);
    expect(monthKey(lateNight)).toBe("2026-03");
  });
});

describe("sumCentsByMonth", () => {
  it("sums amounts per month key", () => {
    const totals = sumCentsByMonth([
      { monthKey: "2026-01", amountCents: 1000 },
      { monthKey: "2026-01", amountCents: 500 },
      { monthKey: "2026-02", amountCents: 250 },
    ]);
    expect(totals.get("2026-01")).toBe(1500);
    expect(totals.get("2026-02")).toBe(250);
  });

  it("returns an empty map for no entries", () => {
    expect(sumCentsByMonth([]).size).toBe(0);
  });
});

describe("lastNMonthKeys", () => {
  it("returns the last N months ending at the given date, oldest first", () => {
    expect(lastNMonthKeys(new Date(2026, 2, 15), 3)).toEqual(["2026-01", "2026-02", "2026-03"]);
  });

  it("crosses a year boundary", () => {
    expect(lastNMonthKeys(new Date(2026, 1, 1), 4)).toEqual(["2025-11", "2025-12", "2026-01", "2026-02"]);
  });

  it("returns just the one month for count 1", () => {
    expect(lastNMonthKeys(new Date(2026, 5, 1), 1)).toEqual(["2026-06"]);
  });
});
