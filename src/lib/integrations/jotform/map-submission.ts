/** Jotform identifies fields by an auto-assigned question ID (q1_,
 * q2_, ...) tied to add-order in their form builder, not something you
 * choose or can predict in advance — confirmed from Jotform's own
 * developer docs. There is no way to know the real keys until a real
 * form exists in a real account, so this never hardcodes a guessed
 * mapping. `fieldMap` is supplied at call time (see field-map.ts,
 * loaded from an env var) and starts empty — every raw key is
 * "unmapped" until someone fills it in from a real test submission,
 * which is the point: a wrong guess fails loudly (shown to staff as
 * unmapped), not silently.
 *
 * A Jotform "composite" field (their Name or Phone widgets) submits as
 * a nested object rather than a plain string — e.g. a Name field as
 * `{first, last}`. Confidence on the exact shape of other composite
 * widgets (e-signature in particular) is low per Jotform's own
 * community reports, so this only special-cases the two composites
 * this form is expected to need and otherwise coerces to a plain
 * string, never throwing on an unexpected shape.
 */

export type JotformNormalizedField =
  | "ownerFirstName"
  | "ownerLastName"
  | "email"
  | "phone"
  | "patientName"
  | "species"
  | "microchipNumber";

export interface JotformMappingResult {
  parsed: Partial<Record<JotformNormalizedField, string>>;
  unmappedKeys: string[];
}

/** A field map entry is usually one target field. For a composite
 * Jotform Name widget specifically, map it to a [first, last] pair
 * instead of one target — splitting first/last on the one field this
 * app actually needs split, rather than joining them into a single
 * string and losing the distinction. */
export type JotformFieldMapTarget = JotformNormalizedField | [JotformNormalizedField, JotformNormalizedField];

function asFirstLast(value: unknown): { first?: string; last?: string } | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const obj = value as Record<string, unknown>;
  if (typeof obj.first !== "string" && typeof obj.last !== "string") return undefined;
  const first = typeof obj.first === "string" ? obj.first.trim() : "";
  const last = typeof obj.last === "string" ? obj.last.trim() : "";
  return { first: first || undefined, last: last || undefined };
}

function coerceToString(value: unknown): string | undefined {
  if (value == null) return undefined;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed === "" ? undefined : trimmed;
  }
  if (typeof value === "object") {
    const firstLast = asFirstLast(value);
    if (firstLast) {
      return [firstLast.first, firstLast.last].filter((part): part is string => Boolean(part)).join(" ") || undefined;
    }
    const obj = value as Record<string, unknown>;
    if (typeof obj.full === "string") return coerceToString(obj.full);
  }
  return undefined;
}

export function mapJotformSubmission(
  rawRequest: Record<string, unknown>,
  fieldMap: Record<string, JotformFieldMapTarget>,
): JotformMappingResult {
  const parsed: Partial<Record<JotformNormalizedField, string>> = {};
  const unmappedKeys: string[] = [];

  for (const [rawKey, rawValue] of Object.entries(rawRequest)) {
    const target = fieldMap[rawKey];
    if (!target) {
      unmappedKeys.push(rawKey);
      continue;
    }
    if (Array.isArray(target)) {
      const firstLast = asFirstLast(rawValue);
      if (firstLast) {
        if (firstLast.first) parsed[target[0]] = firstLast.first;
        if (firstLast.last) parsed[target[1]] = firstLast.last;
        continue;
      }
      // Not actually a splittable composite — fall back to putting the
      // whole coerced value on the first target rather than dropping it.
      const value = coerceToString(rawValue);
      if (value !== undefined) parsed[target[0]] = value;
      continue;
    }
    const value = coerceToString(rawValue);
    if (value !== undefined) parsed[target] = value;
  }

  return { parsed, unmappedKeys };
}
