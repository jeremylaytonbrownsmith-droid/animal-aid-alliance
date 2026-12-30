import { describe, expect, it } from "vitest";
import { createSessionToken, verifySessionToken } from "./session-token";

const SECRET = "test-secret";
const NOW = 1_000_000;
const HOUR = 60 * 60 * 1000;

describe("createSessionToken/verifySessionToken", () => {
  it("verifies a freshly created token", () => {
    const token = createSessionToken("user-1", SECRET, NOW, HOUR);
    expect(verifySessionToken(token, SECRET, NOW)).toEqual({ userId: "user-1" });
  });

  it("accepts the token right up until expiry", () => {
    const token = createSessionToken("user-1", SECRET, NOW, HOUR);
    expect(verifySessionToken(token, SECRET, NOW + HOUR)).toEqual({ userId: "user-1" });
  });

  it("rejects an expired token", () => {
    const token = createSessionToken("user-1", SECRET, NOW, HOUR);
    expect(verifySessionToken(token, SECRET, NOW + HOUR + 1)).toBeNull();
  });

  it("rejects a token signed with a different secret", () => {
    const token = createSessionToken("user-1", SECRET, NOW, HOUR);
    expect(verifySessionToken(token, "wrong-secret", NOW)).toBeNull();
  });

  it("rejects a tampered userId even with a valid-looking signature", () => {
    const token = createSessionToken("user-1", SECRET, NOW, HOUR);
    const [, expiresAt, signature] = token.split(".");
    const tampered = `user-2.${expiresAt}.${signature}`;
    expect(verifySessionToken(tampered, SECRET, NOW)).toBeNull();
  });

  it("rejects a malformed token", () => {
    expect(verifySessionToken("not-a-real-token", SECRET, NOW)).toBeNull();
  });
});
