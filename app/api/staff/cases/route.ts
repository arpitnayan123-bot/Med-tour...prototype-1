import { listCases } from "@/lib/db";
import { requireStaff, ok } from "@/lib/http";

export async function GET(req: Request) {
  const auth = await requireStaff(req, "case.read");
  if (auth.error) return auth.error;
  const url = new URL(req.url);
  const stage = url.searchParams.get("stage") || "all";
  const q = (url.searchParams.get("q") || "").slice(0, 80);
  const rows = listCases(auth.user.org_id, { stage, q });
  return ok({ cases: rows });
}
