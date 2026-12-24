import { createHash } from "node:crypto";

/**
 * Tamper-evident audit chain.
 *
 * Each audit row stores `prev_hash` (the hash of the previous row in the same organisation)
 * and `hash = sha256(canonical(prev_hash, org, actor, action, entity, meta, ip, created_at))`.
 * Changing, inserting or removing any row breaks every hash after it. Combined with the
 * append-only SQLite triggers, a single-row edit is caught by `verifyAuditChain()`.
 */

export const AUDIT_GENESIS = "0".repeat(64);

export type AuditHashInput = {
  prev_hash: string;
  org_id: string;
  actor_id?: string | null;
  actor_email: string;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  meta: string;
  ip: string;
  created_at: string;
};

export function computeAuditHash(row: AuditHashInput): string {
  const canonical = JSON.stringify([
    row.prev_hash,
    row.org_id,
    row.actor_id ?? "",
    row.actor_email,
    row.action,
    row.entity_type,
    row.entity_id ?? "",
    row.meta,
    row.ip,
    row.created_at,
  ]);
  return createHash("sha256").update(canonical).digest("hex");
}

export type AuditChainRow = AuditHashInput & { id: number; hash: string };

export type AuditChainResult = { ok: boolean; checked: number; brokenAt: number | null; head: string };

/**
 * Verify the chain for one organisation's rows, ordered by ascending id.
 * A missing/blank hash or a prev_hash mismatch is reported as a break at that row id.
 */
export function verifyAuditChain(rows: AuditChainRow[]): AuditChainResult {
  let prev = AUDIT_GENESIS;
  for (const row of rows) {
    const expected = computeAuditHash({ ...row, prev_hash: prev });
    if (row.prev_hash !== prev || row.hash !== expected) {
      return { ok: false, checked: rows.length, brokenAt: row.id, head: prev };
    }
    prev = row.hash;
  }
  return { ok: true, checked: rows.length, brokenAt: null, head: prev };
}
