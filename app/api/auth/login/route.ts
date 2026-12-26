import { z } from "zod";
import { NextResponse } from "next/server";
import { getStaffByEmail, createSession, addAudit, rateLimit } from "@/lib/db";
import {
  verifyPassword,
  signSession,
  clientIp,
  sameOrigin,
  hashPassword,
  isDemoMode,
  sessionCookieName,
  sessionCookieOptions,
  securityConstants,
  DEMO_STAFF_EMAILS,
} from "@/lib/security";
import { fail, readJson, isJsonRequest, rateLimited } from "@/lib/http";

const LoginSchema = z.object({
  email: z.string().trim().email().max(180),
  password: z.string().min(8).max(200),
});

// A fixed hash computed once at module load so unknown emails cost the same time as known ones
// from the very first request (no cold-start timing gap that could enumerate accounts).
const DUMMY_HASH = hashPassword("nexura-timing-equaliser-not-a-real-password");

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("csrf_origin", "Request origin is not allowed", 403);
  if (!isJsonRequest(req)) return fail("unsupported_media_type", "Expected application/json", 415);
  const ip = clientIp(req);
  const body = await readJson(req);
  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) return fail("validation_error", "Enter a valid email and password", 422);
  const email = parsed.data.email.toLowerCase();

  const ipLimit = rateLimit(`login-ip:${ip}`, 12, 10 * 60_000);
  const acctLimit = rateLimit(`login-acct:${email}`, 6, 10 * 60_000);
  if (!ipLimit.ok || !acctLimit.ok) {
    return rateLimited("Too many sign-in attempts. Please wait a few minutes.", Math.max(ipLimit.retryAfter, acctLimit.retryAfter));
  }

  // Seeded demo accounts are never valid when demo mode is off, even if an old database still has them.
  const demoBlocked = !isDemoMode() && DEMO_STAFF_EMAILS.has(email);
  const user = demoBlocked ? undefined : getStaffByEmail(email);
  const valid = verifyPassword(parsed.data.password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !valid) {
    if (user) addAudit(user.org_id, { id: user.id, email: user.email }, "auth.login_failed", "user", user.id, { reason: "bad_credentials" }, ip);
    return fail("invalid_credentials", "Email or password is incorrect", 401);
  }

  const session = createSession(user.id);
  addAudit(user.org_id, { id: user.id, email: user.email }, "auth.login", "user", user.id, { role: user.role }, ip);
  const res = NextResponse.json(
    { ok: true, data: { id: user.id, name: user.name, email: user.email, role: user.role, orgName: user.org_name } },
    { headers: { "cache-control": "no-store" } },
  );
  res.cookies.set(
    sessionCookieName(),
    signSession(session.id, user.id, session.exp),
    sessionCookieOptions(Math.floor(securityConstants.SESSION_TTL_MS / 1000)),
  );
  return res;
}
