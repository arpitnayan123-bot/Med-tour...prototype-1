import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function sha256Hex(input: string) {
  return createHash("sha256").update(input).digest("hex");
}

/** Constant-time string comparison for secrets (case refs, tokens, hashes). */
export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a || "");
  const y = Buffer.from(b || "");
  return x.length === y.length && timingSafeEqual(x, y);
}

const SESSION_COOKIE = "nexura_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12;

export function sessionSecret() {
  return process.env.SESSION_SECRET || "nexura-prototype-demo-secret-change-me-before-production-2026";
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string) {
  const [scheme, salt, digest] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !digest) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(digest, "hex");
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

export function newId(prefix = "") {
  return `${prefix}${randomBytes(12).toString("hex")}`;
}

export function newToken(bytes = 24) {
  return randomBytes(bytes).toString("hex");
}

export function signSession(sid: string, uid: string, expiresAt: number) {
  const payload = Buffer.from(JSON.stringify({ sid, uid, exp: expiresAt })).toString("base64url");
  const sig = createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionCookie(cookie: string | undefined): { sid: string; uid: string; exp: number } | null {
  if (!cookie) return null;
  const [payload, sig] = cookie.split(".");
  if (!payload || !sig) return null;
  const expected = createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof data.exp !== "number" || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

export function clientIp(req: Request) {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "127.0.0.1";
}

/**
 * CSRF origin check for state-changing requests.
 *  - If `Origin` is present it must match the Host.
 *  - Modern browsers also send `Sec-Fetch-Site`; a cross-site value is refused even without Origin.
 *  - Same-origin browser requests that omit Origin must carry a `Referer` on this host.
 *  - Non-browser clients (curl, tests) send neither header; they are allowed because the endpoints
 *    also require a JSON body and, for staff, an HMAC-signed httpOnly cookie.
 */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  const site = req.headers.get("sec-fetch-site");
  // Only genuine same-origin requests (or direct user-initiated navigations) are trusted;
  // "same-site" sibling subdomains are not allowed to drive state changes.
  if (site) return site === "same-origin" || site === "none";
  const referer = req.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host === host;
    } catch {
      return false;
    }
  }
  return true;
}

export const securityConstants = { SESSION_COOKIE, SESSION_TTL_MS };
