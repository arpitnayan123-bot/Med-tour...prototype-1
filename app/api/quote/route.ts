import { z } from "zod";
import { computeQuote } from "@/lib/pricing";
import { rateLimit } from "@/lib/db";
import { clientIp } from "@/lib/security";
import { ok, fail, readJson, rateLimited } from "@/lib/http";

const QuoteSchema = z.object({
  corridorId: z.string().min(1).max(40),
  procedureId: z.string().min(1).max(40),
  hospitalId: z.string().min(1).max(60),
  travelTier: z.enum(["essential", "comfort"]),
  companions: z.number().int().min(0).max(2),
  departureCity: z.string().max(80).optional(),
});

export async function POST(req: Request) {
  const rl = rateLimit(`quote:${clientIp(req)}`, 60, 60_000);
  if (!rl.ok) return rateLimited("Too many quote requests. Try again shortly.", rl.retryAfter);
  const body = await readJson(req);
  const parsed = QuoteSchema.safeParse(body);
  if (!parsed.success) return fail("validation_error", "Check the quote inputs", 422, { issues: parsed.error.issues.map((i) => i.path.join(".")) });
  try {
    const quote = computeQuote(parsed.data);
    return ok(quote);
  } catch (e) {
    // computeQuote throws only for unknown/invalid combinations; messages are safe to show.
    return fail("quote_unavailable", e instanceof Error ? e.message : "Unable to price this combination", 400);
  }
}
