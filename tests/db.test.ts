import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

// Point the DB layer at a throwaway file BEFORE importing it (the singleton opens on first call).
const dbPath = path.join(os.tmpdir(), `nexura-test-${randomUUID()}.db`);
process.env.NEXURA_DB_PATH = dbPath;

const db = await import("../lib/db.ts");
const { computeQuote } = await import("../lib/pricing.ts");

const ctx = {
  corridorId: "east-africa",
  procedureId: "cabg",
  hospitalId: "vaidya-cardiac",
  travelTier: "essential" as const,
  companions: 1,
  departureCity: "Nairobi, Kenya",
};
const patient = { name: "Test Patient", email: "test.patient@example.com", phone: "+254700123456", nationality: "Kenya" };

function ledgerTotals() {
  const row = db.getDb()
    .prepare("SELECT COALESCE(SUM(CASE WHEN direction='debit' THEN amount_usd ELSE 0 END),0) AS d, COALESCE(SUM(CASE WHEN direction='credit' THEN amount_usd ELSE 0 END),0) AS c FROM ledger_entries")
    .get() as { d: number; c: number };
  return { debits: Number(row.d), credits: Number(row.c) };
}

/** Every row of every table serialised as text — used to prove erasure leaves no identifiers behind. */
function allRowsDump() {
  const raw = db.getDb();
  const tables = raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all() as { name: string }[];
  return tables.map((t) => JSON.stringify(raw.prepare(`SELECT * FROM "${t.name.replace(/"/g, '""')}"`).all())).join("\n");
}

after(() => {
  try { db.getDb().close(); } catch { /* already closed */ }
  for (const suffix of ["", "-wal", "-shm"]) {
    try { fs.unlinkSync(dbPath + suffix); } catch { /* not created */ }
  }
});

test("fresh database seeds, balances the ledger and verifies the audit chain", () => {
  const health = db.healthSnapshot();
  assert.equal(health.status, "ok");
  assert.equal(health.ledger.balanced, true);
  assert.equal(health.auditChain.ok, true);
  assert.ok(health.auditChain.events >= 5);
  assert.equal(health.schemaVersion, db.SCHEMA_VERSION);
  assert.equal(health.counts.cases, 11);
  assert.equal(health.counts.messages, 6);
  const t = ledgerTotals();
  assert.ok(Math.abs(t.debits - t.credits) < 0.005, `debits ${t.debits} vs credits ${t.credits}`);
  assert.equal(db.auditChainStatus("org_nexura").ok, true);
});

test("idempotent booking: replay returns the same case, a changed body conflicts", () => {
  const quote = computeQuote(ctx);
  const idem = { key: "test-idem-key-0001", scope: "POST /api/bookings", requestHash: "a".repeat(64) };
  const first = db.createBookingIdempotent({ patient, quoteInput: ctx, quote, ip: "127.0.0.1" }, idem);
  assert.equal(first.status, 201);
  assert.equal(first.replayed, false);
  assert.match(first.body.ref, /^NX-\d{4}-\d{3,6}$/);
  assert.equal(first.body.totalUsd, 8086.24);

  // Privacy by design: the immutable audit row keys the anonymous case ref, never the patient's email.
  const createdAudit = db.getDb().prepare("SELECT actor_email FROM audit_log WHERE action = 'booking.created' AND entity_id = ?").get(first.body.ref) as { actor_email: string };
  assert.equal(createdAudit.actor_email, `${first.body.ref.toLowerCase()}@patient-portal`);
  assert.ok(!createdAudit.actor_email.includes(patient.email));

  const replay = db.createBookingIdempotent({ patient, quoteInput: ctx, quote, ip: "127.0.0.1" }, idem);
  assert.equal(replay.status, 200);
  assert.equal(replay.replayed, true);
  assert.equal(replay.body.ref, first.body.ref);
  assert.equal(replay.body.token, first.body.token);

  const conflict = db.createBookingIdempotent({ patient, quoteInput: ctx, quote, ip: "127.0.0.1" }, { ...idem, requestHash: "b".repeat(64) });
  assert.equal(conflict.status, 409);
  assert.equal("__error" in conflict.body, true);

  const otherScope = db.createBookingIdempotent({ patient, quoteInput: ctx, quote, ip: "127.0.0.1" }, { ...idem, scope: "POST /api/other" });
  assert.equal(otherScope.status, 409);

  // No duplicate case was created by the replays.
  const count = Number((db.getDb().prepare("SELECT COUNT(*) AS n FROM cases WHERE ref = ?").get(first.body.ref) as { n: number }).n);
  assert.equal(count, 1);
  assert.equal(db.healthSnapshot().counts.cases, 12);
  assert.equal(db.auditChainStatus("org_nexura").ok, true);
});

