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
