import { describe, expect, it } from "vitest";
import { calendarDaysBetween, minutesInStage } from "./demo-day";
import { localDateKey } from "../time/clinic-time";

describe("calendarDaysBetween", () => {
  it("is zero at any two times on the same day", () => {
    expect(calendarDaysBetween(new Date(2026, 11, 31, 8), new Date(2026, 11, 31, 23, 59))).toBe(0);
  });
  it("counts calendar days, not 24-hour blocks", () => {
    expect(calendarDaysBetween(new Date(2026, 11, 31, 23), new Date(2027, 0, 1, 1))).toBe(1);
  });
  it("is unaffected by daylight-saving changes", () => {
    expect(calendarDaysBetween(new Date(2027, 2, 13, 9), new Date(2027, 2, 15, 9))).toBe(2);
    expect(calendarDaysBetween(new Date(2027, 10, 6, 9), new Date(2027, 10, 8, 9))).toBe(2);
  });
  it("is negative when the target is earlier", () => {
    expect(calendarDaysBetween(new Date(2027, 0, 3), new Date(2027, 0, 1))).toBe(-2);
  });
});

describe("minutesInStage", () => {
  it("is always a positive number under an hour", () => {
    for (let i = 0; i < 20; i++) {
      expect(minutesInStage(i)).toBeGreaterThan(0);
      expect(minutesInStage(i)).toBeLessThan(60);
    }
  });
});

describe("localDateKey", () => {
  it("uses the local calendar date late in the evening", () => {
    expect(localDateKey(new Date(2026, 11, 31, 23, 30))).toBe("2026-12-31");
  });
});
