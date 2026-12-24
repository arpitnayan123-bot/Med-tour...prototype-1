import { caseSummary } from "@/lib/db";
import { requireStaff, ok } from "@/lib/http";

export async function GET(req: Request) {
  const auth = await requireStaff(req, "finance.read");
  if (auth.error) return auth.error;
  return ok({ ...caseSummary(auth.user.org_id), viewer: { role: auth.user.role, name: auth.user.name } });
}
