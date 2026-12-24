import { z } from "zod";
import { getCaseByRef, advanceStage, addNote, requestRefund, eraseCase } from "@/lib/db";
import { requireStaff, ok, fail, readJson } from "@/lib/http";
import { clientIp } from "@/lib/security";
import { can } from "@/lib/auth";

type Ctx = { params: Promise<{ ref: string }> };

const ActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("advance_stage") }),
  z.object({ action: z.literal("add_note"), body: z.string().trim().min(2).max(2000) }),
  z.object({ action: z.literal("request_refund"), amountUsd: z.number().min(1).max(100_000), reason: z.string().trim().min(3).max(300) }),
  z.object({ action: z.literal("erase_patient") }),
]);

export async function POST(req: Request, ctx: Ctx) {
  const auth = await requireStaff(req, "case.read", { limit: 60, windowMs: 60_000 });
  if (auth.error) return auth.error;
  const { ref } = await ctx.params;
  if (!/^NX-\d{4}-\d{3,6}$/.test(ref)) return fail("not_found", "Case not found", 404);
  const row = getCaseByRef(ref);
  if (!row || row.org_id !== auth.user.org_id) return fail("not_found", "Case not found", 404);

  const parsed = ActionSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("validation_error", "Check the action payload", 422);
  const input = parsed.data;
  const ip = clientIp(req);
  const actor = { id: auth.user.id, email: auth.user.email };
  const orgId = auth.user.org_id;

  if (input.action === "advance_stage") {
    if (!can(auth.user.role, "case.advance")) return fail("forbidden", "Your role cannot advance a case", 403);
    // The stage move, its timeline event and its audit row commit in one transaction.
    const res = advanceStage(row, auth.user.name, { orgId, actor, ip });
    if (!res.ok) {
      return res.reason === "final"
        ? fail("invalid_transition", "This case is already at its final stage", 409)
        : fail("stale_stage", "Another coordinator just moved this case. Reload and review before advancing.", 409);
    }
    return ok({ from: res.from, to: res.to, label: res.label });
  }

  if (input.action === "add_note") {
    if (!can(auth.user.role, "note.write")) return fail("forbidden", "Your role cannot add notes", 403);
    addNote(String(row.id), auth.user.name, input.body, undefined, { orgId, actor, ref, ip });
    return ok({ added: true });
  }

  if (input.action === "request_refund") {
    if (!can(auth.user.role, "refund.request")) return fail("forbidden", "Your role cannot request refunds", 403);
    // The balance check, refund row and ledger postings run atomically inside lib/db.
    const res = requestRefund(row, Math.round(input.amountUsd * 100) / 100, input.reason, auth.user.name, { orgId, actor, ip });
    if (!res.ok) {
      if (res.code === "exceeds") {
        return fail("refund_exceeds_available", `Refund exceeds the refundable balance of $${res.available.toFixed(2)}`, 409, { available: res.available });
      }
      return fail("not_found", "Case not found", 404);
    }
    return ok({ refundId: res.id, status: "requested", available: res.available });
  }

  if (input.action === "erase_patient") {
    if (auth.user.role !== "admin") return fail("forbidden", "Only an admin can process an erasure request", 403);
    const res = eraseCase(ref, orgId, actor, ip);
    if (!res) return fail("not_found", "Case not found", 404);
    return ok(res);
  }

  return fail("unknown_action", "Unsupported action", 400);
}