test("expired idempotency keys are forgotten and search wildcards are literal", () => {
  const quote = computeQuote(ctx);
  const idem = { key: "test-idem-key-expired", scope: "POST /api/bookings", requestHash: "c".repeat(64) };
  const first = db.createBookingIdempotent({ patient, quoteInput: ctx, quote, ip: "127.0.0.1" }, idem);
  assert.equal(first.status, 201);
  // Age the stored key past the 24-hour retention window.
  db.getDb().prepare("UPDATE idempotency_keys SET created_at = ? WHERE key = ?").run(
    new Date(Date.now() - db.IDEMPOTENCY_TTL_MS - 1000).toISOString(), idem.key,
  );
  // A changed body under the same stale key starts a fresh booking instead of conflicting.
  const fresh = db.createBookingIdempotent({ patient, quoteInput: ctx, quote, ip: "127.0.0.1" }, { ...idem, requestHash: "d".repeat(64) });
  assert.equal(fresh.status, 201);
  assert.equal(fresh.replayed, false);
  assert.notEqual(fresh.body.ref, first.body.ref);
  // The expired key was replaced, so replaying now hits the new booking.
  const replay = db.createBookingIdempotent({ patient, quoteInput: ctx, quote, ip: "127.0.0.1" }, { ...idem, requestHash: "d".repeat(64) });
  assert.equal(replay.status, 200);
  assert.equal(replay.body.ref, fresh.body.ref);

  // Searching for "%" or "_" matches literally instead of matching every case.
  assert.equal(db.listCases("org_nexura", { q: "%" }).length, 0);
  assert.equal(db.listCases("org_nexura", { q: "_" }).length, 0);
  assert.equal(db.listCases("org_nexura", { q: first.body.ref }).length, 1);
  assert.equal(db.listCases("org_nexura", { q: "test patient" }).length, 3, "case-insensitive match finds all three test bookings");
});

test("document review: reject with reason, re-upload clears it, verify only once", () => {
  const ref = db.listCases("org_nexura").find((c) => c.patient_name === "Test Patient")!.ref as string;
  const char = db.getCaseByRef(ref)!;
  const doc = (db.caseBundle(ref)!.documents as any[])[0];
  assert.equal(doc.status, "pending");

  // Nothing to reject or verify before the patient uploads.
  assert.equal(db.rejectDocument(doc.id, "org_nexura", "Priya Nair", "Blurry scan").status, "not_uploaded");
  assert.equal(db.verifyDocument(doc.id, "org_nexura", "Priya Nair").status, "not_uploaded");
  // Other tenants cannot touch it.
  assert.equal(db.rejectDocument(doc.id, "org_partner", "Other", "Blurry scan").status, "not_found");

  db.uploadDocument(String(char.id), doc.name, doc.category);
  const rejected = db.rejectDocument(doc.id, "org_nexura", "Priya Nair", "Blurry scan — please re-upload the photo page");
  assert.equal(rejected.status, "rejected");
  let fresh = (db.caseBundle(ref)!.documents as any[])[0];
  assert.equal(fresh.status, "rejected");
  assert.match(fresh.rejection_reason, /Blurry scan/);
  assert.equal(db.verifyDocument(doc.id, "org_nexura", "Priya Nair").status, "not_uploaded", "rejected docs cannot be verified");

  // Re-upload resets the review decision and clears the reason.
  db.uploadDocument(String(char.id), doc.name, doc.category);
  fresh = (db.caseBundle(ref)!.documents as any[])[0];
  assert.equal(fresh.status, "uploaded");
  assert.equal(fresh.rejection_reason, null);

  assert.equal(db.verifyDocument(doc.id, "org_nexura", "Priya Nair").status, "verified");
  assert.equal(db.verifyDocument(doc.id, "org_nexura", "Priya Nair").status, "already_verified");
  assert.equal(db.rejectDocument(doc.id, "org_nexura", "Priya Nair", "Too late").status, "already_verified");

  const types = (db.caseBundle(ref)!.events as any[]).map((e) => e.type);
  assert.ok(types.includes("document_rejected"));
  assert.ok(types.includes("document_verified"));
  assert.ok(types.includes("document_uploaded"));
});

