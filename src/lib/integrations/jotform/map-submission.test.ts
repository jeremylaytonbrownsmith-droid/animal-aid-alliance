import { describe, expect, it } from "vitest";
import { mapJotformSubmission } from "./map-submission";

describe("mapJotformSubmission", () => {
  it("maps a plain string field via the field map", () => {
    const result = mapJotformSubmission({ q4_email: "jane@example.com" }, { q4_email: "email" });
    expect(result.parsed).toEqual({ email: "jane@example.com" });
    expect(result.unmappedKeys).toEqual([]);
  });

  it("flattens a composite name field into a single string when mapped to one target", () => {
    const result = mapJotformSubmission(
      { q3_name: { first: "Jane", last: "Doe" } },
      { q3_name: "ownerFirstName" },
    );
    expect(result.parsed).toEqual({ ownerFirstName: "Jane Doe" });
  });

  it("splits a composite name field into first/last when mapped to a [first, last] pair", () => {
    const result = mapJotformSubmission(
      { q3_name: { first: "Jane", last: "Doe" } },
      { q3_name: ["ownerFirstName", "ownerLastName"] },
    );
    expect(result.parsed).toEqual({ ownerFirstName: "Jane", ownerLastName: "Doe" });
  });

  it("splits a composite name field with only a first name present", () => {
    const result = mapJotformSubmission(
      { q3_name: { first: "Jane", last: "" } },
      { q3_name: ["ownerFirstName", "ownerLastName"] },
    );
    expect(result.parsed).toEqual({ ownerFirstName: "Jane" });
  });

  it("falls back to the first target when a [first, last] pair is mapped to a non-composite value", () => {
    const result = mapJotformSubmission({ q3_name: "Jane Doe" }, { q3_name: ["ownerFirstName", "ownerLastName"] });
    expect(result.parsed).toEqual({ ownerFirstName: "Jane Doe" });
  });

  it("flattens a composite field that only has a 'full' value", () => {
    const result = mapJotformSubmission({ q5_phone: { full: "919-555-0100" } }, { q5_phone: "phone" });
    expect(result.parsed).toEqual({ phone: "919-555-0100" });
  });

  it("reports every key as unmapped when the field map is empty", () => {
    const result = mapJotformSubmission({ q1_petName: "Biscuit", q2_species: "Canine" }, {});
    expect(result.parsed).toEqual({});
    expect(result.unmappedKeys.sort()).toEqual(["q1_petName", "q2_species"]);
  });

  it("lists keys the field map doesn't recognize alongside ones it does", () => {
    const result = mapJotformSubmission(
      { q1_petName: "Biscuit", q9_unknownWidget: "???" },
      { q1_petName: "patientName" },
    );
    expect(result.parsed).toEqual({ patientName: "Biscuit" });
    expect(result.unmappedKeys).toEqual(["q9_unknownWidget"]);
  });

  it("drops empty/whitespace-only string values rather than keeping a blank", () => {
    const result = mapJotformSubmission({ q6_microchip: "   " }, { q6_microchip: "microchipNumber" });
    expect(result.parsed).toEqual({});
  });

  it("drops a composite value with neither first/last nor full", () => {
    const result = mapJotformSubmission({ q7_weird: { type: "signature", url: null } }, { q7_weird: "species" });
    expect(result.parsed).toEqual({});
  });

  it("ignores null/undefined raw values without throwing", () => {
    const result = mapJotformSubmission({ q8_optional: null }, { q8_optional: "microchipNumber" });
    expect(result.parsed).toEqual({});
  });
});
