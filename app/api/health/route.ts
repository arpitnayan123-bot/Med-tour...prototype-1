import { healthSnapshot } from "@/lib/db";
import { ok, fail } from "@/lib/http";

export const dynamic = "force-dynamic";

/**
 * Readiness / liveness probe. Public on purpose, but returns only aggregate counts:
 * no patient data, no secrets. 503 when the ledger is unbalanced or the audit chain is broken.
 */
export async function GET() {
  try {
    const snap = healthSnapshot();
    const res = ok(snap, snap.status === "ok" ? 200 : 503);
    res.headers.set("cache-control", "no-store");
    return res;
  } catch (e) {
    console.error("[health] snapshot failed", e);
    return fail("unhealthy", "Health check failed", 503);
  }
}