test("refund state machine: cap, failed payout reversal, settlement, tenant isolation", () => {
  const ref = db.listCases("org_nexura").find((c) => c.patient_name === "Test Patient")!.ref as string;
  const row = db.getCaseByRef(ref)!;

  // Cap: only the $500 hold is refundable before discharge.
  const over = db.requestRefund(row, 600, "Too much", "Priya Nair");
  assert.equal(over.ok, false);
  if (!over.ok) assert.equal(over.code, "exceeds");
  assert.equal(db.refundableBalance(row), 500);

  const first = db.requestRefund(row, 200, "Cancelled before visa filing", "Priya Nair");
  assert.equal(first.ok, true);
  assert.equal(db.refundableBalance(row), 300);
  if (!first.ok) return;
  const id = first.id;

  // Other org cannot see or move it.
  assert.equal(db.getRefundOrg(id), "org_nexura");
  assert.deepEqual(db.transitionRefund(id, "org_partner", "Intruder"), { rejected: "not_found" });
  // Cannot fail before the PSP is asked to pay out.
  assert.deepEqual(db.transitionRefund(id, "org_nexura", "Rohan Mehta", { outcome: "failed" }), { rejected: "too_early_to_fail" });

  assert.equal((db.transitionRefund(id, "org_nexura", "Rohan Mehta") as any).to, "finance_review");
  assert.deepEqual(db.transitionRefund(id, "org_nexura", "Rohan Mehta", { outcome: "failed" }), { rejected: "too_early_to_fail" });
  assert.equal((db.transitionRefund(id, "org_nexura", "Rohan Mehta") as any).to, "approved");
  assert.equal((db.transitionRefund(id, "org_nexura", "Rohan Mehta") as any).to, "psp_submitted");

  // PSP rejects the payout: refund closes as failed, ledger reverses the payable, balance is restored.
  const failed = db.transitionRefund(id, "org_nexura", "Rohan Mehta", { outcome: "failed", reason: "Beneficiary name mismatch" }) as any;
  assert.equal(failed.to, "failed");
  assert.equal(failed.outcome, "failed");
  assert.equal(failed.reason, "Beneficiary name mismatch");
  assert.deepEqual(db.transitionRefund(id, "org_nexura", "Rohan Mehta"), { rejected: "invalid_state" });
  assert.deepEqual(db.transitionRefund(id, "org_nexura", "Rohan Mehta", { outcome: "failed" }), { rejected: "invalid_state" });

  let refunds = db.caseBundle(ref)!.refunds as any[];
  assert.equal(refunds.find((r) => r.id === id).status, "failed");
  assert.equal(refunds.find((r) => r.id === id).failure_reason, "Beneficiary name mismatch");
  assert.equal(db.refundableBalance(row), 500, "failed refund is excluded from the used balance");
  let t = ledgerTotals();
  assert.ok(Math.abs(t.debits - t.credits) < 0.005, "ledger stays balanced after a failed payout");

  const failureEntries = (db.caseBundle(ref)!.ledger as any[]).filter((l) => l.kind === "refund_failed");
  assert.equal(failureEntries.length, 2);
  assert.ok(failureEntries.some((l) => l.account === "refund_payable" && l.direction === "debit" && Number(l.amount_usd) === 200));
  assert.ok(failureEntries.some((l) => l.account === "patient_hold_deposit" && l.direction === "credit" && Number(l.amount_usd) === 200));

  // A fresh refund can now settle in full.
  const second = db.requestRefund(row, 300, "Patient cancelled — full hold returned", "Priya Nair");
  assert.equal(second.ok, true);
  if (!second.ok) return;
  for (const expected of ["finance_review", "approved", "psp_submitted", "settled"]) {
    const step = db.transitionRefund(second.id, "org_nexura", "Rohan Mehta") as any;
    assert.equal(step.to, expected);
  }
  assert.deepEqual(db.transitionRefund(second.id, "org_nexura", "Rohan Mehta"), { rejected: "invalid_state" });
  assert.equal(db.refundableBalance(row), 200);
  const settledEntries = (db.caseBundle(ref)!.ledger as any[]).filter((l) => l.kind === "refund_settled");
  assert.equal(settledEntries.length, 2);
  assert.ok(settledEntries.some((l) => l.account === "refund_payable" && l.direction === "debit" && Number(l.amount_usd) === 300));
  assert.ok(settledEntries.some((l) => l.account === "psp_clearing" && l.direction === "credit" && Number(l.amount_usd) === 300));
  t = ledgerTotals();
  assert.ok(Math.abs(t.debits - t.credits) < 0.005, "ledger balanced after settlement");
  assert.equal(db.healthSnapshot().status, "ok");
});

