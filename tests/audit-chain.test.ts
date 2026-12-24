import test from "node:test";
import assert from "node:assert/strict";
import { AUDIT_GENESIS, computeAuditHash, verifyAuditChain, type AuditChainRow } from "../lib/audit-chain.ts";

function base(i: number): Omit<AuditChainRow, "prev_hash" | "hash"> {
  return {
    id: i,
    org_id: "org_nexura",
    actor_id: "usr_ops",
    actor_email: "ops@nexura.health",
    action: "case.viewed",
    entity_type: "case",
    entity_id: `NX-2612-00${i}`,
    meta: JSON.stringify({ i }),
    ip: "127.0.0.1",
    created_at: new Date(Date.UTC(2026, 11, 24, 10, i)).toISOString(),
  };
}

function chain(n: number, org = "org_nexura"): AuditChainRow[] {
  const rows: AuditChainRow[] = [];
  let prev = AUDIT_GENESIS;
  for (let i = 1; i <= n; i++) {
    const row = { ...base(i), org_id: org, prev_hash: prev };
    const hash = computeAuditHash(row);
    rows.push({ ...row, hash });
    prev = hash;
  }
  return rows;
}

test("a well-formed chain verifies and reports its head", () => {
  const rows = chain(5);
  const res = verifyAuditChain(rows);
  assert.equal(res.ok, true);
  assert.equal(res.checked, 5);
  assert.equal(res.brokenAt, null);
  assert.equal(res.head, rows[4].hash);
  assert.match(res.head, /^[0-9a-f]{64}$/);
  assert.notEqual(rows[0].prev_hash, AUDIT_GENESIS + "x");
  assert.equal(rows[0].prev_hash, AUDIT_GENESIS);
  assert.equal(rows[1].prev_hash, rows[0].hash);
});

test("an empty chain is valid and anchored at genesis", () => {
  const res = verifyAuditChain([]);
  assert.deepEqual(res, { ok: true, checked: 0, brokenAt: null, head: AUDIT_GENESIS });
});

test("editing any field of any row is detected at that row", () => {
  const rows = chain(6);
  const tampered = rows.map((r) => ({ ...r }));
  tampered[3].meta = JSON.stringify({ i: 3, edited: true });
  const res = verifyAuditChain(tampered);
  assert.equal(res.ok, false);
  assert.equal(res.brokenAt, 4);
});

test("deleting or inserting a row breaks the chain at the next link", () => {
  const rows = chain(6);
  const deleted = rows.filter((r) => r.id !== 3);
  const resDel = verifyAuditChain(deleted);
  assert.equal(resDel.ok, false);
  assert.equal(resDel.brokenAt, 4, "row 4 still points at deleted row 3's hash");

  const inserted = [...rows];
  inserted.splice(2, 0, { ...rows[1], id: 99, prev_hash: rows[1].hash });
  const resIns = verifyAuditChain(inserted);
  assert.equal(resIns.ok, false);
  assert.equal(resIns.brokenAt, 99);
});

test("hash depends on prev_hash (re-linking is impossible without rewriting everything after)", () => {
  const rows = chain(3);
  const r = rows[2];
  assert.notEqual(
    computeAuditHash({ ...r, prev_hash: "f".repeat(64) }),
    r.hash,
    "changing prev_hash must change the hash",
  );
  const reordered = [rows[1], rows[0], rows[2]];
  assert.equal(verifyAuditChain(reordered).ok, false);
});
