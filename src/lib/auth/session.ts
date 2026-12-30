import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { createSessionToken as createToken, verifySessionToken } from "./session-token";

export const SESSION_COOKIE = "aaa_session";
const SESSION_DURATION_MS = 12 * 60 * 60 * 1000; // 12 hours — a clinic day plus margin

function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (!value) throw new Error("SESSION_SECRET is not set");
  return value;
}

export function createSessionToken(userId: string): string {
  return createToken(userId, secret(), Date.now(), SESSION_DURATION_MS);
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const verified = verifySessionToken(token, secret(), Date.now());
  if (!verified) return null;

  const user = await prisma.appUser.findUnique({ where: { id: verified.userId } });
  if (!user || !user.active) return null;
  return user;
}

/** Throws rather than returning null — route handlers that need an
 * authenticated user call this and let the thrown error map to a 401,
 * same pattern as requireAdminRole in the auction app. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  return user;
}
