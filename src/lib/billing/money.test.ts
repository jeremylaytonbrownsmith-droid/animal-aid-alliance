import { describe, expect, it } from "vitest";
import { parseDollarsToCents } from "./money";

describe("parseDollarsToCents", () => {
  it("parses whole dollars", () => {
    expect(parseDollarsToCents("45")).toBe(4500);
  });

  it("parses two decimal places", () => {
    expect(parseDollarsToCents("45.50")).toBe(4550);
  });

  it("parses a single decimal place without rounding error", () => {
    expect(parseDollarsToCents("45.5")).toBe(4550);
    expect(parseDollarsToCents("0.1")).toBe(10);
    expect(parseDollarsToCents("0.3")).toBe(30);
  });

  it("parses zero", () => {
    expect(parseDollarsToCents("0")).toBe(0);
    expect(parseDollarsToCents("0.00")).toBe(0);
  });

  it("rejects negative amounts", () => {
    expect(parseDollarsToCents("-5")).toBeNull();
  });

  it("rejects more than two decimal places", () => {
    expect(parseDollarsToCents("45.123")).toBeNull();
  });

  it("rejects non-numeric input", () => {
    expect(parseDollarsToCents("abc")).toBeNull();
    expect(parseDollarsToCents("")).toBeNull();
    expect(parseDollarsToCents("$45")).toBeNull();
  });
});
