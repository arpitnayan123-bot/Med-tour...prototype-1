import { z } from "zod";
import { rejectDocument } from "@/lib/db";
import { requireStaff, ok, fail, readJson } from "@/lib/http";
import { clientIp } from "@/lib/security";

type Ctx = { params: Promise<{ id: string }> };

const RejectSchema = z.object({
  reason: z.string().trim().min(4, "Tell the patient what is wrong so they can fix it").max(300),
});

/** Reject an uploaded document with a patient-readable reason; the patient can re-upload. */
export async function POST(req: Request, ctx: Ctx) {
  const auth = await requireStaff(req, "doc.verify", { limit: 60, windowMs: 60_000 });
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const docId = Number(id);
  if (!Number.isInteger(docId) || docId <= 0) return fail("validation_error", "Invalid document id", 422);

  const parsed = RejectSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("validation_error", parsed.error.issues[0]?.message ?? "A rejection reason is required", 422);

  const res = rejectDocument(docId, auth.user.org_id, auth.user.name, parsed.data.reason, {
    actor: { id: auth.user.id, email: auth.user.email },
    ip: clientIp(req),
  });
  if (res.status === "not_found") return fail("not_found", "Document not found", 404);
  if (res.status === "not_uploaded") {
    return fail("document_not_uploaded", "Only an uploaded document can be rejected.", 409);
  }
  if (res.status === "already_verified") {
    return fail("document_already_verified", "A verified document cannot be rejected.", 409);
  }
  return ok({ rejected: true, ref: res.doc.ref, name: res.doc.name, reason: res.reason });
}
