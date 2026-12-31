/** [UNVERIFIED] Standard published mg/kg dosing ranges from general
 * veterinary anesthesia pharmacology references, not this clinic's own
 * confirmed protocol. This is a reference check for a vet to notice an
 * outlier before administering — it does not replace clinical judgment,
 * and per CLAUDE.md hard rule 6 none of it is cleared for a real patient
 * until Dr. Daube or Dr. Boggs reviews the actual ranges this clinic
 * wants to use (which may differ from the generic values below). */
export interface DrugReference {
  name: string;
  minDosePerKgMg: number;
  maxDosePerKgMg: number;
}

export const DRUG_REFERENCE: DrugReference[] = [
  { name: "Ketamine", minDosePerKgMg: 5, maxDosePerKgMg: 10 },
  { name: "Dexmedetomidine", minDosePerKgMg: 0.005, maxDosePerKgMg: 0.02 },
  { name: "Butorphanol", minDosePerKgMg: 0.2, maxDosePerKgMg: 0.4 },
  { name: "Hydromorphone", minDosePerKgMg: 0.05, maxDosePerKgMg: 0.1 },
  { name: "Buprenorphine", minDosePerKgMg: 0.01, maxDosePerKgMg: 0.03 },
  { name: "Acepromazine", minDosePerKgMg: 0.01, maxDosePerKgMg: 0.05 },
  { name: "Midazolam", minDosePerKgMg: 0.1, maxDosePerKgMg: 0.3 },
  { name: "Propofol", minDosePerKgMg: 2, maxDosePerKgMg: 6 },
];

export function findDrugReference(name: string): DrugReference | undefined {
  const normalized = name.trim().toLowerCase();
  if (!normalized) return undefined;
  return DRUG_REFERENCE.find((d) => d.name.toLowerCase() === normalized);
}

export type DoseRangeStatus = "below" | "within" | "above" | "unknown";

export function checkDoseRange(dosePerKgMg: number, reference: DrugReference | undefined): DoseRangeStatus {
  if (!reference) return "unknown";
  if (dosePerKgMg < reference.minDosePerKgMg) return "below";
  if (dosePerKgMg > reference.maxDosePerKgMg) return "above";
  return "within";
}
