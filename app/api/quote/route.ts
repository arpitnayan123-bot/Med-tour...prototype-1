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
    // Public quote: patient-facing amounts only. Internal cost and margin data stay server-side for staff reporting.
    const publicQuote = {
      corridorName: quote.corridorName,
      procedureName: quote.procedureName,
      procedureShort: quote.procedureShort,
      hospitalCity: quote.hospitalCity,
      hospitalStay: quote.hospitalStay,
      recovery: quote.recovery,
      tariffUsd: quote.tariffUsd,
      platformFeeUsd: quote.platformFeeUsd,
      travelTotalUsd: quote.travelTotalUsd,
      visaUsd: quote.visaUsd,
      totalUsd: quote.totalUsd,
      inclusions: quote.inclusions,
      visa: quote.visa,
      lines: [
        { key: "hospital", label: `${quote.procedureShort} hospital charges`, detail: "Hospital package as scoped; inclusions, exclusions and taxes confirmed in the final quote", amountUsd: quote.tariffUsd, kind: "charge" },
        { key: "platform", label: "Nexura care coordination", detail: "Itemised quote, document checks, visa file and your named coordinator", amountUsd: quote.platformFeeUsd, kind: "charge" },
        { key: "travel", label: "Travel & stay", detail: "Flights, airport transfers, stay near the hospital and local SIM", amountUsd: quote.travelTotalUsd, kind: "pass_through" },
        { key: "visa", label: quote.visa.required ? "Visa & document filing" : "Identity & document verification", detail: quote.visa.required ? `${quote.visa.type} · ${quote.visa.validity}` : "Domestic / NRI document check", amountUsd: quote.visaUsd, kind: "pass_through" },
      ],
    };
    return ok(publicQuote);
  } catch (e) {
    // computeQuote throws only for unknown/invalid combinations; messages are safe to show.
    return fail("quote_unavailable", e instanceof Error ? e.message : "Unable to price this combination", 400);
  }
}
