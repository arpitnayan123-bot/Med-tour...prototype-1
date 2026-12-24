import { verifyDocument } from "@/lib/db";
import { requireStaff, ok, fail } from "@/lib/http";
import { clientIp } from "@/lib/security";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const auth = await requireStaff(req, "doc.verify", { limit: 60, windowMs: 60_000 });
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const docId = Number(id);
  if (!Number.isInteger(docId) || docId <= 0) return fail("validation_error", "Invalid document id", 422);
  const res = verifyDocument(docId, auth.user.org_id, auth.user.name, {
    actor: { id: auth.user.id, email: auth.user.email },
    ip: clientIp(req),
  });
  if (res.status === "not_found") return fail("not_found", "Document not found", 404);
  if (res.status === "not_uploaded") {
    return fail("document_not_uploaded", "The patient has not uploaded this document yet, so there is nothing to verify.", 409);
  }
  if (res.status === "already_verified") return ok({ verified: true, already: true });
  return ok({ verified: true, ref: res.doc.ref, name: res.doc.name });
}
