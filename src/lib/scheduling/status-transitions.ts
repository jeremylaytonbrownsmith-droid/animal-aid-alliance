/** Spec section 17: "Timestamp transitions" through the real-time
 * workflow dashboard's status list. This is the pipeline those
 * transitions are allowed to follow — pure and tested so the check-in,
 * board, and future clinical-stage pages all enforce the same rules
 * instead of each re-deciding what's a legal move.
 *
 * MEDICAL_HOLD can be reached from any active stage and resumed back
 * into any active stage — that's a staff judgment call, not a fixed
 * path, so it's intentionally permissive there. Everything else follows
 * the clinic-day pipeline in order. */
export type AppointmentStatus =
  | "SCHEDULED"
  | "CHECKED_IN"
  | "PRE_OP"
  | "ANESTHESIA"
  | "SURGERY"
  | "VACCINATION_MICROCHIP"
  | "RECOVERY"
  | "READY_FOR_DISCHARGE"
  | "DISCHARGED"
  | "MEDICAL_HOLD"
  | "CANCELLED"
  | "NO_SHOW";

const ACTIVE_STAGES: AppointmentStatus[] = [
  "CHECKED_IN",
  "PRE_OP",
  "ANESTHESIA",
  "SURGERY",
  "VACCINATION_MICROCHIP",
  "RECOVERY",
  "READY_FOR_DISCHARGE",
];

const PIPELINE: Record<AppointmentStatus, AppointmentStatus[]> = {
  SCHEDULED: ["CHECKED_IN", "CANCELLED", "NO_SHOW"],
  CHECKED_IN: ["PRE_OP", "MEDICAL_HOLD", "CANCELLED"],
  PRE_OP: ["ANESTHESIA", "MEDICAL_HOLD", "CANCELLED"],
  ANESTHESIA: ["SURGERY", "MEDICAL_HOLD"],
  SURGERY: ["VACCINATION_MICROCHIP", "RECOVERY", "MEDICAL_HOLD"],
  VACCINATION_MICROCHIP: ["RECOVERY", "MEDICAL_HOLD"],
  RECOVERY: ["READY_FOR_DISCHARGE", "MEDICAL_HOLD"],
  READY_FOR_DISCHARGE: ["DISCHARGED", "MEDICAL_HOLD"],
  DISCHARGED: [],
  MEDICAL_HOLD: ACTIVE_STAGES,
  CANCELLED: [],
  NO_SHOW: [],
};

export function getAllowedNextStatuses(from: AppointmentStatus): AppointmentStatus[] {
  return PIPELINE[from] ?? [];
}

export function canTransition(from: AppointmentStatus, to: AppointmentStatus): boolean {
  return getAllowedNextStatuses(from).includes(to);
}
