import { z } from "zod";
import { computeQuote } from "@/lib/pricing";
import { createBookingIdempotent, rateLimit, bookingOrgId } from "@/lib/db";
import { clientIp, sha256Hex } from "@/lib/security";
import { ok, fail, readJson, rateLimited } from "@/lib/http";

const BookingSchema = z.object({
  patient: z.object({
    name: z.string().trim().min(2, "Please enter your full name").max(120),
    email: z.string().trim().email("Enter a valid email").max(180),
    phone: z.string().trim().min(6, "Enter a reachable phone number").max(40),
    nationality: z.string().trim().min(2, "Enter your country").max(80),
    consent: z.literal(true, { message: "Consent is required to create a care request" }),
  }),
  quoteInput: z.object({
    corridorId: z.string().min(1).max(40),
    procedureId: z.string().min(1).max(40),
    hospitalId: z.string().min(1).max(60),
    travelTier: z.enum(["essential", "comfort"]),
    companions: z.number().int().min(0).max(2),
    departureCity: z.string().max(80).optional(),
  }),
});

const IDEMPOTENCY_RE = /^[A-Za-z0-9_-]{8,100}$/;

export async function POST(req: Request) {
  const ip = clientIp(req);
  const rl = rateLimit(`booking:${ip}`, 8, 10 * 60_000);
  if (!rl.ok) return rateLimited("Too many requests from this network. Try again in a few minutes.", rl.retryAfter);
  if (!bookingOrgId()) return fail("not_configured", "Online booking is not open yet. Please contact the care team.", 503);

  const body = await readJson(req);
  const parsed = BookingSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return fail("validation_error", first?.message ?? "Check the form", 422, { issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) });
  }

  // Optional Idempotency-Key: makes retries of the same submission safe (no duplicate case).
  const rawKey = req.headers.get("idempotency-key");
  let idem: { key: string; scope: string; requestHash: string } | undefined;
  if (rawKey) {
    if (!IDEMPOTENCY_RE.test(rawKey)) return fail("validation_error", "Idempotency-Key must be 8–100 characters of [A-Za-z0-9_-]", 422);
    const requestHash = sha256Hex(JSON.stringify({ patient: parsed.data.patient, quoteInput: parsed.data.quoteInput }));
    idem = { key: rawKey, scope: "POST /api/bookings", requestHash };
  }

  try {
    // Price is always recomputed on the server — the client's total is never trusted.
    const quote = computeQuote(parsed.data.quoteInput);
    const result = createBookingIdempotent(
      {
        patient: {
          name: parsed.data.patient.name,
          email: parsed.data.patient.email,
          phone: parsed.data.patient.phone,
          nationality: parsed.data.patient.nationality,
        },
        quoteInput: parsed.data.quoteInput,
        quote,
        ip,
      },
      idem,
    );
    if ("__error" in result.body) {
      return fail("idempotency_conflict", "This Idempotency-Key was already used for a different booking request.", 409);
    }
    const res = ok(result.body, result.status);
    if (result.replayed) res.headers.set("Idempotent-Replayed", "true");
    return res;
  } catch (e) {
    console.error("[bookings] create failed", e);
    return fail("booking_failed", "Unable to create the care request. Please try again.", 500);
  }
}
