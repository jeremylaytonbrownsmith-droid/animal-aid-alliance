import { describe, expect, it } from "vitest";
import { totalPayments } from "./collected";

describe("totalPayments", () => {
  it("keeps waived fees out of the money collected", () => {
    expect(
      totalPayments([
        { amountCents: 5000, method: "CARD", voidedAt: null },
        { amountCents: 2500, method: "CASH", voidedAt: null },
        { amountCents: 12000, method: "WAIVED", voidedAt: null },
      ]),
    ).toEqual({ collectedCents: 7500, waivedCents: 12000 });
  });

  it("ignores voided payments and voided waivers", () => {
    const voidedAt = new Date("2026-01-01");
    expect(
      totalPayments([
        { amountCents: 5000, method: "CHECK", voidedAt },
        { amountCents: 12000, method: "WAIVED", voidedAt },
      ]),
    ).toEqual({ collectedCents: 0, waivedCents: 0 });
  });
});
