import { z } from "zod";
import { getCaseByRef, caseBundle, addMessage } from "@/lib/db";
import { requireStaff, ok, fail, readJson } from "@/lib/http";
import { clientIp } from "@/lib/security";

type Ctx = { params: Promise<{ ref: string }> };

const MessageSchema = z.object({ body: z.string().trim().min(1, "Write a message first").max(2000) });

/** GET: thread for a case (same tenant only). */
export async function GET(req: Request, ctx: Ctx) {
  const auth = await requireStaff(req, "case.read");
  if (auth.error) return auth.error;
  const { ref } = await ctx.params;
  if (!/^NX-\d{4}-\d{3,6}$/.test(ref)) return fail("not_found", "Case not found", 404);
  const bundle = caseBundle(ref, auth.user.org_id);
  if (!bundle) return fail("not_found", "Case not found", 404);
  return ok({ messages: bundle.messages, viewer: { role: auth.user.role, name: auth.user.name } });
}

/** POST: the care team replies to the patient as the signed-in coordinator. */
export async function POST(req: Request, ctx: Ctx) {
  const auth = await requireStaff(req, "message.send", { limit: 40, windowMs: 60_000 });
  if (auth.error) return auth.error;
  const { ref } = await ctx.params;
  if (!/^NX-\d{4}-\d{3,6}$/.test(ref)) return fail("not_found", "Case not found", 404);
  const row = getCaseByRef(ref);
  if (!row || row.org_id !== auth.user.org_id) return fail("not_found", "Case not found", 404);

  const parsed = MessageSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("validation_error", parsed.error.issues[0]?.message ?? "Check the message", 422);

  const res = addMessage(row, "care_team", auth.user.name, parsed.data.body, {
    orgId: auth.user.org_id,
    actor: { id: auth.user.id, email: auth.user.email },
    ip: clientIp(req),
  });
  return ok({ id: res.id, createdAt: res.createdAt, sender_role: "care_team", sender_name: auth.user.name, body: parsed.data.body }, 201);
}
