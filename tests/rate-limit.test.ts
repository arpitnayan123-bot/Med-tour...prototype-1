import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";

const dbPath = path.join(os.tmpdir(), `nexura-rate-test-${randomUUID()}.db`);
process.env.NEXURA_DB_PATH = dbPath;

const db = await import("../lib/db.ts");

after(() => {
  try { db.getDb().close(); } catch { /* already closed */ }
  for (const suffix of ["", "-wal", "-shm"]) {
    try { fs.unlinkSync(dbPath + suffix); } catch { /* not created */ }
  }
});

test("rateLimit counts within a window, refuses past the limit and isolates buckets", () => {
  const bucket = `unit:${randomUUID()}`;
  assert.deepEqual(db.rateLimit(bucket, 2, 60_000), { ok: true, retryAfter: 0 });
  assert.deepEqual(db.rateLimit(bucket, 2, 60_000), { ok: true, retryAfter: 0 });
  const third = db.rateLimit(bucket, 2, 60_000);
  assert.equal(third.ok, false);
  assert.ok(third.retryAfter >= 1 && third.retryAfter <= 60, `retryAfter ${third.retryAfter}`);
  // A different bucket is unaffected.
  assert.equal(db.rateLimit(`${bucket}:other`, 1, 60_000).ok, true);
});

test("rateLimit resets after the window elapses", async () => {
  const bucket = `unit:${randomUUID()}`;
  assert.equal(db.rateLimit(bucket, 1, 40).ok, true);
  assert.equal(db.rateLimit(bucket, 1, 40).ok, false);
  await new Promise((r) => setTimeout(r, 70));
  assert.equal(db.rateLimit(bucket, 1, 40).ok, true, "expired bucket starts a fresh window");
});

test("hot-path indexes exist for bundles, queues, sessions and sweeps", () => {
  const names = (db.getDb().prepare("SELECT name FROM sqlite_master WHERE type = 'index'").all() as { name: string }[]).map((r) => r.name);
  for (const idx of [
    "idx_documents_case",
    "idx_refunds_case",
    "idx_notes_case",
    "idx_payments_case",
    "idx_consents_case",
    "idx_sessions_user",
    "idx_sessions_expires",
    "idx_rate_limits_reset",
    "idx_audit_org_action",
  ]) {
    assert.ok(names.includes(idx), `missing index ${idx}`);
  }
});