test("advanceStage is compare-and-set: a stale read cannot move a case twice", () => {
  const row = db.getCaseByRef("NX-2612-003")!;
  assert.equal(row.stage, "quote_shared");
  const a = db.advanceStage(row, "Priya Nair");
  assert.equal(a.ok, true);
  if (a.ok) assert.equal(a.to, "docs_review");

  // Same (now stale) row object again: refused, stage unchanged.
  const b = db.advanceStage(row, "Priya Nair");
  assert.deepEqual(b, { ok: false, reason: "stale" });
  assert.equal(db.getCaseByRef("NX-2612-003")!.stage, "docs_review");

  // Final stage cannot advance.
  const done = db.advanceStage(db.getCaseByRef("NX-2612-008")!, "Priya Nair");
  assert.deepEqual(done, { ok: false, reason: "final" });
  const advanced = (db.caseBundle("NX-2612-003")!.events as any[]).filter((e) => e.type === "stage_advanced");
  assert.equal(advanced.length, 1, "only one stage_advanced event was written");
});

test("messages, portal privacy requests and erasure", () => {
  const ref = "NX-2612-001";
  const row = db.getCaseByRef(ref)!;
  const before = (db.caseBundle(ref)!.messages as any[]).length;

  db.addMessage(row, "care_team", "Priya Nair", "Your surgeon review is scheduled for Thursday at 4pm IST.");
  assert.equal((db.caseBundle(ref)!.messages as any[]).length, before + 1);
  // A patient message containing identifiers: it lives only in the mutable thread, never in the permanent timeline.
  db.addMessage(row, "patient", "Amina Wanjiku", "Please write to amina.demo@example.com about report secret-body-marker.");
  const msgEvents = (db.caseBundle(ref)!.events as any[]).filter((e) => e.type === "message_received" || e.type === "message_sent");
  assert.ok(msgEvents.length > 0 && msgEvents.every((e) => !String(e.detail).includes("secret-body-marker") && !String(e.detail).includes("amina.demo@example.com")));

  // Portal privacy request requires the private token.
  assert.equal(db.requestPrivacyAction(ref, "0".repeat(48), "erasure").ok, false);
  const token = String(row.access_token);
  const req = db.requestPrivacyAction(ref, token, "erasure", "127.0.0.1");
  assert.equal(req.ok, true);
  let bundle = db.caseBundle(ref)!;
  assert.ok((bundle.events as any[]).some((e) => e.type === "privacy_requested"));
  assert.match((bundle.messages as any[]).at(-1).body, /erasure of my personal data/i);
  assert.ok(db.auditChainStatus("org_nexura").ok);

  // Erasure: other tenant cannot; admin erases identifiers and free-text, keeps ledger and audit.
  assert.equal(db.eraseCase(ref, "org_partner", { id: "usr_partner", email: "partner@demo-clinic.health" }, "127.0.0.1"), null);
  const ledgerBefore = (db.caseBundle(ref)!.ledger as any[]).length;
  const erased = db.eraseCase(ref, "org_nexura", { id: "usr_admin", email: "admin@nexura.health" }, "127.0.0.1");
  assert.equal(erased?.erased, true);
  bundle = db.caseBundle(ref)!;
  assert.equal(bundle.case.patient_name, "[erased]");
  assert.equal((bundle.messages as any[]).length, 0);
  assert.equal((bundle.notes as any[]).length, 0);
  assert.equal((bundle.ledger as any[]).length, ledgerBefore);
  assert.ok((bundle.events as any[]).some((e) => e.type === "privacy_erased"));
  assert.ok((db.auditChainStatus("org_nexura") as any).ok);

  // No table — including append-only events and the audit chain — may still hold patient identifiers.
  const dump = allRowsDump();
  for (const needle of ["amina.demo@example.com", "Amina Wanjiku", "+254 700 000 101", "secret-body-marker"]) {
    assert.equal(dump.includes(needle), false, `erasure left "${needle}" somewhere in the database`);
  }
});

