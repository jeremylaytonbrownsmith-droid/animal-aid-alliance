import { describe, expect, it } from "vitest";
import { canTransition, getAllowedNextStatuses } from "./status-transitions";

describe("canTransition", () => {
  it("allows the normal pipeline order", () => {
    expect(canTransition("SCHEDULED", "CHECKED_IN")).toBe(true);
    expect(canTransition("CHECKED_IN", "PRE_OP")).toBe(true);
    expect(canTransition("PRE_OP", "ANESTHESIA")).toBe(true);
    expect(canTransition("ANESTHESIA", "SURGERY")).toBe(true);
    expect(canTransition("SURGERY", "RECOVERY")).toBe(true);
    expect(canTransition("RECOVERY", "READY_FOR_DISCHARGE")).toBe(true);
    expect(canTransition("READY_FOR_DISCHARGE", "DISCHARGED")).toBe(true);
  });

  it("allows surgery to detour through vaccination/microchip before recovery", () => {
    expect(canTransition("SURGERY", "VACCINATION_MICROCHIP")).toBe(true);
    expect(canTransition("VACCINATION_MICROCHIP", "RECOVERY")).toBe(true);
  });

  it("rejects skipping stages", () => {
    expect(canTransition("SCHEDULED", "SURGERY")).toBe(false);
    expect(canTransition("CHECKED_IN", "RECOVERY")).toBe(false);
  });

  it("rejects moving backwards in the pipeline", () => {
    expect(canTransition("SURGERY", "PRE_OP")).toBe(false);
  });

  it("allows any active stage to go on medical hold", () => {
    expect(canTransition("PRE_OP", "MEDICAL_HOLD")).toBe(true);
    expect(canTransition("RECOVERY", "MEDICAL_HOLD")).toBe(true);
  });

  it("allows resuming from medical hold into any active stage", () => {
    expect(canTransition("MEDICAL_HOLD", "SURGERY")).toBe(true);
    expect(canTransition("MEDICAL_HOLD", "CHECKED_IN")).toBe(true);
  });

  it("treats terminal statuses as having no further transitions", () => {
    expect(getAllowedNextStatuses("DISCHARGED")).toEqual([]);
    expect(getAllowedNextStatuses("CANCELLED")).toEqual([]);
    expect(getAllowedNextStatuses("NO_SHOW")).toEqual([]);
  });

  it("rejects a transition out of a terminal status", () => {
    expect(canTransition("DISCHARGED", "RECOVERY")).toBe(false);
  });
});
