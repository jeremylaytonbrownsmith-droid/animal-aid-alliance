import { createHmac, timingSafeEqual } from "node:crypto";

/** Pure HMAC-signed session token logic, split out from session.ts so it
 * can be tested without mocking Next's cookies() or the database — the
 * sign-in path is exactly the kind of flow worth locking down with
 * tests, not just trusting by inspection. */
export function createSessionToken(userId: string, secret: string, now: number, durationMs: number): string {
  const expiresAt = now + durationMs;
  const payload = `${userId}.${expiresAt}`;
  return `${payload}.${sign(payload, secret)}`;
}

export function verifySessionToken(
  token: string,
  secret: string,
  now: number,
): { userId: string } | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, expiresAtStr, signature] = parts;
  const payload = `${userId}.${expiresAtStr}`;
  const expected = sign(payload, secret);

  const sigBuf = Buffer.from(signature, "hex");
  const expectedBuf = Buffer.from(expected, "hex");
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  const expiresAt = Number(expiresAtStr);
  if (!Number.isFinite(expiresAt) || expiresAt < now) return null;

  return { userId };
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}
