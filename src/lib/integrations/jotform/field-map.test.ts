import { afterEach, describe, expect, it } from "vitest";
import { loadJotformFieldMap } from "./field-map";

describe("loadJotformFieldMap", () => {
  afterEach(() => {
    delete process.env.JOTFORM_FIELD_MAP;
  });

  it("returns an empty map when the env var is unset", () => {
    expect(loadJotformFieldMap()).toEqual({});
  });

  it("parses a valid JSON mapping", () => {
    process.env.JOTFORM_FIELD_MAP = JSON.stringify({ q3_name: "ownerFirstName", q4_email: "email" });
    expect(loadJotformFieldMap()).toEqual({ q3_name: "ownerFirstName", q4_email: "email" });
  });

  it("drops entries whose value isn't a recognized normalized field", () => {
    process.env.JOTFORM_FIELD_MAP = JSON.stringify({ q3_name: "ownerFirstName", q9_bogus: "notARealField" });
    expect(loadJotformFieldMap()).toEqual({ q3_name: "ownerFirstName" });
  });

  it("accepts a [first, last] pair target for a composite name field", () => {
    process.env.JOTFORM_FIELD_MAP = JSON.stringify({ q3_name: ["ownerFirstName", "ownerLastName"] });
    expect(loadJotformFieldMap()).toEqual({ q3_name: ["ownerFirstName", "ownerLastName"] });
  });

  it("drops a pair target that isn't exactly two recognized fields", () => {
    process.env.JOTFORM_FIELD_MAP = JSON.stringify({
      q3_name: ["ownerFirstName"],
      q4_name: ["ownerFirstName", "notARealField"],
      q5_name: ["ownerFirstName", "ownerLastName", "email"],
    });
    expect(loadJotformFieldMap()).toEqual({});
  });

  it("returns an empty map rather than throwing on malformed JSON", () => {
    process.env.JOTFORM_FIELD_MAP = "{not valid json";
    expect(loadJotformFieldMap()).toEqual({});
  });

  it("returns an empty map when the JSON is a non-object (e.g. an array)", () => {
    process.env.JOTFORM_FIELD_MAP = "[1,2,3]";
    expect(loadJotformFieldMap()).toEqual({});
  });
});