test("state changes and their audit rows commit atomically inside the DB layer", () => {
  const ref = "NX-2612-010";
  const row = db.getCaseByRef(ref)!;
  const actor = { id: "usr_ops", email: "ops@nexura.health" };
  const stamp = { orgId: "org_nexura", actor, ip: "127.0.0.1" };
  const countAudit = () => Number((db.getDb().prepare("SELECT COUNT(*) AS n FROM audit_log WHERE org_id = 'org_nexura'").get() as any).n);
  const before = countAudit();

  const adv = db.advanceStage(row, "Priya Nair", stamp);
  assert.equal(adv.ok, true);

  const doc = (db.caseBundle(ref)!.documents as any[])[0];
  db.uploadDocument(String(row.id), doc.name, doc.category);
  const rej = db.rejectDocument(doc.id, "org_nexura", "Priya Nair", "Blurry scan", { actor, ip: "127.0.0.1" });
  assert.equal(rej.status, "rejected");

  db.addNote(String(row.id), "Priya Nair", "Private note text that must not be copied into permanent events", undefined, { orgId: "org_nexura", actor, ref, ip: "127.0.0.1" });

  const rf = db.requestRefund(row, 10, "Goodwill adjustment", "Priya Nair", stamp);
  assert.equal(rf.ok, true);
  if (!rf.ok) return;
  const moved = db.transitionRefund(rf.id, "org_nexura", "Rohan Mehta", {}, { actor: { id: "usr_finance", email: "finance@nexura.health" }, ip: "127.0.0.1" });
  assert.equal((moved as any).to, "finance_review");

  // One audit row per committed mutation, in the same transaction, and the chain still verifies.
  assert.equal(countAudit() - before, 5);
  const actions = (db.auditList("org_nexura", 200) as any[]).map((e) => e.action);
  for (const a of ["stage.advanced", "document.rejected", "note.added", "refund.requested", "refund.finance_review"]) {
    assert.ok(actions.includes(a), `missing audit action ${a}`);
  }
  const noteEvent = (db.caseBundle(ref)!.events as any[]).find((e) => e.type === "note_added");
  assert.ok(noteEvent && !String(noteEvent.detail).includes("Private note text"), "note body must stay in the mutable notes table");
  assert.equal(db.auditChainStatus("org_nexura").ok, true);
  assert.equal(db.healthSnapshot().status, "ok");
});

test("audit_log is append-only by trigger and tamper-evident by hash chain", () => {
  const before = db.auditChainStatus("org_nexura");
  assert.equal(before.ok, true);

  const raw = new DatabaseSync(dbPath);
  try {
    // 1. The database itself refuses UPDATE / DELETE on the append-only tables.
    assert.throws(() => raw.exec("UPDATE audit_log SET meta = '{}' WHERE id = 1"), /append-only/);
    assert.throws(() => raw.exec("DELETE FROM audit_log WHERE id = 1"), /append-only/);
    assert.throws(() => raw.exec("UPDATE ledger_entries SET amount_usd = 0 WHERE id = 1"), /append-only/);
    assert.throws(() => raw.exec("DELETE FROM ledger_entries WHERE id = 1"), /append-only/);
    assert.throws(() => raw.exec("UPDATE case_events SET title = 'x' WHERE id = 1"), /append-only/);

    // 2. Even an attacker who drops the trigger is caught: the hash chain breaks at the edited row.
    const target = raw.prepare("SELECT id FROM audit_log WHERE org_id = 'org_nexura' ORDER BY id ASC LIMIT 1").get() as { id: number };
    raw.exec("DROP TRIGGER audit_log_no_update");
    raw.prepare("UPDATE audit_log SET meta = ? WHERE id = ?").run('{"tampered":true}', target.id);
    const check = db.auditChainStatus("org_nexura");
    assert.equal(check.ok, false);
    assert.equal(check.brokenAt, target.id);
    assert.equal(db.healthSnapshot().status, "degraded");
  } finally {
    raw.close();
  }
});
