import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";

// Simulates the production runtime BEFORE importing the app modules:
// a fresh database, NODE_ENV=production, demo mode off and an explicit signing secret.
const dbPath = path.join(os.tmpdir(), `nexura-prod-test-${randomUUID()}.db`);
process.env.NEXURA_DB_PATH = dbPath;
const mutableEnv = process.env as Record<string, string | undefined>;
mutableEnv.NODE_ENV = "production";
process.env.NEXURA_DEMO_MODE = "false";
const PROD_SECRET = "prod-test-secret-0123456789abcdef0123456789abcdef";
process.env.SESSION_SECRET = PROD_SECRET;

const security = await import("../lib/security.ts");
const db = await import("../lib/db.ts");
const { computeQuote } = await import("../lib/pricing.ts");

after(() => {
  try { db.getDb().close(); } catch { /* already closed */ }
  for (const suffix of ["", "-wal", "-shm"]) {
    try { fs.unlinkSync(dbPath + suffix); } catch { /* not created */ }
  }
});

const quoteInput = {
  corridorId: "east-africa",
  procedureId: "cabg",
  hospitalId: "vaidya-cardiac",
  travelTier: "essential" as const,
  companions: 1,
  departureCity: "Nairobi, Kenya",
};
const patient = { name: "Production Patient", email: "prod.patient@example.com", phone: "+254700123456", nationality: "Kenya" };

let bootstrapOrgId = "";

test("demo mode is off by default in production and can be overridden explicitly", () => {
  assert.equal(security.isDemoMode(), false);
  process.env.NEXURA_DEMO_MODE = "true";
  assert.equal(security.isDemoMode(), true);
  delete process.env.NEXURA_DEMO_MODE;
  assert.equal(security.isDemoMode(), false, "unset defaults to off in production");
});

test("production refuses missing, short or placeholder session secrets", () => {
  delete process.env.SESSION_SECRET;
  assert.throws(() => security.sessionSecret(), /SESSION_SECRET/);
  process.env.SESSION_SECRET = "too-short";
  assert.throws(() => security.sessionSecret(), /SESSION_SECRET/);
  process.env.SESSION_SECRET = "replace-with-a-long-random-secret";
  assert.throws(() => security.sessionSecret(), /SESSION_SECRET/);
  process.env.SESSION_SECRET = "nexura-prototype-demo-secret-change-me-before-production-2026";
  assert.throws(() => security.sessionSecret(), /SESSION_SECRET/);
  process.env.SESSION_SECRET = PROD_SECRET;
  assert.equal(security.sessionSecret(), PROD_SECRET);

  // Outside production the local fallback still works for developer ergonomics.
  const prevNodeEnv = process.env.NODE_ENV;
  mutableEnv.NODE_ENV = "development";
  delete process.env.SESSION_SECRET;
  assert.ok(security.sessionSecret().length >= 32);
  mutableEnv.NODE_ENV = prevNodeEnv;
  process.env.SESSION_SECRET = PROD_SECRET;
});

test("production session cookies use the __Host- prefix with Hardened attributes", () => {
  assert.equal(security.sessionCookieName(), "__Host-nexura_session");
  assert.deepEqual(security.sessionCookieOptions(3600), {
    httpOnly: true,
    sameSite: "strict",
    secure: true,
    path: "/",
    maxAge: 3600,
  });
  const signed = security.signSession("ses_prod", "usr_prod", Date.now() + 60_000);
  assert.deepEqual(security.verifySessionCookie(signed), { sid: "ses_prod", uid: "usr_prod", exp: JSON.parse(Buffer.from(signed.split(".")[0], "base64url").toString()).exp });
});

test("fresh production database seeds no demo data and reports healthy", () => {
  const raw = db.getDb();
  const count = (table: string) => Number((raw.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n);
  assert.equal(count("orgs"), 0);
  assert.equal(count("users"), 0);
  assert.equal(count("cases"), 0);
  assert.equal(count("audit_log"), 0);
  assert.equal(db.getStaffByEmail("admin@nexura.health"), undefined, "demo accounts do not exist");
  const health = db.healthSnapshot();
  assert.equal(health.status, "ok");
  assert.equal(health.schemaVersion, 3);
  assert.equal(health.counts.cases, 0);
  assert.equal(db.bookingOrgId(), null);
});

test("bookings are refused until an organisation is bootstrapped", () => {
  assert.throws(
    () => db.createBookingIdempotent({ patient, quoteInput, quote: computeQuote(quoteInput) }),
    /No organisation is configured/,
  );
});

test("createAdmin bootstraps the primary organisation, hashed admin and audit row", () => {
  assert.throws(() => db.createAdmin({ email: "not-an-email", name: "A", password: "a".repeat(12) }), /valid email/);
  assert.throws(() => db.createAdmin({ email: "admin@clinic.example", name: "A", password: "short" }), /at least 12/);
  assert.throws(() => db.createAdmin({ email: "admin@clinic.example", name: " ", password: "a".repeat(12) }), /name/);

  const res = db.createAdmin({ orgName: "Test Clinic", email: "Admin@Clinic.Example", name: "Dr Admin", password: "Very-Strong-Pass#2026" });
  bootstrapOrgId = res.orgId;
  assert.equal(res.email, "admin@clinic.example");
  const user = db.getStaffByEmail("admin@clinic.example");
  assert.ok(user);
  assert.equal(user.role, "admin");
  assert.equal(user.org_id, bootstrapOrgId);
  assert.equal(user.org_name, "Test Clinic");
  assert.match(user.password_hash, /^scrypt\$/);
  assert.equal(security.verifyPassword("Very-Strong-Pass#2026", user.password_hash), true);
  assert.equal(security.verifyPassword("wrong-password", user.password_hash), false);
  assert.throws(() => db.createAdmin({ email: "admin@clinic.example", name: "Dup", password: "Very-Strong-Pass#2026" }), /already exists/);

  const chain = db.auditChainStatus(bootstrapOrgId);
  assert.equal(chain.ok, true);
  assert.equal(chain.checked, 1);
  assert.equal(db.bookingOrgId(), bootstrapOrgId, "the bootstrapped organisation owns public bookings");
  const raw = db.getDb();
  assert.equal(Number((raw.prepare("SELECT COUNT(*) AS n FROM orgs").get() as { n: number }).n), 1, "second admin joins the existing org");
});

test("bootstrapped organisation receives public bookings and passes health checks", () => {
  const q = computeQuote(quoteInput);
  const booking = db.createBookingIdempotent({ patient, quoteInput, quote: q, ip: "203.0.113.5" });
  assert.equal(booking.status, 201);
  const row = db.getCaseByRef(booking.body.ref);
  assert.ok(row);
  assert.equal(row.org_id, bootstrapOrgId);
  assert.equal(Number(row.total_usd), q.totalUsd);
  const health = db.healthSnapshot();
  assert.equal(health.status, "ok");
  assert.equal(health.ledger.balanced, true);
  assert.equal(health.counts.cases, 1);
  assert.ok(health.auditChain.events >= 2);
});
