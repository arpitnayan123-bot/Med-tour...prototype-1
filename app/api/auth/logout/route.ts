import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySessionCookie, securityConstants, sameOrigin, clientIp } from "@/lib/security";
import { deleteSession, addAudit, getStaffById } from "@/lib/db";
import { fail } from "@/lib/http";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("csrf_origin", "Request origin is not allowed", 403);
  const jar = await cookies();
  const parsed = verifySessionCookie(jar.get(securityConstants.SESSION_COOKIE)?.value);
  if (parsed) {
    const user = getStaffById(parsed.uid);
    deleteSession(parsed.sid);
    if (user) addAudit(user.org_id, { id: user.id, email: user.email }, "auth.logout", "user", user.id, {}, clientIp(req));
  }
  const res = NextResponse.json({ ok: true, data: { signedOut: true } }, { headers: { "cache-control": "no-store" } });
  res.cookies.set(securityConstants.SESSION_COOKIE, "", { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
  return res;
}
