/** Spec section 9: "Require clinical verification of calculations."
 * This computes the suggested dose/volume from weight and a per-kg rate —
 * it does NOT decide anything clinically; it's the number a vet tech
 * verifies before administering, matching AnesthesiaDrugEntry's split
 * between calculatedDose/calculatedVolume and the separate actualDose/
 * actualVolume that's recorded after administration (never the same
 * field, so a correction never silently overwrites what was calculated).
 *
 * Still gated per CLAUDE.md hard rule 6 — this function existing and
 * being tested is not the same as this module being cleared for a real
 * patient; that needs a licensed veterinarian's review first. */
export interface DoseCalculationInput {
  weightKg: number;
  dosePerKgMg: number;
  concentrationMgPerMl: number;
}

export interface DoseCalculationResult {
  doseMg: number;
  volumeMl: number;
}

export function calculateDose({
  weightKg,
  dosePerKgMg,
  concentrationMgPerMl,
}: DoseCalculationInput): DoseCalculationResult {
  if (weightKg <= 0) {
    throw new Error("weightKg must be positive");
  }
  if (dosePerKgMg <= 0) {
    throw new Error("dosePerKgMg must be positive");
  }
  if (concentrationMgPerMl <= 0) {
    throw new Error("concentrationMgPerMl must be positive");
  }

  const doseMg = weightKg * dosePerKgMg;
  const volumeMl = doseMg / concentrationMgPerMl;

  // Rounded to a volume a syringe can actually measure — three decimal
  // places, not left at full floating-point precision, which would read
  // as false confidence on a drug label.
  return {
    doseMg: Math.round(doseMg * 1000) / 1000,
    volumeMl: Math.round(volumeMl * 1000) / 1000,
  };
}

export function poundsToKg(pounds: number): number {
  if (pounds <= 0) {
    throw new Error("pounds must be positive");
  }
  return Math.round(((pounds / 2.2046226218) * 1000)) / 1000;
}
