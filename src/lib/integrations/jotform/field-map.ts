import type { JotformFieldMapTarget, JotformNormalizedField } from "./map-submission";

const NORMALIZED_FIELDS: readonly JotformNormalizedField[] = [
  "ownerFirstName",
  "ownerLastName",
  "email",
  "phone",
  "patientName",
  "species",
  "microchipNumber",
];

function isNormalizedField(value: unknown): value is JotformNormalizedField {
  return typeof value === "string" && (NORMALIZED_FIELDS as readonly string[]).includes(value);
}

function toTarget(value: unknown): JotformFieldMapTarget | undefined {
  if (isNormalizedField(value)) return value;
  if (Array.isArray(value) && value.length === 2 && isNormalizedField(value[0]) && isNormalizedField(value[1])) {
    return [value[0], value[1]];
  }
  return undefined;
}

/** No default mapping ships here — see map-submission.ts for why. Once
 * a real Jotform form exists, set JOTFORM_FIELD_MAP to a JSON object
 * of {"<real q-key from a test submission>": "<one of the normalized
 * field names>"}, or ["ownerFirstName","ownerLastName"] for a
 * composite Name field that should split rather than join. Malformed
 * or absent config means an empty map, not a crash — every webhook
 * still lands as a reviewable submission, just with everything shown
 * as unmapped until the env var is set. */
export function loadJotformFieldMap(): Record<string, JotformFieldMapTarget> {
  const raw = process.env.JOTFORM_FIELD_MAP;
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return {};
    const map: Record<string, JotformFieldMapTarget> = {};
    for (const [key, value] of Object.entries(parsed)) {
      const target = toTarget(value);
      if (target) map[key] = target;
    }
    return map;
  } catch {
    return {};
  }
}
