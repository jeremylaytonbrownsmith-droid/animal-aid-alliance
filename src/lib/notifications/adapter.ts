// No email/SMS vendor is chosen yet (CLAUDE.md Stage 5, spec section
// 24). This interface is the seam a real one (e.g. Zoho ZeptoMail for
// email, Twilio for SMS) implements later — same adapter-behind-an-
// interface pattern as src/lib/payments/adapter.ts and both Second
// Chance apps' eTapestry adapter. Everything else in the app calls
// this interface, never a vendor SDK directly.

export interface NotificationRequest {
  to: { email?: string | null; phone?: string | null };
  subject: string;
  body: string;
}

export interface NotificationResult {
  id: string;
}

export interface NotificationSender {
  send(request: NotificationRequest): Promise<NotificationResult>;
}

/** Used until a real vendor is wired in, and in tests. Logs to the
 * server console instead of sending anything real — never use this in
 * a code path that could reach a real owner's inbox or phone. */
export class ConsoleNotificationSender implements NotificationSender {
  async send(request: NotificationRequest): Promise<NotificationResult> {
    const destination = request.to.email ?? request.to.phone ?? "(no contact info)";
    console.log(`[notification] to=${destination} subject="${request.subject}"\n${request.body}`);
    return { id: `console-${Date.now()}` };
  }
}
