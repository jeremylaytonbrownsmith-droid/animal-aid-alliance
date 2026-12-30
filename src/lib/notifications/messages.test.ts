import { describe, expect, it } from "vitest";
import { composeAppointmentConfirmation } from "./messages";

describe("composeAppointmentConfirmation", () => {
  it("includes the patient name, owner first name, and formatted date", () => {
    const result = composeAppointmentConfirmation({
      ownerFirstName: "Priya",
      patientName: "Biscuit",
      appointmentType: "SPAY",
      scheduledDate: new Date("2026-06-15T00:00:00"),
    });
    expect(result.subject).toContain("Biscuit");
    expect(result.body).toContain("Priya");
    expect(result.body).toContain("Biscuit");
    expect(result.body).toContain("spay");
    expect(result.body).toContain("Monday, June 15, 2026");
  });

  it("lowercases the appointment type", () => {
    const result = composeAppointmentConfirmation({
      ownerFirstName: "Jo",
      patientName: "Luna",
      appointmentType: "RECHECK",
      scheduledDate: new Date("2026-01-01T00:00:00"),
    });
    expect(result.body).toContain("recheck");
  });
});
