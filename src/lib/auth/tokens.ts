import { createHash, randomBytes } from "node:crypto";

/** 256-bit random session token, URL-safe. Only its SHA-256 hash is stored. */
export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export const SESSION_COOKIE = "kp_session";
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
/** Sliding expiry: extend the session once less than this remains. */
export const SESSION_REFRESH_THRESHOLD_MS = 1000 * 60 * 60 * 24 * 15;
