import { describe, expect, it } from "vitest";
import { calculateDailySummary, type SummaryAppointment } from "./daily-summary";

function apt(overrides: Partial<SummaryAppointment>): SummaryAppointment {
  return {
    status: "SCHEDULED",
    appointmentType: "SPAY",
    preOpExamDecision: null,
    surgicalOutcome: null,
    ...overrides,
  };
}

describe("calculateDailySummary", () => {
  it("counts total regardless of state", () => {
    expect(calculateDailySummary([apt({}), apt({ status: "DISCHARGED" })]).total).toBe(2);
  });

  it("counts anything not discharged/cancelled/no-show as pending, including medical hold", () => {
    const result = calculateDailySummary([
      apt({ status: "SCHEDULED" }),
      apt({ status: "SURGERY" }),
      apt({ status: "MEDICAL_HOLD" }),
      apt({ status: "DISCHARGED" }),
      apt({ status: "CANCELLED" }),
      apt({ status: "NO_SHOW" }),
    ]);
    expect(result.pending).toBe(3);
    expect(result.cancelledOrNoShow).toBe(2);
  });

  it("counts a declined pre-op exam regardless of final status", () => {
    const result = calculateDailySummary([apt({ preOpExamDecision: "DECLINED" }), apt({ preOpExamDecision: "APPROVED" })]);
    expect(result.declined).toBe(1);
  });

  it("counts a deceased surgical outcome as a death", () => {
    const result = calculateDailySummary([apt({ surgicalOutcome: "DECEASED" }), apt({ surgicalOutcome: "UNEVENTFUL" })]);
    expect(result.deaths).toBe(1);
  });

  it("counts uneventful and complicated spay/neuter outcomes as successful surgeries, not aborted or deceased", () => {
    const result = calculateDailySummary([
      apt({ appointmentType: "SPAY", surgicalOutcome: "UNEVENTFUL" }),
      apt({ appointmentType: "NEUTER", surgicalOutcome: "COMPLICATED" }),
      apt({ appointmentType: "SPAY", surgicalOutcome: "ABORTED" }),
      apt({ appointmentType: "SPAY", surgicalOutcome: "DECEASED" }),
      apt({ appointmentType: "VACCINE", surgicalOutcome: "UNEVENTFUL" }),
    ]);
    expect(result.successfulSurgeries).toBe(2);
  });

  it("counts discharged vaccine/microchip visits as wellness, not before discharge", () => {
    const result = calculateDailySummary([
      apt({ appointmentType: "VACCINE", status: "DISCHARGED" }),
      apt({ appointmentType: "MICROCHIP", status: "DISCHARGED" }),
      apt({ appointmentType: "VACCINE", status: "RECOVERY" }),
    ]);
    expect(result.wellness).toBe(2);
  });

  it("counts discharged rechecks", () => {
    const result = calculateDailySummary([
      apt({ appointmentType: "RECHECK", status: "DISCHARGED" }),
      apt({ appointmentType: "RECHECK", status: "SCHEDULED" }),
    ]);
    expect(result.rechecks).toBe(1);
  });

  it("returns all zeroes for an empty day", () => {
    expect(calculateDailySummary([])).toEqual({
      total: 0,
      pending: 0,
      declined: 0,
      deaths: 0,
      successfulSurgeries: 0,
      wellness: 0,
      rechecks: 0,
      cancelledOrNoShow: 0,
    });
  });
});
