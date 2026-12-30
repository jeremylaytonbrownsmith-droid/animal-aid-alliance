/**
 * Pure. Parses a dollar amount typed by staff (e.g. "45", "45.5",
 * "45.50") into integer cents without floating-point rounding —
 * string-split the decimal point rather than `Math.round(x * 100)`,
 * which can land on 2099 instead of 2100 for some inputs. Returns null
 * for anything that isn't a plain non-negative amount with at most two
 * decimal places.
 */
export function parseDollarsToCents(input: string): number | null {
  const trimmed = input.trim();
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(trimmed);
  if (!match) return null;

  const dollars = Number(match[1]);
  const cents = Number((match[2] ?? "0").padEnd(2, "0"));
  return dollars * 100 + cents;
}
