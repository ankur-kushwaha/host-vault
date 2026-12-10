import { createHmac, timingSafeEqual } from "node:crypto";

export const AUTH_COOKIE = "hostvault_session";
export const AUTH_MAX_AGE = 60 * 60 * 24 * 7;

export function passwordLoginEnabled() {
  return Boolean(process.env.APP_PASSWORD);
}

export function getSessionToken() {
  const password = process.env.APP_PASSWORD;
  if (!password) return null;
  const secret = process.env.APP_AUTH_SECRET || password;
  return createHmac("sha256", secret).update(`hostvault-session:${password}`).digest("hex");
}

export function isValidPassword(candidate: string) {
  const expected = process.env.APP_PASSWORD;
  if (!expected) return true;
  const actualBuffer = Buffer.from(candidate);
  const expectedBuffer = Buffer.from(expected);
  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}
