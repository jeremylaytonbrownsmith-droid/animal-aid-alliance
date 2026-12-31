import { describe, expect, it } from "vitest";
import { toLabel } from "./labels";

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
