"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Landmark, Loader2, Scale, Undo2 } from "lucide-react";

const usd = (n: number) => `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const flow = ["requested", "finance_review", "approved", "psp_submitted", "settled"];
const STATUS_LABEL: Record<string, string> = {
  requested: "requested",
  finance_review: "finance review",
  approved: "approved",
  psp_submitted: "sent to partner",
  settled: "settled",
  failed: "failed",
};
const label = (s: string) => STATUS_LABEL[s] ?? s.replace(/_/g, " ");

export default function FinanceClient() {
  const [data, setData] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<{ tone: "ok" | "err"; msg: string } | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [failFor, setFailFor] = useState<number | null>(null);
  const [failReason, setFailReason] = useState("Beneficiary name mismatch at the payment partner");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/staff/finance", { cache: "no-store" });
      const j = await res.json();
      if (!res.ok || !j.ok) {
        setError(j?.error?.message ?? "Unable to load finance data");
        return;
      }
      setData(j.data);
      setError(null);
    } catch {
      setError("Network error while loading finance data.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function advance(refundId: number, next: string, reason?: string) {
    setBusy(refundId);
    setFlash(null);
    const payload = next === "failed" ? { outcome: "failed", reason } : next === "settled" ? { outcome: "settled" } : {};
    try {
      const res = await fetch(`/api/staff/refunds/${refundId}/transition`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const j = await res.json();
      if (!res.ok || !j.ok) setFlash({ tone: "err", msg: j?.error?.message ?? "Transition refused" });
      else {
        const msg = next === "failed"
          ? `Refund #${refundId} marked failed — the payable was reversed and the funds are owed to the patient again.`
          : next === "settled"
            ? `Refund #${refundId} settled — payout posted to the ledger.`
            : `Refund #${refundId} moved to “${label(next)}”.`;
        setFlash({ tone: "ok", msg });
        await load();
        if (next === "failed") setFailFor(null);
      }
    } catch {
      setFlash({ tone: "err", msg: "Network error. Try again." });
    } finally {
      setBusy(null);
    }
  }

  if (error) return <div className="rounded-2xl border border-[#aa4136]/30 bg-[#aa4136]/10 px-5 py-4 text-[13.5px] text-[#8c3229]">{error}</div>;
  if (!data) {
    return (
      <div className="space-y-5">
        <div className="shimmer h-16 rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="shimmer h-28 rounded-2xl" />)}</div>
        <div className="shimmer h-96 rounded-2xl" />
      </div>
    );
  }

  const canTransition = data.viewer.role === "admin" || data.viewer.role === "finance";
  const openRefunds = data.refunds.filter((r: any) => r.status !== "settled" && r.status !== "failed").length;

  return (
    <div className="space-y-6">
      <div>
        <div className="mono-label text-[#a5461f]">Money rail · S3</div>
        <h1 className="font-display mt-2 text-[38px] leading-none text-[#2b211a]">Finance & ledger</h1>
        <p className="mt-2 text-[13.5px] text-[#6f5d4c]">
          Demo settlement through a licensed payment partner. Every money event is a permanent ledger entry — debits must equal credits.
        </p>
      </div>

      {flash && (
        <div className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-[13px] ${flash.tone === "ok" ? "border-[#b9502b]/30 bg-[#b9502b]/[0.08] text-[#2f6149]" : "border-[#aa4136]/30 bg-[#aa4136]/10 text-[#8c3229]"}`}>
          {flash.tone === "ok" ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
          {flash.msg}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: Landmark, label: "Platform fee recognised", value: usd(data.revenue.platform), sub: "10% of tariff on settled packages" },
          { icon: Scale, label: "Hospital commission", value: usd(data.revenue.commission), sub: "10% partner commission, disclosed" },
          { icon: Undo2, label: "Open refunds", value: String(openRefunds), sub: `${data.refunds.length} requests in total` },
          { icon: CheckCircle2, label: "Ledger balance", value: data.totals.balanced ? "Balanced" : "Check", sub: `${data.totals.entries} entries · debits ${usd(data.totals.debits)} · credits ${usd(data.totals.credits)}` },
        ].map((k) => (
          <div key={k.label} className="card p-5">
            <div className="flex items-center justify-between">
              <span className="mono-label text-[#7f6c58]">{k.label}</span>
              <k.icon size={16} className={k.label === "Ledger balance" && !data.totals.balanced ? "text-[#a0661a]" : "text-[#a5461f]"} />
            </div>
            <div className="font-display mt-4 text-[34px] leading-none text-[#2b211a]">{k.value}</div>
            <div className="mt-2 text-[11.5px] leading-relaxed text-[#6f5d4c]">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* refund queue */}
      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15.5px] font-semibold text-[#2b211a]">Refund queue</h2>
            <p className="mt-1 text-[12px] text-[#7f6c58]">Requested → finance review → approved → sent to partner → settled, or failed (payout rejected, payable reversed). No skipping, no rewind.</p>
          </div>
          {!canTransition && <span className="chip"><ShieldNote /> Read-only for role “{data.viewer.role}”</span>}
        </div>
        {data.refunds.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-[#3a2c22]/10 px-4 py-10 text-center text-[13px] text-[#6f5d4c]">
            No refunds requested. Open a case and request one from the case workspace to follow a refund through its steps.
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {data.refunds.map((r: any) => {
              const failed = r.status === "failed";
              const i = flow.indexOf(r.status);
              const reached = failed ? flow.length - 2 : i;
              return (
                <div key={r.id} className={`rounded-2xl border p-4 ${failed ? "border-[#aa4136]/25 bg-[#aa4136]/[0.03]" : "border-[#3a2c22]/8 bg-[#3a2c22]/[0.02]"}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-[14px] font-medium text-[#2b211a]">{usd(r.amount_usd)}</span>
                        <span className="font-mono text-[11px] text-[#a5461f]">{r.ref}</span>
                        <span className="text-[12px] text-[#6f5d4c]">{r.patient_name}</span>
                        <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] ${failed ? "border-[#aa4136]/35 bg-[#aa4136]/10 text-[#8c3229]" : "border-[#a0661a]/30 bg-[#a0661a]/10 text-[#a0661a]"}`}>{label(r.status)}</span>
                      </div>
                      <div className="mt-1.5 text-[12px] text-[#6f5d4c]">{r.reason}</div>
                      {failed && (
                        <div className="mt-1.5 text-[12px] text-[#8c3229]">
                          Payout failed: {r.failure_reason || "rejected by the payment partner"} — payable reversed, funds owed to the patient&apos;s hold again.
                        </div>
                      )}
                    </div>
                    {canTransition && !failed && r.status === "psp_submitted" ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => advance(r.id, "settled")}
                          disabled={busy !== null}
                          className="rounded-full border border-[#a0661a]/40 bg-[#a0661a]/10 px-4 py-2 text-[12px] font-semibold text-[#a0661a] transition-colors hover:bg-[#a0661a]/20 disabled:opacity-50"
                        >
                          {busy === r.id ? <Loader2 size={13} className="inline animate-spin" /> : "Settle payout"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setFailFor(failFor === r.id ? null : r.id)}
                          disabled={busy !== null}
                          aria-expanded={failFor === r.id}
                          className="rounded-full border border-[#aa4136]/40 bg-[#aa4136]/[0.07] px-4 py-2 text-[12px] font-semibold text-[#8c3229] transition-colors hover:bg-[#aa4136]/15 disabled:opacity-50"
                        >
                          Mark payout failed
                        </button>
                      </div>
                    ) : canTransition && !failed && i >= 0 && i < 3 ? (
                      <button
                        type="button"
                        onClick={() => advance(r.id, flow[i + 1])}
                        disabled={busy !== null}
                        className="rounded-full border border-[#a0661a]/40 bg-[#a0661a]/10 px-4 py-2 text-[12px] font-semibold text-[#a0661a] transition-colors hover:bg-[#a0661a]/20 disabled:opacity-50"
                      >
                        {busy === r.id ? <Loader2 size={13} className="inline animate-spin" /> : `Move to ${label(flow[i + 1])}`}
                      </button>
                    ) : (
                      <span className="text-[11.5px] text-[#8d7a65]">
                        {r.status === "settled" ? "Completed" : failed ? "Closed as failed" : "Awaiting finance role"}
                      </span>
                    )}
                  </div>
                  {failFor === r.id && (
                    <div className="mt-3 flex flex-col gap-2 rounded-xl border border-[#aa4136]/25 bg-[#aa4136]/[0.04] p-3 sm:flex-row sm:items-center">
                      <label className="sr-only" htmlFor={`fin-fail-${r.id}`}>Reason the payout failed</label>
                      <input id={`fin-fail-${r.id}`} value={failReason} onChange={(e) => setFailReason(e.target.value)} maxLength={300} className="field flex-1 !py-2 !text-[12px]" autoFocus />
                      <button
                        type="button"
                        onClick={() => advance(r.id, "failed", failReason.trim())}
                        disabled={busy !== null}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#aa4136]/45 bg-[#aa4136]/15 px-4 py-2 text-[12px] font-semibold text-[#8c3229] hover:bg-[#aa4136]/25 disabled:opacity-50"
                      >
                        {busy === r.id ? <Loader2 size={13} className="animate-spin" /> : "Confirm failed payout"}
                      </button>
                    </div>
                  )}
                  <div className="mt-3.5 grid grid-cols-5 gap-1.5">
                    {flow.map((f, idx) => (
                      <div key={f}>
                        <div className={`h-1.5 rounded-full ${failed ? (idx <= reached ? "bg-[#a0661a]" : "bg-[#aa4136]") : idx <= i ? "bg-[#a0661a]" : "bg-[#3a2c22]/10"}`} />
                        <div className={`mt-1.5 truncate font-mono text-[9.5px] uppercase tracking-[0.06em] ${failed ? (idx <= reached ? "text-[#5a493b]" : "text-[#aa4136]") : idx === i ? "text-[#a0661a]" : idx < i ? "text-[#5a493b]" : "text-[#9b8872]"}`}>
                          {idx === 4 && failed ? "failed" : label(f)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ledger + payments */}
      <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="card overflow-hidden p-0">
          <div className="flex items-center justify-between px-6 py-5">
            <h2 className="text-[15.5px] font-semibold text-[#2b211a]">General ledger</h2>
            <span className="mono-label text-[#7f6c58]">latest 60 entries · permanent</span>
          </div>
          <div className="scrollbar-thin max-h-[520px] overflow-auto">
            <table className="w-full min-w-[560px] text-left text-[12px]">
              <thead className="sticky top-0 bg-[#efe4d0]">
                <tr className="border-y border-[#3a2c22]/8 text-[10px] uppercase tracking-[0.1em] text-[#7f6c58]">
                  <th className="px-6 py-2.5 font-medium">Ref</th>
                  <th className="px-3 py-2.5 font-medium">Account</th>
                  <th className="px-3 py-2.5 font-medium">Memo</th>
                  <th className="px-3 py-2.5 font-medium">Dr/Cr</th>
                  <th className="px-6 py-2.5 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {data.ledger.map((l: any) => (
                  <tr key={l.id} className="border-b border-[#3a2c22]/5 last:border-0">
                    <td className="whitespace-nowrap px-6 py-2.5 align-top font-mono text-[11px] text-[#a5461f]">{l.ref}</td>
                    <td className="px-3 py-2.5 align-top font-mono text-[10.5px] text-[#5e4c3d]">{l.account}</td>
                    <td className="px-3 py-2.5 align-top text-[#6f5d4c]">{l.memo}</td>
                    <td className="px-3 py-2.5 align-top">
                      <span className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] ${l.direction === "debit" ? "bg-[#a5461f]/10 text-[#a5461f]" : "bg-[#a0661a]/10 text-[#a0661a]"}`}>{l.direction}</span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-2.5 text-right align-top font-mono text-[#2b211a]">{usd(l.amount_usd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card overflow-hidden p-0">
          <div className="flex items-center justify-between px-6 py-5">
            <h2 className="text-[15.5px] font-semibold text-[#2b211a]">Payments</h2>
            <span className="chip">demo</span>
          </div>
          <div className="scrollbar-thin max-h-[520px] overflow-auto">
            <table className="w-full text-left text-[12px]">
              <thead className="sticky top-0 bg-[#efe4d0]">
                <tr className="border-y border-[#3a2c22]/8 text-[10px] uppercase tracking-[0.1em] text-[#7f6c58]">
                  <th className="px-5 py-2.5 font-medium">Reference</th>
                  <th className="px-2 py-2.5 font-medium">Kind</th>
                  <th className="px-5 py-2.5 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {data.payments.map((p: any) => (
                  <tr key={p.id} className="border-b border-[#3a2c22]/5 last:border-0">
                    <td className="px-5 py-2.5 align-top">
                      <div className="font-mono text-[10.5px] text-[#33281f]">{p.reference}</div>
                      <div className="mt-0.5 text-[10.5px] text-[#7f6c58]">{p.ref} · {p.status.replace(/_/g, " ")}</div>
                    </td>
                    <td className="px-2 py-2.5 align-top text-[11.5px] text-[#5a493b]">{p.kind.replace(/_/g, " ")}</td>
                    <td className="whitespace-nowrap px-5 py-2.5 text-right align-top font-mono text-[#2b211a]">{usd(p.amount_usd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <p className="text-[11.5px] leading-relaxed text-[#8d7a65]">
        Prototype note: payments are simulated and labelled “demo”. In production, patient funds settle directly between the licensed
        payment partner and the hospital / travel suppliers; Nexura books only its disclosed fee and commission under a signed MoU.
      </p>
    </div>
  );
}

function ShieldNote() {
  return <span className="h-1.5 w-1.5 rounded-full bg-[#a0661a]" />;
}
