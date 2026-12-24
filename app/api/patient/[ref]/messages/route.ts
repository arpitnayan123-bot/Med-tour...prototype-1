import { z } from "zod";
import { patientCase, getCaseByRef, addMessage, rateLimit } from "@/lib/db";
import { clientIp, sameOrigin } from "@/lib/security";
import { ok, fail, readJson, isJsonRequest, rateLimited } from "@/lib/http";

type Ctx = { params: Promise<{ ref: string }> };

const MessageSchema = z.object({
  token: z.string().min(16).max(128),
  body: z.string().trim().min(1, "Write a message first").max(2000),
});

/** Patient → care-team message. Authenticated by the private case token, never a cookie. */
export async function POST(req: Request, ctx: Ctx) {
  if (!sameOrigin(req)) return fail("csrf_origin", "Request origin is not allowed", 403);
  if (!isJsonRequest(req)) return fail("unsupported_media_type", "Expected application/json", 415);
  const { ref } = await ctx.params;
  const parsed = MessageSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("validation_error", parsed.error.issues[0]?.message ?? "Check the message", 422);

  const rl = rateLimit(`patient-message:${clientIp(req)}:${ref}`, 20, 10 * 60_000);
  if (!rl.ok) return rateLimited("Too many messages. Please wait a moment.", rl.retryAfter);

  const view = patientCase(ref, parsed.data.token);
  if (!view) return fail("not_found", "Care request not found", 404);
  const row = getCaseByRef(ref);
  if (!row) return fail("not_found", "Care request not found", 404);

  const res = addMessage(row, "patient", String(row.patient_name || "Patient"), parsed.data.body);
  return ok({ id: res.id, createdAt: res.createdAt, sender_role: "patient", sender_name: String(row.patient_name || "Patient"), body: parsed.data.body }, 201);
}
