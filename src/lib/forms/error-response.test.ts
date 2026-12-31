import { describe, expect, it } from "vitest";
import { errorResponse } from "./error-response";

const post = (headers: Record<string, string>) =>
  new Request("https://clinic.test/api/appointments/1/exam", { method: "POST", headers });
const HTML = "text/html,application/xhtml+xml";

describe("errorResponse", () => {
  it("sends a browser form back to its page with the message", () => {
    const res = errorResponse(post({ accept: HTML, referer: "https://clinic.test/clinical/1/exam?error=old" }), "Not allowed", 403);
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("https://clinic.test/clinical/1/exam?error=Not+allowed");
  });

  it("sends an ended session to sign-in", () => {
    const res = errorResponse(post({ accept: HTML, referer: "https://clinic.test/board" }), "Sign in required", 401);
    expect(new URL(res.headers.get("location")!).pathname).toBe("/login");
  });

  it("never leaves this site", () => {
    for (const referer of ["https://evil.test/board", "https://evil.test//evil.test/x", "nonsense"]) {
      const res = errorResponse(post({ accept: HTML, referer }), "No", 403);
      expect(new URL(res.headers.get("location")!).origin).toBe("https://clinic.test");
    }
  });

  it("answers scripts with JSON and the original status", async () => {
    const res = errorResponse(post({ accept: "*/*" }), "Not allowed", 403);
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "Not allowed" });
  });
});
