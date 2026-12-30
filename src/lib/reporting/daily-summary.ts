export type SummaryStatus =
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

export type SummaryAppointmentType = "SPAY" | "NEUTER" | "VACCINE" | "MICROCHIP" | "RECHECK";

export interface SummaryAppointment {
  status: SummaryStatus;
  appointmentType: SummaryAppointmentType;
  preOpExamDecision: string | null;
  surgicalOutcome: string | null;
}

export interface DailySummary {
  total: number;
  pending: number;
  declined: number;
  deaths: number;
  successfulSurgeries: number;
  wellness: number;
  rechecks: number;
  cancelledOrNoShow: number;
}

const DONE_STATUSES = new Set<SummaryStatus>(["DISCHARGED", "CANCELLED", "NO_SHOW"]);
const SURGICAL_TYPES = new Set<SummaryAppointmentType>(["SPAY", "NEUTER"]);
const WELLNESS_TYPES = new Set<SummaryAppointmentType>(["VACCINE", "MICROCHIP"]);

/** Same category definitions as calculateDailySummary, exposed per-row so
 * both the report page and its CSV export can filter the same list of
 * appointments down to one tile's category without the two definitions
 * drifting apart. */
export const REPORT_FILTERS: Record<string, (apt: SummaryAppointment) => boolean> = {
  pending: (apt) => !DONE_STATUSES.has(apt.status),
  declined: (apt) => apt.preOpExamDecision === "DECLINED",
  deaths: (apt) => apt.surgicalOutcome === "DECEASED",
  successfulSurgeries: (apt) => SURGICAL_TYPES.has(apt.appointmentType) && (apt.surgicalOutcome === "UNEVENTFUL" || apt.surgicalOutcome === "COMPLICATED"),
  wellness: (apt) => WELLNESS_TYPES.has(apt.appointmentType) && apt.status === "DISCHARGED",
  rechecks: (apt) => apt.appointmentType === "RECHECK" && apt.status === "DISCHARGED",
  cancelledOrNoShow: (apt) => apt.status === "CANCELLED" || apt.status === "NO_SHOW",
};

/**
 * Pure. Matches spec section 21's reporting categories (Pending/
 * Declined/Deaths/Successful Surgeries/Wellness/Rechecks/Total) — this
 * mapping is this team's interpretation, not spec-confirmed exact
 * wording, since onboarding records of the categories' precise
 * definitions weren't in the written brief. Confirm with the client if
 * the counts don't match their expectations.
 */
export function calculateDailySummary(appointments: SummaryAppointment[]): DailySummary {
  let pending = 0;
  let declined = 0;
  let deaths = 0;
  let successfulSurgeries = 0;
  let wellness = 0;
  let rechecks = 0;
  let cancelledOrNoShow = 0;

  for (const apt of appointments) {
    if (!DONE_STATUSES.has(apt.status)) pending++;
    if (apt.status === "CANCELLED" || apt.status === "NO_SHOW") cancelledOrNoShow++;
    if (apt.preOpExamDecision === "DECLINED") declined++;
    if (apt.surgicalOutcome === "DECEASED") deaths++;
    if (SURGICAL_TYPES.has(apt.appointmentType) && (apt.surgicalOutcome === "UNEVENTFUL" || apt.surgicalOutcome === "COMPLICATED")) {
      successfulSurgeries++;
    }
    if (WELLNESS_TYPES.has(apt.appointmentType) && apt.status === "DISCHARGED") wellness++;
    if (apt.appointmentType === "RECHECK" && apt.status === "DISCHARGED") rechecks++;
  }

  return { total: appointments.length, pending, declined, deaths, successfulSurgeries, wellness, rechecks, cancelledOrNoShow };
}
