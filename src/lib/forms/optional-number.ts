import { z } from "zod";

/** Reproduced bug: `z.coerce.number().positive().optional()` coerces an
 * empty form field to the number 0 before `.optional()` ever runs, so a
 * blank optional field fails as "not positive" instead of being treated
 * as absent. Discovered when a check-in with no weight entered failed to
 * submit at all. Blank/undefined/null all resolve to undefined before
 * the number coercion runs, so leaving the field blank actually works. */
export function optionalPositiveNumber() {
  return z.preprocess(
    (value) => (value === "" || value === undefined || value === null ? undefined : value),
    z.coerce.number().positive().optional(),
  );
}

/** Same blank-field problem applies to any `z.enum(...).optional()` fed
 * by a plain HTML <select> with no value selected: the browser submits
 * an empty string, not an absent field, so `.optional()` never sees it
 * as absent either. */
export function optionalEnum<const T extends readonly [string, ...string[]]>(values: T) {
  return z.preprocess(
    (value) => (value === "" || value === undefined || value === null ? undefined : value),
    z.enum(values).optional(),
  );
}
