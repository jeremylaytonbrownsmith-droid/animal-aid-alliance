/** Spec section 5: "capacity by category." A real admin screen for
 * configuring this per clinic/date doesn't exist yet — see DECISIONS.md.
 * This fixed default lets booking and the capacity check work now
 * without guessing at a UI the client hasn't confirmed the shape of. */
export const DEFAULT_DAILY_CAPACITY_PER_CATEGORY = 20;
