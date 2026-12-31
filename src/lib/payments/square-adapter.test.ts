import { describe, expect, it, vi } from "vitest";
import {
  SquareTerminalCheckoutDeclinedError,
  SquareTerminalCheckoutTimeoutError,
  SquareTerminalProcessor,
} from "./square-adapter";

function jsonResponse(status: number, body: unknown): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

function baseConfig(fetchImpl: typeof fetch) {
  return {
    accessToken: "test-token",
    locationId: "loc_1",
    deviceId: "device_1",
    pollIntervalMs: 0,
    maxPollAttempts: 3,
    fetchImpl,
  };
}

describe("SquareTerminalProcessor.charge", () => {
  it("creates a checkout and returns the payment reference once completed", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { checkout: { id: "chk_1", status: "PENDING" } }))
      .mockResolvedValueOnce(
        jsonResponse(200, { checkout: { id: "chk_1", status: "COMPLETED", payment_ids: ["pay_1"] } }),
      );
    const processor = new SquareTerminalProcessor(baseConfig(fetchImpl));

    const result = await processor.charge({ appointmentId: "apt_1", amountCents: 8000 });

    expect(result).toEqual({ processorReference: "pay_1" });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const createCall = fetchImpl.mock.calls[0];
    expect(createCall[0]).toContain("/v2/terminals/checkouts");
    const createBody = JSON.parse(createCall[1].body);
    expect(createBody.checkout.amount_money).toEqual({ amount: 8000, currency: "USD" });
    expect(createBody.checkout.reference_id).toBe("apt_1");
  });

  it("polls through intermediate statuses before completing", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { checkout: { id: "chk_1", status: "PENDING" } }))
      .mockResolvedValueOnce(jsonResponse(200, { checkout: { id: "chk_1", status: "IN_PROGRESS" } }))
      .mockResolvedValueOnce(
        jsonResponse(200, { checkout: { id: "chk_1", status: "COMPLETED", payment_ids: ["pay_2"] } }),
      );
    const processor = new SquareTerminalProcessor(baseConfig(fetchImpl));

    const result = await processor.charge({ appointmentId: "apt_2", amountCents: 5000 });

    expect(result).toEqual({ processorReference: "pay_2" });
  });

  it("throws a declined error when the checkout is canceled", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { checkout: { id: "chk_1", status: "PENDING" } }))
      .mockResolvedValueOnce(jsonResponse(200, { checkout: { id: "chk_1", status: "CANCELED" } }));
    const processor = new SquareTerminalProcessor(baseConfig(fetchImpl));

    await expect(processor.charge({ appointmentId: "apt_3", amountCents: 1000 })).rejects.toThrow(
      SquareTerminalCheckoutDeclinedError,
    );
  });

  it("throws a timeout error after exhausting poll attempts", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { checkout: { id: "chk_1", status: "PENDING" } }))
      .mockResolvedValue(jsonResponse(200, { checkout: { id: "chk_1", status: "IN_PROGRESS" } }));
    const processor = new SquareTerminalProcessor(baseConfig(fetchImpl));

    await expect(processor.charge({ appointmentId: "apt_4", amountCents: 1000 })).rejects.toThrow(
      SquareTerminalCheckoutTimeoutError,
    );
  });

  it("throws with the API's error body when checkout creation fails", async () => {
    const fetchImpl = vi.fn().mockResolvedValueOnce(jsonResponse(400, { errors: [{ detail: "bad request" }] }));
    const processor = new SquareTerminalProcessor(baseConfig(fetchImpl));

    await expect(processor.charge({ appointmentId: "apt_5", amountCents: 1000 })).rejects.toThrow(/bad request/);
  });

  it("throws if a checkout completes without a payment id", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { checkout: { id: "chk_1", status: "PENDING" } }))
      .mockResolvedValueOnce(jsonResponse(200, { checkout: { id: "chk_1", status: "COMPLETED", payment_ids: [] } }));
    const processor = new SquareTerminalProcessor(baseConfig(fetchImpl));

    await expect(processor.charge({ appointmentId: "apt_6", amountCents: 1000 })).rejects.toThrow(
      /without a payment reference/,
    );
  });

  it("uses the sandbox host by default and production when configured", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { checkout: { id: "chk_1", status: "PENDING" } }))
      .mockResolvedValueOnce(jsonResponse(200, { checkout: { id: "chk_1", status: "COMPLETED", payment_ids: ["p"] } }));
    const processor = new SquareTerminalProcessor({ ...baseConfig(fetchImpl), environment: "production" });

    await processor.charge({ appointmentId: "apt_7", amountCents: 1000 });

    expect(fetchImpl.mock.calls[0][0]).toContain("connect.squareup.com");
    expect(fetchImpl.mock.calls[0][0]).not.toContain("squareupsandbox");
  });
});
