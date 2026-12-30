import { z } from "zod";
import { describe, expect, it } from "vitest";
import { optionalPositiveNumber } from "./optional-number";

describe("the bug this fixes", () => {
  it("the naive pattern rejects a blank field instead of treating it as absent", () => {
    const naive = z.coerce.number().positive().optional();
    // This is exactly what happened in the check-in form: a blank
    // measuredWeightLb field submits as "" and fails validation instead
    // of being skipped, blocking the whole form.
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
