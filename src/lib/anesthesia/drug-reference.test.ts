import { describe, expect, it } from "vitest";
import { checkDoseRange, findDrugReference } from "./drug-reference";

describe("findDrugReference", () => {
  it("finds a known drug by exact name", () => {
    expect(findDrugReference("Ketamine")?.name).toBe("Ketamine");
  });

  it("matches case-insensitively", () => {
    expect(findDrugReference("ketamine")?.name).toBe("Ketamine");
    expect(findDrugReference("KETAMINE")?.name).toBe("Ketamine");
  });

  it("ignores surrounding whitespace", () => {
    expect(findDrugReference("  Ketamine  ")?.name).toBe("Ketamine");
  });

  it("returns undefined for an unknown drug", () => {
    expect(findDrugReference("Something Made Up")).toBeUndefined();
  });

  it("returns undefined for an empty string", () => {
    expect(findDrugReference("")).toBeUndefined();
    expect(findDrugReference("   ")).toBeUndefined();
  });
});

describe("checkDoseRange", () => {
  const ref = { name: "Test Drug", minDosePerKgMg: 1, maxDosePerKgMg: 2 };

  it("reports unknown when there is no reference", () => {
    expect(checkDoseRange(1.5, undefined)).toBe("unknown");
  });

  it("reports within for a dose inside the range", () => {
    expect(checkDoseRange(1.5, ref)).toBe("within");
  });

  it("treats the exact minimum as within", () => {
    expect(checkDoseRange(1, ref)).toBe("within");
  });

  it("treats the exact maximum as within", () => {
    expect(checkDoseRange(2, ref)).toBe("within");
  });

  it("reports below for a dose under the minimum", () => {
    expect(checkDoseRange(0.9, ref)).toBe("below");
  });

  it("reports above for a dose over the maximum", () => {
    expect(checkDoseRange(2.1, ref)).toBe("above");
  });
});
