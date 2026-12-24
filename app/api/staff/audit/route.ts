import { auditList, auditChainStatus } from "@/lib/db";
import { requireStaff, ok } from "@/lib/http";

export async function GET(req: Request) {
  const auth = await requireStaff(req, "audit.read");
  if (auth.error) return auth.error;
  const url = new URL(req.url);
  const raw = Number(url.searchParams.get("limit") || 60);
  const limit = Number.isFinite(raw) ? Math.max(1, Math.min(200, Math.floor(raw))) : 60;
  // Every audit row carries prev_hash + hash; recompute the chain so tampering is visible here.
  const chain = auditChainStatus(auth.user.org_id);
  return ok({ entries: auditList(auth.user.org_id, limit), chain: { ok: chain.ok, checked: chain.checked, brokenAt: chain.brokenAt, head: chain.head } });
}
