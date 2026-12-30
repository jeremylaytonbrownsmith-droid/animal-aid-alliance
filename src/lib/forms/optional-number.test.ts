import { z } from "zod";
import { describe, expect, it } from "vitest";
import { optionalEnum, optionalPositiveNumber } from "./optional-number";

describe("the bug this fixes", () => {
  it("the naive pattern rejects a blank field instead of treating it as absent", () => {
    const naive = z.coerce.number().positive().optional();
    // This is exactly what happened in the check-in form: a blank
    // measuredWeightLb field submits as "" and fails validation instead
    // of being skipped, blocking the whole form.
    expect(naive.safeParse("").success).toBe(false);
  });

  it("the same bug hits an optional enum fed by a <select> with nothing chosen", () => {
    const naive = z.enum(["NORMAL", "ABNORMAL"]).optional();
    expect(naive.safeParse("").success).toBe(false);
  });
});

describe("optionalPositiveNumber", () => {
  const schema = z.object({ weight: optionalPositiveNumber() });

  it("treats a blank string as absent", () => {
    expect(schema.safeParse({ weight: "" }).success).toBe(true);
    expect(schema.parse({ weight: "" }).weight).toBeUndefined();
  });

  it("treats a missing field as absent", () => {
    expect(schema.safeParse({}).success).toBe(true);
  });

  it("coerces a valid numeric string", () => {
    expect(schema.parse({ weight: "15" }).weight).toBe(15);
  });

  it("still rejects zero or negative values", () => {
    expect(schema.safeParse({ weight: "0" }).success).toBe(false);
    expect(schema.safeParse({ weight: "-5" }).success).toBe(false);
  });
});

describe("optionalEnum", () => {
  const schema = z.object({ finding: optionalEnum(["NORMAL", "ABNORMAL", "COULD_NOT_EXAM"]) });

  it("treats a blank string as absent", () => {
    expect(schema.safeParse({ finding: "" }).success).toBe(true);
    expect(schema.parse({ finding: "" }).finding).toBeUndefined();
  });

  it("treats a missing field as absent", () => {
    expect(schema.safeParse({}).success).toBe(true);
  });

  it("accepts a valid enum value", () => {
    expect(schema.parse({ finding: "ABNORMAL" }).finding).toBe("ABNORMAL");
  });

  it("still rejects an invalid value", () => {
    expect(schema.safeParse({ finding: "NOT_A_REAL_FINDING" }).success).toBe(false);
  });
});
