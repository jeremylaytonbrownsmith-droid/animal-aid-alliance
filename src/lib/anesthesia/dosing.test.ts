import { describe, expect, it } from "vitest";
import { calculateDose, poundsToKg } from "./dosing";

describe("calculateDose", () => {
  it("computes dose and volume from weight and per-kg rate", () => {
    const result = calculateDose({ weightKg: 10, dosePerKgMg: 0.5, concentrationMgPerMl: 10 });
    expect(result).toEqual({ doseMg: 5, volumeMl: 0.5 });
  });

  it("rounds to three decimal places", () => {
    const result = calculateDose({ weightKg: 3.33, dosePerKgMg: 0.3, concentrationMgPerMl: 1 });
    expect(result.doseMg).toBeCloseTo(0.999, 3);
  });

  it("rejects a non-positive weight", () => {
    expect(() =>
      calculateDose({ weightKg: 0, dosePerKgMg: 1, concentrationMgPerMl: 1 }),
    ).toThrow(/weightKg/);
  });

  it("rejects a non-positive dose rate", () => {
    expect(() =>
      calculateDose({ weightKg: 5, dosePerKgMg: -1, concentrationMgPerMl: 1 }),
    ).toThrow(/dosePerKgMg/);
  });

  it("rejects a non-positive concentration", () => {
    expect(() =>
      calculateDose({ weightKg: 5, dosePerKgMg: 1, concentrationMgPerMl: 0 }),
    ).toThrow(/concentrationMgPerMl/);
  });
});

describe("poundsToKg", () => {
  it("converts pounds to kilograms", () => {
    expect(poundsToKg(22.0462262185)).toBeCloseTo(10, 3);
  });

  it("rejects a non-positive weight", () => {
    expect(() => poundsToKg(0)).toThrow(/pounds/);
  });
});
