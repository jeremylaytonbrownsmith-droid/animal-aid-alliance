import { describe, expect, it } from "vitest";
import { formatMinutes, toLabel } from "./labels";

describe("toLabel", () => {
  it("writes codes in sentence case", () => {
    expect(toLabel("READY_FOR_DISCHARGE")).toBe("Ready for discharge");
    expect(toLabel("SPAY")).toBe("Spay");
  });

  it("keeps hyphens and vaccine abbreviations intact", () => {
    expect(toLabel("PRE_OP")).toBe("Pre-op");
    expect(toLabel("NO_SHOW")).toBe("No-show");
    expect(toLabel("FVRCP")).toBe("FVRCP");
    expect(toLabel("DAPP_DHPP")).toBe("DAPP/DHPP");
    expect(toLabel("FELV")).toBe("FeLV");
  });
});

describe("formatMinutes", () => {
  it("switches to hours after an hour", () => {
    expect(formatMinutes(0)).toBe("Just now");
    expect(formatMinutes(59)).toBe("59 min");
    expect(formatMinutes(60)).toBe("1 hr");
    expect(formatMinutes(106)).toBe("1 hr 46 min");
  });
});
