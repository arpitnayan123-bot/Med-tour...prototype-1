import { z } from "zod";
import { transitionRefund, getRefundOrg } from "@/lib/db";
import { requireStaff, ok, fail, readJson } from "@/lib/http";
import { clientIp } from "@/lib/security";

type Ctx = { params: Promise<{ id: string }> };

const TransitionSchema = z.object({
  outcome: z.enum(["settled", "failed"]).optional(),
  reason: z.string().trim().max(300).optional(),
});

export async function POST(req: Request, ctx: Ctx) {
  const auth = await requireStaff(req, "refund.transition", { limit: 40, windowMs: 60_000 });
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const refundId = Number(id);
  if (!Number.isInteger(refundId) || refundId <= 0) return fail("validation_error", "Invalid refund id", 422);

  const parsed = TransitionSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("validation_error", "Check the transition payload", 422);
  const opts = parsed.data;

  // Tenant isolation: other-org refunds are indistinguishable from missing ones.
  if (getRefundOrg(refundId) !== auth.user.org_id) return fail("not_found", "Refund not found", 404);

  const res = transitionRefund(
    refundId,
    auth.user.org_id,
    auth.user.name,
    { outcome: opts.outcome, reason: opts.reason },
    { actor: { id: auth.user.id, email: auth.user.email }, ip: clientIp(req) },
  );
  if ("rejected" in res) {
    if (res.rejected === "not_found") return fail("not_found", "Refund not found", 404);
    if (res.rejected === "too_early_to_fail") {
      return fail("too_early_to_fail", "A payout can only fail after it has been submitted to the payment partner.", 409);
    }
    return fail("invalid_transition", "Refund is not in a state that can move forward", 409);
  }
  return ok(res);
}
