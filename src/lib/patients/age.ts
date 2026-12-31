/** Spec section 4: "actual or estimated birth date and calculated age."
 * Age is derived, never stored — so a patient's age is always correct as
 * of "now" instead of going stale the way a stored age field would. */
export interface AgeBreakdown {
  years: number;
  months: number;
  /** True when birthDate came from an estimate, not a known date — callers
   * should render this as "about 2 yr" rather than an exact age. */
  estimated: boolean;
}

export function calculateAge(
  birthDate: Date,
  estimated: boolean,
  asOf: Date = new Date(),
): AgeBreakdown {
  if (birthDate > asOf) {
    throw new Error("birthDate cannot be in the future");
  }

  let years = asOf.getFullYear() - birthDate.getFullYear();
  let months = asOf.getMonth() - birthDate.getMonth();

  if (asOf.getDate() < birthDate.getDate()) {
    months -= 1;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  return { years, months, estimated };
}

export function formatAge(age: AgeBreakdown): string {
  const prefix = age.estimated ? "about " : "";
  if (age.years === 0) {
    return `${prefix}${age.months} mo`;
  }
  if (age.months === 0) {
    return `${prefix}${age.years} yr`;
  }
  return `${prefix}${age.years} yr ${age.months} mo`;
}
