import type { AppointmentStatus } from "./status-transitions";

/** The clinical record that applies at each step, so staff can open it
 * from the board or the patient's page. Labels name the record rather than
 * repeat the step. */
export const CLINICAL_ROUTES: Partial<Record<AppointmentStatus, { path: string; label: string }[]>> = {
  PRE_OP: [{ path: "exam", label: "Pre-op exam" }],
  ANESTHESIA: [{ path: "anesthesia", label: "Anesthesia record" }],
  SURGERY: [{ path: "surgery", label: "Surgery record" }],
  VACCINATION_MICROCHIP: [{ path: "vaccination", label: "Vaccine record" }],
  RECOVERY: [
    { path: "recovery", label: "Recovery notes" },
    { path: "prescriptions", label: "Prescriptions" },
  ],
  READY_FOR_DISCHARGE: [{ path: "discharge", label: "Discharge form" }],
};
