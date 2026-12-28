import { z } from "zod";
import { patientCase, patientView, uploadDocument, rateLimit, getCaseByRef } from "@/lib/db";
import { DEFAULT_DOCUMENTS } from "@/lib/catalog";
import { publicPatientView } from "@/lib/patient-portal";
import { clientIp, sameOrigin } from "@/lib/security";
import { ok, fail, readJson, isJsonRequest, rateLimited } from "@/lib/http";

type Ctx = { params: Promise<{ ref: string }> };

export async function GET(req: Request, ctx: Ctx) {
  const { ref } = await ctx.params;
  const url = new URL(req.url);
  const token = url.searchParams.get("token") || "";
  // Throttle token guessing per IP + reference.
  const rl = rateLimit(`patient:${clientIp(req)}:${ref}`, 40, 60_000);
  if (!rl.ok) return rateLimited("Too many requests", rl.retryAfter);
  if (!/^NX-\d{4}-\d{3,6}$/.test(ref) || token.length < 16) return fail("not_found", "Care request not found", 404);
  const view = patientCase(ref, token);
  if (!view) return fail("not_found", "Care request not found", 404);
  return ok(publicPatientView(view));
}

const UploadSchema = z.object({
  token: z.string().min(16).max(128),
  documentName: z.string().min(1).max(120),
});

export async function POST(req: Request, ctx: Ctx) {
  if (!sameOrigin(req)) return fail("csrf_origin", "Request origin is not allowed", 403);
  if (!isJsonRequest(req)) return fail("unsupported_media_type", "Expected application/json", 415);
  const { ref } = await ctx.params;
  const body = await readJson(req);
  const parsed = UploadSchema.safeParse(body);
  if (!parsed.success) return fail("validation_error", "Invalid upload request", 422);

  const rl = rateLimit(`patient-upload:${clientIp(req)}`, 20, 10 * 60_000);
  if (!rl.ok) return rateLimited("Too many requests", rl.retryAfter);

  const c = getCaseByRef(ref);
  if (!c || !patientCase(ref, parsed.data.token)) return fail("not_found", "Care request not found", 404);
  const allowed = DEFAULT_DOCUMENTS.some((d) => d.name === parsed.data.documentName);
  if (!allowed) return fail("validation_error", "Unknown document type", 422);
  uploadDocument(String(c.id), parsed.data.documentName, DEFAULT_DOCUMENTS.find((d) => d.name === parsed.data.documentName)!.category);
  const view = patientView(ref);
  return ok(view ? publicPatientView(view) : null);
}
