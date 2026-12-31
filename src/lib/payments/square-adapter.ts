import type { ChargeRequest, ChargeResult, PaymentProcessor } from "./adapter";

/** Real Square Terminal implementation of PaymentProcessor — see
 * DECISIONS.md "Payment processor" for why Square over Stripe. Plain
 * `fetch` against Square's REST API rather than pulling in their Node
 * SDK: the Terminal API is a handful of simple JSON calls, not worth a
 * new dependency for (same reasoning as this app's hand-rolled icon
 * set over an icon library).
 *
 * [UNVERIFIED — pending a real Square account] This is written and
 * tested against Square's publicly documented Terminal API shape, but
 * has never run against a real (even sandbox) Square account, since
 * none exists yet. Needs a smoke test against a real sandbox account
 * before this ever replaces FakePaymentProcessor at a call site.
 *
 * Square's Terminal checkout flow is inherently asynchronous — a
 * physical reader has to prompt the customer and wait for a tap/chip
 * read, which can take anywhere from a couple of seconds to however
 * long the customer takes. This polls for completion rather than
 * requiring a webhook endpoint (not practical to stand up for a
 * single-location clinic before it's even deployed), which keeps the
 * existing synchronous `charge()` call shape from the payment-
 * recording route intact. If multi-location or truly fire-and-forget
 * checkout becomes necessary, that's a real use case for Square's
 * webhook instead — don't add that complexity before it's asked for.
 */

export interface SquareTerminalConfig {
  accessToken: string;
  locationId: string;
  deviceId: string;
  environment?: "sandbox" | "production";
  pollIntervalMs?: number;
  maxPollAttempts?: number;
  fetchImpl?: typeof fetch;
}

interface SquareCheckout {
  id: string;
  status: string;
  payment_ids?: string[];
}

export class SquareTerminalCheckoutDeclinedError extends Error {}
export class SquareTerminalCheckoutTimeoutError extends Error {}

export class SquareTerminalProcessor implements PaymentProcessor {
  private readonly baseUrl: string;
  private readonly pollIntervalMs: number;
  private readonly maxPollAttempts: number;
  private readonly fetchImpl: typeof fetch;

  constructor(private readonly config: SquareTerminalConfig) {
    this.baseUrl =
      config.environment === "production"
        ? "https://connect.squareup.com"
        : "https://connect.squareupsandbox.com";
    this.pollIntervalMs = config.pollIntervalMs ?? 2000;
    this.maxPollAttempts = config.maxPollAttempts ?? 45; // ~90s at the default interval
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  async charge(request: ChargeRequest): Promise<ChargeResult> {
    const checkout = await this.createCheckout(request);
    const completed = await this.pollUntilSettled(checkout.id);
    const paymentId = completed.payment_ids?.[0];
    if (!paymentId) {
      throw new Error("Square Terminal checkout completed without a payment reference");
    }
    return { processorReference: paymentId };
  }

  private async createCheckout(request: ChargeRequest): Promise<SquareCheckout> {
    const response = await this.fetchImpl(`${this.baseUrl}/v2/terminals/checkouts`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.config.accessToken}`,
        "Content-Type": "application/json",
        "Square-Version": "2024-01-18",
      },
      body: JSON.stringify({
        idempotency_key: crypto.randomUUID(),
        checkout: {
          amount_money: { amount: request.amountCents, currency: "USD" },
          device_options: { device_id: this.config.deviceId },
          reference_id: request.appointmentId,
        },
      }),
    });
    const body = await response.json();
    if (!response.ok) {
      throw new Error(`Square Terminal checkout creation failed: ${JSON.stringify(body.errors ?? body)}`);
    }
    return body.checkout as SquareCheckout;
  }

  private async pollUntilSettled(checkoutId: string): Promise<SquareCheckout> {
    for (let attempt = 0; attempt < this.maxPollAttempts; attempt++) {
      const response = await this.fetchImpl(`${this.baseUrl}/v2/terminals/checkouts/${checkoutId}`, {
        headers: { Authorization: `Bearer ${this.config.accessToken}`, "Square-Version": "2024-01-18" },
      });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(`Square Terminal checkout lookup failed: ${JSON.stringify(body.errors ?? body)}`);
      }
      const checkout = body.checkout as SquareCheckout;
      if (checkout.status === "COMPLETED") return checkout;
      if (checkout.status === "CANCELED" || checkout.status === "CANCEL_REQUESTED") {
        throw new SquareTerminalCheckoutDeclinedError(`Square Terminal checkout ${checkout.status.toLowerCase()}`);
      }
      await this.sleep(this.pollIntervalMs);
    }
    throw new SquareTerminalCheckoutTimeoutError(
      `Square Terminal checkout ${checkoutId} did not complete within the poll window`,
    );
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
