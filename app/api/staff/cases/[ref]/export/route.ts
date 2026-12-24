import { caseBundle, addAudit } from "@/lib/db";
import { requireStaff, fail } from "@/lib/http";
import { clientIp } from "@/lib/security";

type Ctx = { params: Promise<{ ref: string }> };

/** Data-subject export: the complete record of a case as a downloadable JSON file. */
export async function GET(req: Request, ctx: Ctx) {
  const auth = await requireStaff(req, "case.read");
  if (auth.error) return auth.error;
  const { ref } = await ctx.params;
  if (!/^NX-\d{4}-\d{3,6}$/.test(ref)) return fail("not_found", "Case not found", 404);
  const bundle = caseBundle(ref, auth.user.org_id);
  if (!bundle) return fail("not_found", "Case not found", 404);
  addAudit(auth.user.org_id, { id: auth.user.id, email: auth.user.email }, "case.exported", "case", ref, { format: "json" }, clientIp(req));
  // A data-portability export must never carry the portal access token (a live credential).
  const { access_token: _portalToken, ...exportCase } = bundle.case as Record<string, unknown>;
  const payload = {
    exportedAt: new Date().toISOString(),
    standard: "Nexura pilot data-portability export (demo)",
    case: exportCase,
    documents: bundle.documents,
    consents: bundle.consents,
    payments: bundle.payments,
    refunds: bundle.refunds,
    ledger: bundle.ledger,
    notes: bundle.notes,
    timeline: bundle.events,
  };
  return new Response(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="nexura-${ref}-export.json"`,
      "cache-control": "no-store",
    },
  });
}
