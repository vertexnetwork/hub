import crypto from "node:crypto";
import { serverConfig } from "./server-config";
import type { Tier } from "./gumroad-license";

// Stateless HMAC unlock token. After a license verifies, mint `payload.sig`
// (both base64url) and set it as an httpOnly cookie. No DB. The buyer's tier is
// signed INSIDE the payload so it can't be forged client-side. Fails closed.
//
// Per spoke: rename COOKIE and serverConfig.* to your feature (e.g. kc_pass).

export const TOKEN_TTL_MS = 60 * 24 * 60 * 60 * 1000; // 60 days
export const COOKIE = "FEAT_unlock";

type TokenPayload = { v: 1; lk: string; tier: Tier; exp: number };
export type ReadTokenResult = { valid: false } | { valid: true; tier: Tier };

const b64url = (buf: Buffer) => buf.toString("base64url");
const licenseRef = (k: string) =>
  crypto.createHash("sha256").update(k).digest("base64url").slice(0, 16);
const sign = (payloadB64: string, secret: string) =>
  b64url(crypto.createHmac("sha256", secret).update(payloadB64).digest());

export function signToken(
  licenseKey: string,
  tier: Tier,
  now: number = Date.now(),
  secret: string = serverConfig.tokenSecret,
): string {
  const payload: TokenPayload = { v: 1, lk: licenseRef(licenseKey), tier, exp: now + TOKEN_TTL_MS };
  const payloadB64 = b64url(Buffer.from(JSON.stringify(payload), "utf8"));
  return `${payloadB64}.${sign(payloadB64, secret)}`;
}

export function readToken(
  token: string | undefined | null,
  now: number = Date.now(),
  secret: string = serverConfig.tokenSecret,
): ReadTokenResult {
  if (!token || !secret) return { valid: false };
  const dot = token.indexOf(".");
  if (dot <= 0) return { valid: false };
  const payloadB64 = token.slice(0, dot);
  const sigBuf = Buffer.from(token.slice(dot + 1), "base64url");
  const expBuf = Buffer.from(sign(payloadB64, secret), "base64url");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }
  try {
    const p = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as TokenPayload;
    if (p.v !== 1 || typeof p.exp !== "number" || p.exp <= now) return { valid: false };
    return { valid: true, tier: p.tier === "studio" ? "studio" : "author" };
  } catch {
    return { valid: false };
  }
}

export function verifyToken(
  token: string | undefined | null,
  now: number = Date.now(),
  secret: string = serverConfig.tokenSecret,
): boolean {
  return readToken(token, now, secret).valid;
}
