import { NextResponse } from "next/server";
import { currentStaff, can, type StaffRole } from "./auth";
import { sameOrigin } from "./security";
import type { StaffUser } from "./db";

/** API responses carry PHI-adjacent data, so they are never cached by browsers or proxies. */
const NO_STORE = { "cache-control": "no-store" };

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status, headers: NO_STORE });
}

export function fail(code: string, message: string, status = 400, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ ok: false, error: { code, message, ...extra } }, { status, headers: NO_STORE });
}

/** 429 response that also carries the standard `Retry-After` header (seconds). */
export function rateLimited(message: string, retryAfter: number) {
  const seconds = Math.max(1, Math.ceil(Number(retryAfter) || 1));
  const res = fail("rate_limited", message, 429, { retryAfter: seconds });
  res.headers.set("retry-after", String(seconds));
  return res;
}

/** Mutating JSON endpoints reject form-encoded / text bodies (defence against simple-request CSRF). */
export function isJsonRequest(req: Request) {
  return (req.headers.get("content-type") || "").toLowerCase().includes("application/json");
}

/**
 * Defence in depth for mutation endpoints:
 *  - same-origin check (CSRF)
 *  - JSON content type
 *  - authenticated staff + capability
 *  - per-actor rate limit
 */
export async function requireStaff(req: Request, capability: string, rate?: { limit: number; windowMs: number }) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    if (!sameOrigin(req)) return { error: fail("csrf_origin", "Request origin is not allowed", 403) };
    const ct = req.headers.get("content-type") || "";
    if (!ct.toLowerCase().includes("application/json")) return { error: fail("unsupported_media_type", "Expected application/json", 415) };
  }
  const user = (await currentStaff()) as (StaffUser & { id: string }) | null;
  if (!user) return { error: fail("unauthenticated", "Sign in to continue", 401) };
  const role = user.role as StaffRole;
  if (!can(role, capability)) return { error: fail("forbidden", `Your role (${role}) cannot ${capability}`, 403) };
  if (rate) {
    const { rateLimit } = await import("./db");
    const rl = rateLimit(`staff:${user.id}:${capability}`, rate.limit, rate.windowMs);
    if (!rl.ok) return { error: rateLimited("Too many requests. Try again shortly.", rl.retryAfter) };
  }
  return { user };
}

/** Hard cap on request bodies so a hostile client cannot force unbounded JSON parsing. */
export const MAX_JSON_BYTES = 64 * 1024;

/**
 * Read and parse a JSON request body with a hard size limit.
 * Returns null for missing, malformed, oversized or non-JSON bodies so callers answer 4xx.
 */
export async function readJson(req: Request): Promise<unknown> {
  try {
    const declared = Number(req.headers.get("content-length") || "");
    if (Number.isFinite(declared) && declared > MAX_JSON_BYTES) return null;
    if (!req.body) return null;
    const reader = req.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > MAX_JSON_BYTES) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
    if (total === 0) return null;
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return null;
  }
}
