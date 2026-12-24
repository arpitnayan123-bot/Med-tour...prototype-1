/**
 * Refund state machine (single source of truth for API, UI and tests).
 *
 *   requested → finance_review → approved → psp_submitted → settled
 *                                                  └──────→ failed   (payout rejected by the aggregator)
 *
 * Rules:
 *  - one legal next step at a time; no skipping, no rewind;
 *  - `failed` is only reachable from `psp_submitted` (the only point where the PSP is asked to pay out);
 *  - `settled` and `failed` are terminal.
 */

export const REFUND_FLOW = ["requested", "finance_review", "approved", "psp_submitted", "settled"] as const;
export type RefundStatus = (typeof REFUND_FLOW)[number] | "failed";
export type TransitionOutcome = "settled" | "failed";

export const REFUND_STATUSES: RefundStatus[] = [...REFUND_FLOW, "failed"];

/** Statuses after which a refund may still be edited / moved. */
export function isRefundOpen(status: string) {
  return status !== "settled" && status !== "failed";
}

/**
 * Returns the next status for a refund, or null when the move is illegal.
 * `outcome` is only meaningful at `psp_submitted`: "failed" marks the payout failed instead of settling.
 */
export function nextRefundStatus(current: string, outcome: TransitionOutcome = "settled"): RefundStatus | null {
  const i = (REFUND_FLOW as readonly string[]).indexOf(current);
  if (i < 0 || i >= REFUND_FLOW.length - 1) return null; // unknown, settled, or failed
  if (current === "psp_submitted" && outcome === "failed") return "failed";
  return REFUND_FLOW[i + 1];
}

/** Statuses from which the PSP may be asked to settle or fail the payout. */
export function canFailRefund(current: string) {
  return current === "psp_submitted";
}

export function refundLabel(status: string) {
  return status.replace(/_/g, " ");
}
