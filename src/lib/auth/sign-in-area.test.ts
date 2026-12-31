import { describe, expect, it } from "vitest";
import { parseArea } from "./sign-in-area";

describe("parseArea", () => {
  it("opens the veterinarian side only when asked", () => {
    expect(parseArea("vet")).toBe("vet");
    expect(parseArea("staff")).toBe("staff");
  });

  it("falls back to staff for anything missing or unknown", () => {
    expect(parseArea(undefined)).toBe("staff");
    expect(parseArea(null)).toBe("staff");
    expect(parseArea("constructor")).toBe("staff");
  });
});
