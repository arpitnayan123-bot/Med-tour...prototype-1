import { cookies } from "next/headers";
import { verifySessionCookie, securityConstants } from "./security";
import { getSessionUser, type StaffUser } from "./db";

export type StaffRole = "admin" | "ops" | "finance";

export async function currentStaff(): Promise<(StaffUser & { id: string }) | null> {
  const jar = await cookies();
  const raw = jar.get(securityConstants.SESSION_COOKIE)?.value;
  const parsed = verifySessionCookie(raw);
  if (!parsed) return null;
  const user = getSessionUser(parsed.sid, parsed.uid);
  return (user as (StaffUser & { id: string }) | null) ?? null;
}

/** Role capability map — mirrored from the blueprint's four permission families. */
export const CAPABILITIES: Record<StaffRole, string[]> = {
  admin: ["case.read", "case.write", "case.advance", "doc.verify", "note.write", "message.send", "refund.request", "refund.transition", "audit.read", "finance.read", "admin.manage"],
  ops: ["case.read", "case.write", "case.advance", "doc.verify", "note.write", "message.send", "refund.request", "finance.read"],
  finance: ["case.read", "refund.request", "refund.transition", "audit.read", "finance.read"],
};

export function can(role: string, capability: string) {
  return (CAPABILITIES[role as StaffRole] ?? []).includes(capability);
}
