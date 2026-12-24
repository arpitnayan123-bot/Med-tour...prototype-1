import { caseBundle, addAudit, refundableBalance } from "@/lib/db";
import { requireStaff, ok, fail } from "@/lib/http";
import { clientIp } from "@/lib/security";
import { CAPABILITIES, type StaffRole } from "@/lib/auth";

type Ctx = { params: Promise<{ ref: string }> };

export async function GET(req: Request, ctx: Ctx) {
  const auth = await requireStaff(req, "case.read");
  if (auth.error) return auth.error;
  const { ref } = await ctx.params;
  if (!/^NX-\d{4}-\d{3,6}$/.test(ref)) return fail("not_found", "Case not found", 404);
  const bundle = caseBundle(ref, auth.user.org_id);
  if (!bundle) return fail("not_found", "Case not found", 404); // tenant isolation: other-org cases are indistinguishable from missing
  addAudit(auth.user.org_id, { id: auth.user.id, email: auth.user.email }, "case.viewed", "case", ref, {}, clientIp(req));
  const capabilities = CAPABILITIES[auth.user.role as StaffRole] ?? [];
  // The patient's private-link token is a credential, not case data. Only roles that can act on
  // the case receive it (to open the patient-facing preview); read-only roles get a redacted case.
  const safeCase = { ...bundle.case };
  if (!capabilities.includes("case.write")) delete safeCase.access_token;
  return ok({
    ...bundle,
    case: safeCase,
    viewer: { role: auth.user.role, name: auth.user.name },
    capabilities,
    refundable: refundableBalance(bundle.case),
  });
}
