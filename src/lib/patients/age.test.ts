import { describe, expect, it } from "vitest";
import { calculateAge, formatAge } from "./age";

describe("calculateAge", () => {
  it("computes whole years and months", () => {
    const age = calculateAge(new Date("2023-06-15"), false, new Date("2026-08-10"));
    expect(age).toEqual({ years: 3, months: 1, estimated: false });
  });

  it("rolls back a year when the month/day hasn't occurred yet this year", () => {
    const age = calculateAge(new Date("2024-12-20"), false, new Date("2026-12-01"));
    expect(age).toEqual({ years: 1, months: 11, estimated: false });
  });

  it("handles a birth date exactly on the as-of date", () => {
    const age = calculateAge(new Date("2026-01-01"), false, new Date("2026-01-01"));
    expect(age).toEqual({ years: 0, months: 0, estimated: false });
  });

  it("carries the estimated flag through", () => {
    const age = calculateAge(new Date("2024-01-01"), true, new Date("2026-01-01"));
    expect(age.estimated).toBe(true);
  });

  it("rejects a birth date in the future", () => {
    expect(() => calculateAge(new Date("2027-01-01"), false, new Date("2026-01-01"))).toThrow(
      /future/,
    );
  });
});

describe("formatAge", () => {
  it("formats years and months together", () => {
    expect(formatAge({ years: 2, months: 3, estimated: false })).toBe("2 yr 3 mo");
  });

  it("formats months-only for under a year", () => {
    expect(formatAge({ years: 0, months: 7, estimated: false })).toBe("7 mo");
  });

  it("formats whole years without a trailing 0 mo", () => {
    expect(formatAge({ years: 4, months: 0, estimated: false })).toBe("4 yr");
  });

  it("prefixes estimated ages with ~", () => {
    expect(formatAge({ years: 2, months: 0, estimated: true })).toBe("about 2 yr");
  });
});
