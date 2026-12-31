// No payment processor has been chosen yet (DECISIONS.md — spec
// section 24 recommends Square or Stripe, not confirmed). This
// interface exists so the rest of the app calls one thing regardless
// of which processor the client ends up on — same adapter-behind-an-
// interface pattern as the storage adapter (src/lib/storage/adapter.ts).
//
// It is deliberately narrow: a card charge goes through the
// processor's own hosted/tokenized flow, so this app never sees or
// stores a card number — only the reference the processor hands back
// after a successful charge.

export interface ChargeRequest {
  appointmentId: string;
  amountCents: number;
}

export interface ChargeResult {
  processorReference: string;
}

export interface PaymentProcessor {
  charge(request: ChargeRequest): Promise<ChargeResult>;
}

/** Used in tests and until a real processor is wired in. Never use in
 * a code path that could run against a real patient/payment. */
export class FakePaymentProcessor implements PaymentProcessor {
  async charge(request: ChargeRequest): Promise<ChargeResult> {
    return { processorReference: `FAKE-${request.appointmentId}-${Date.now()}` };
  }
}
