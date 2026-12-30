import { describe, expect, it } from "vitest";
import { canPerformClinicalCare, canSignClinicalRecord, canStaffDischarge, canStaffRecovery } from "./permissions";

describe("canSignClinicalRecord", () => {
  it("allows veterinarians and clinic directors", () => {
    expect(canSignClinicalRecord("VETERINARIAN")).toBe(true);
    expect(canSignClinicalRecord("CLINIC_DIRECTOR")).toBe(true);
  });

  it("rejects everyone else, including administrators", () => {
    expect(canSignClinicalRecord("ADMINISTRATOR")).toBe(false);
    expect(canSignClinicalRecord("REGISTERED_VET_TECH")).toBe(false);
    expect(canSignClinicalRecord("VET_ASSISTANT")).toBe(false);
    expect(canSignClinicalRecord("SUPERVISED_STUDENT")).toBe(false);
    expect(canSignClinicalRecord("CHECKIN_VOLUNTEER")).toBe(false);
    expect(canSignClinicalRecord("RECOVERY_VOLUNTEER")).toBe(false);
    expect(canSignClinicalRecord("DISCHARGE_VOLUNTEER")).toBe(false);
    expect(canSignClinicalRecord("FINANCE_ADMINISTRATOR")).toBe(false);
    expect(canSignClinicalRecord("COMMUNITY_PARTNER")).toBe(false);
  });
});

describe("canPerformClinicalCare", () => {
  it("allows clinical staff and supervised students", () => {
    expect(canPerformClinicalCare("VETERINARIAN")).toBe(true);
    expect(canPerformClinicalCare("CLINIC_DIRECTOR")).toBe(true);
    expect(canPerformClinicalCare("REGISTERED_VET_TECH")).toBe(true);
    expect(canPerformClinicalCare("VET_ASSISTANT")).toBe(true);
    expect(canPerformClinicalCare("SUPERVISED_STUDENT")).toBe(true);
  });

  it("rejects non-clinical roles, including administrators", () => {
    expect(canPerformClinicalCare("ADMINISTRATOR")).toBe(false);
    expect(canPerformClinicalCare("CHECKIN_VOLUNTEER")).toBe(false);
    expect(canPerformClinicalCare("RECOVERY_VOLUNTEER")).toBe(false);
    expect(canPerformClinicalCare("DISCHARGE_VOLUNTEER")).toBe(false);
    expect(canPerformClinicalCare("FINANCE_ADMINISTRATOR")).toBe(false);
    expect(canPerformClinicalCare("COMMUNITY_PARTNER")).toBe(false);
  });
});

describe("canStaffRecovery", () => {
  it("allows clinical staff plus the recovery volunteer role", () => {
    expect(canStaffRecovery("VETERINARIAN")).toBe(true);
    expect(canStaffRecovery("REGISTERED_VET_TECH")).toBe(true);
    expect(canStaffRecovery("RECOVERY_VOLUNTEER")).toBe(true);
  });

  it("rejects roles with no recovery responsibility", () => {
    expect(canStaffRecovery("ADMINISTRATOR")).toBe(false);
    expect(canStaffRecovery("CHECKIN_VOLUNTEER")).toBe(false);
    expect(canStaffRecovery("DISCHARGE_VOLUNTEER")).toBe(false);
    expect(canStaffRecovery("FINANCE_ADMINISTRATOR")).toBe(false);
    expect(canStaffRecovery("COMMUNITY_PARTNER")).toBe(false);
  });
});

describe("canStaffDischarge", () => {
  it("allows clinical staff plus the discharge volunteer role", () => {
    expect(canStaffDischarge("VETERINARIAN")).toBe(true);
    expect(canStaffDischarge("DISCHARGE_VOLUNTEER")).toBe(true);
  });

  it("rejects roles with no discharge responsibility", () => {
    expect(canStaffDischarge("ADMINISTRATOR")).toBe(false);
    expect(canStaffDischarge("CHECKIN_VOLUNTEER")).toBe(false);
    expect(canStaffDischarge("RECOVERY_VOLUNTEER")).toBe(false);
    expect(canStaffDischarge("FINANCE_ADMINISTRATOR")).toBe(false);
    expect(canStaffDischarge("COMMUNITY_PARTNER")).toBe(false);
  });
});
