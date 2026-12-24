import { z } from "zod";
import { requestPrivacyAction, rateLimit } from "@/lib/db";
import { clientIp, sameOrigin } from "@/lib/security";
import { ok, fail, readJson, isJsonRequest, rateLimited } from "@/lib/http";

type Ctx = { params: Promise<{ ref: string }> };

const PrivacySchema = z.object({
  token: z.string().min(16).max(128),
  request: z.enum(["erasure", "consent_withdrawal"]),
});

/** Data-subject rights from the patient portal: erasure or consent withdrawal. */
export async function POST(req: Request, ctx: Ctx) {
  if (!sameOrigin(req)) return fail("csrf_origin", "Request origin is not allowed", 403);
  if (!isJsonRequest(req)) return fail("unsupported_media_type", "Expected application/json", 415);
  const { ref } = await ctx.params;
  const parsed = PrivacySchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("validation_error", "Choose erasure or consent withdrawal", 422);

  const rl = rateLimit(`patient-privacy:${clientIp(req)}:${ref}`, 5, 60 * 60_000);
  if (!rl.ok) return rateLimited("Too many requests. Please contact your coordinator.", rl.retryAfter);

  const res = requestPrivacyAction(ref, parsed.data.token, parsed.data.request, clientIp(req));
  if (!res.ok) return fail("not_found", "Care request not found", 404);
  return ok({ requested: res.request, status: "received", message: "Your coordinator and the privacy admin have been notified." }, 201);
}
