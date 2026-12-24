import { dashboard, caseSummary } from "@/lib/db";
import { requireStaff, ok } from "@/lib/http";

export async function GET(req: Request) {
  const auth = await requireStaff(req, "case.read");
  if (auth.error) return auth.error;
  const orgId = auth.user.org_id;
  const d = dashboard(orgId);
  const money = caseSummary(orgId);
  return ok({
    ...d,
    money: { totals: money.totals, revenue: money.revenue },
    user: { id: auth.user.id, name: auth.user.name, role: auth.user.role, orgName: auth.user.org_name },
  });
}
