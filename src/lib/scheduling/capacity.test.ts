import { describe, expect, it } from "vitest";
import { checkAppointmentCapacity } from "./capacity";

describe("checkAppointmentCapacity", () => {
  it("allows booking under capacity", () => {
    expect(checkAppointmentCapacity({ bookedCount: 5, capacity: 10, override: false })).toEqual({
      allowed: true,
    });
  });

  it("blocks booking at capacity without an override", () => {
    const result = checkAppointmentCapacity({ bookedCount: 10, capacity: 10, override: false });
    expect(result.allowed).toBe(false);
    expect(result.reason).toMatch(/at capacity/);
  });

  it("blocks booking over capacity without an override", () => {
    const result = checkAppointmentCapacity({ bookedCount: 11, capacity: 10, override: false });
    expect(result.allowed).toBe(false);
  });

  it("allows an authorized override past capacity", () => {
    const result = checkAppointmentCapacity({ bookedCount: 10, capacity: 10, override: true });
    expect(result.allowed).toBe(true);
    expect(result.reason).toMatch(/override/);
  });

  it("rejects a negative capacity as a configuration error", () => {
    expect(() =>
      checkAppointmentCapacity({ bookedCount: 0, capacity: -1, override: false }),
    ).toThrow(/negative/);
  });
});
