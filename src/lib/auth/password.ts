import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/** scrypt via Node's built-in crypto — same approach used for AdminUser
 * passwords in the photo-contest app, rather than pulling in bcrypt/
 * argon2 for one hashing call. */
const KEY_LENGTH = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, KEY_LENGTH).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidateBuf = scryptSync(password, salt, KEY_LENGTH);
  const storedBuf = Buffer.from(hash, "hex");
  if (candidateBuf.length !== storedBuf.length) return false;
  return timingSafeEqual(candidateBuf, storedBuf);
}
