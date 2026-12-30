/** Spec section 5: capacity by surgery category, with overbooking blocked
 * unless explicitly overridden by an authorized user. Pure so the booking
 * flow can check this before ever touching the database. */
export interface CapacityCheckInput {
  bookedCount: number;
  capacity: number;
  override: boolean;
}

export interface CapacityCheckResult {
  allowed: boolean;
  reason?: string;
}

export function checkAppointmentCapacity({
  bookedCount,
  capacity,
  override,
}: CapacityCheckInput): CapacityCheckResult {
  if (capacity < 0) {
    throw new Error("capacity cannot be negative");
  }
  if (bookedCount < capacity) {
    return { allowed: true };
  }
  if (override) {
    return { allowed: true, reason: "capacity reached — booked via authorized override" };
  }
  return { allowed: false, reason: `category is at capacity (${bookedCount}/${capacity})` };
}
