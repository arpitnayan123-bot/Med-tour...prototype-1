import test from "node:test";
import assert from "node:assert/strict";
import { REFUND_FLOW, nextRefundStatus, canFailRefund, isRefundOpen, refundLabel, REFUND_STATUSES } from "../lib/refunds.ts";

test("the happy path advances one legal step at a time and settles", () => {
  let s: string | undefined = "requested";
  const seen: string[] = [];
  while (s) {
    seen.push(s);
    s = nextRefundStatus(s) ?? undefined;
  }
  assert.deepEqual(seen, ["requested", "finance_review", "approved", "psp_submitted", "settled"]);
  assert.equal(seen.length, REFUND_FLOW.length);
});

test("no skipping and no rewind", () => {
  assert.equal(nextRefundStatus("requested"), "finance_review");
  assert.equal(nextRefundStatus("finance_review"), "approved");
  assert.equal(nextRefundStatus("approved"), "psp_submitted");
  assert.equal(nextRefundStatus("psp_submitted"), "settled");
  // Terminals and unknown states never move.
  assert.equal(nextRefundStatus("settled"), null);
  assert.equal(nextRefundStatus("failed"), null);
  assert.equal(nextRefundStatus("bogus"), null);
  assert.equal(nextRefundStatus(""), null);
});

test("failed is reachable only from psp_submitted", () => {
  assert.equal(nextRefundStatus("psp_submitted", "failed"), "failed");
  assert.equal(canFailRefund("psp_submitted"), true);
  for (const s of ["requested", "finance_review", "approved", "settled", "failed", "bogus"]) {
    assert.equal(canFailRefund(s), false, `${s} cannot fail`);
  }
  // Asking for "failed" before submission degrades to the normal next legal step, never to failed.
  for (const s of ["requested", "finance_review", "approved"]) {
    assert.notEqual(nextRefundStatus(s, "failed"), "failed");
  }
});

test("open vs terminal statuses", () => {
  for (const s of ["requested", "finance_review", "approved", "psp_submitted"]) assert.equal(isRefundOpen(s), true);
  assert.equal(isRefundOpen("settled"), false);
  assert.equal(isRefundOpen("failed"), false);
  assert.deepEqual([...REFUND_STATUSES].sort(), ["approved", "failed", "finance_review", "psp_submitted", "requested", "settled"]);
  assert.equal(refundLabel("psp_submitted"), "psp submitted");
});
