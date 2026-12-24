"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Download,
  ExternalLink,
  FileDown,
  Loader2,
  MessageSquarePlus,
  ShieldAlert,
  Undo2,
  UserX,
  X,
} from "lucide-react";
import { STAGES, getProcedure } from "@/lib/catalog";
import CaseThread, { type ThreadMessage } from "@/components/CaseThread";

const usd = (n: number) => `$${Math.round(Number(n)).toLocaleString("en-US")}`;
const flow = ["requested", "finance_review", "approved", "psp_submitted", "settled"];

/** UI keys → API capability strings (the server decides which ones the viewer actually has). */
const CAP = {
  advance: "case.advance",
  verify: "doc.verify",
  note: "note.write",
  message: "message.send",
  refund: "refund.request",
  transition: "refund.transition",
  erase: "admin.manage",
} as const;
type CapKey = keyof typeof CAP;

const CAP_LABEL: Record<CapKey, string> = {
  advance: "Move cases",
  verify: "Verify documents",
  note: "Add notes",
  message: "Message patients",
  refund: "Request refunds",
  transition: "Approve refunds",
  erase: "Process erasure",
};

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export default function CaseDetailClient({ refCode }: { refCode: string }) {
  const [data, setData] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<{ tone: "ok" | "err"; msg: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [refundAmount, setRefundAmount] = useState("500");
  const [refundReason, setRefundReason] = useState("Patient cancelled before visa filing");
  const [rejecting, setRejecting] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [failFor, setFailFor] = useState<number | null>(null);
  const [failReason, setFailReason] = useState("Beneficiary name mismatch at the payment partner");

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/staff/cases/${refCode}`, { cache: "no-store" });
      const j = await res.json();
      if (!res.ok || !j.ok) {
        setError(j?.error?.message ?? "Unable to load case");
        return;
      }
      setData(j.data);
      setError(null);
      setRefundAmount((prev) => prev || "500");
    } catch {
      setError("Network error while loading the case.");
    }
  }, [refCode]);

  useEffect(() => {
    load();
  }, [load]);

  async function post(url: string, body: unknown, key: string, okMsg: string, refreshOnError = false): Promise<boolean> {
    setBusy(key);
    setFlash(null);
    try {
      const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await res.json();
      if (!res.ok || !j.ok) {
        setFlash({ tone: "err", msg: j?.error?.message ?? "Action failed" });
        if (refreshOnError) await load();
        return false;
      }
      setFlash({ tone: "ok", msg: okMsg });
      await load();
      return true;
    } catch {
      setFlash({ tone: "err", msg: "Network error. Try again." });
      return false;
    } finally {
      setBusy(null);
    }
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Link href="/staff/cases" className="inline-flex items-center gap-1.5 text-[13px] text-[#a5461f] hover:underline"><ArrowLeft size={14} /> Back to cases</Link>
        <div className="rounded-2xl border border-[#aa4136]/30 bg-[#aa4136]/10 px-5 py-4 text-[13.5px] text-[#8c3229]">{error}</div>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="space-y-5">
        <div className="shimmer h-24 rounded-2xl" />
        <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="shimmer h-[520px] rounded-2xl" />
          <div className="shimmer h-[520px] rounded-2xl" />
        </div>
      </div>
    );
  }

  const c = data.case;
  const role = data.viewer.role as string;
  const capabilities: string[] = data.capabilities ?? [];
  const can = (k: CapKey) => capabilities.includes(CAP[k]);
  const stageIndex = STAGES.findIndex((s) => s.id === c.stage);
  const procedure = getProcedure(c.procedure_id);
  const finalStage = stageIndex === STAGES.length - 1;
  const requiredOpen = (data.documents as any[]).filter((d) => d.required && d.status !== "verified").length;
  const refundable = Number(data.refundable ?? 0);

  async function advance() {
    await post(`/api/staff/cases/${refCode}/actions`, { action: "advance_stage" }, "advance", "Stage advanced and written to the audit log.", true);
  }
  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (note.trim().length < 2) return;
    const ok = await post(`/api/staff/cases/${refCode}/actions`, { action: "add_note", body: note.trim() }, "note", "Note added to the case timeline.");
    if (ok) setNote("");
  }
  async function verifyDoc(id: number) {
    await post(`/api/staff/documents/${id}/verify`, {}, `doc-${id}`, "Document verified.");
  }
  async function rejectDoc(id: number) {
    if (rejectReason.trim().length < 4) {
      setFlash({ tone: "err", msg: "Give the patient a short reason so they know what to fix." });
      return;
    }
    const ok = await post(`/api/staff/documents/${id}/reject`, { reason: rejectReason.trim() }, `doc-${id}`, "Document rejected — the patient can now upload a new copy.");
    if (ok) {
      setRejecting(null);
      setRejectReason("");
    }
  }
  async function requestRefund(e: React.FormEvent) {
    e.preventDefault();
    const amount = Number(refundAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setFlash({ tone: "err", msg: "Enter a valid refund amount." });
      return;
    }
    await post(`/api/staff/cases/${refCode}/actions`, { action: "request_refund", amountUsd: amount, reason: refundReason.trim() }, "refund", "Refund requested — it now needs finance review.");
  }
  async function advanceRefund(id: number, next: string) {
    await post(`/api/staff/refunds/${id}/transition`, {}, `refund-${id}`, next === "settled" ? "Refund settled — payout posted to the ledger." : `Refund moved to “${next === "psp_submitted" ? "sent to payment partner" : next.replace(/_/g, " ")}”.`, true);
  }
  async function failRefund(id: number) {
    const ok = await post(`/api/staff/refunds/${id}/transition`, { outcome: "failed", reason: failReason.trim() }, `refund-${id}`, "Payout marked failed — the payable was reversed and the funds are owed to the patient again.", true);
    if (ok) setFailFor(null);
  }
  async function erase() {
    if (!window.confirm("Process erasure for this patient? Identifiers, notes and messages are removed; financial records stay under the case reference. This cannot be undone.")) return;
    await post(`/api/staff/cases/${refCode}/actions`, { action: "erase_patient" }, "erase", "Patient identifiers erased. Ledger and audit records retained.");
  }

  const thread: ThreadMessage[] = (data.messages ?? []).map((m: any) => ({
    id: Number(m.id), sender_role: String(m.sender_role), sender_name: String(m.sender_name), body: String(m.body), created_at: String(m.created_at),
  }));

  return (
    <div className="space-y-6">
      {/* header */}
      <div>
        <Link href="/staff/cases" className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#a5461f] hover:underline">
          <ArrowLeft size={14} /> All cases
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-[38px] leading-none text-[#2b211a]">{c.patient_name}</h1>
              <span className="rounded-full border border-[#3a2c22]/12 bg-[#3a2c22]/[0.04] px-2.5 py-1 font-mono text-[11.5px] text-[#33281f]">{c.ref}</span>
              {c.priority === "high" && <span className="rounded-full bg-[#aa4136]/15 px-2.5 py-1 text-[10.5px] font-semibold text-[#8c3229]">High priority</span>}
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-[#5a493b]">
              <span>{c.nationality} · {c.corridor}</span>
              <span className="text-[#9b8872]">•</span>
              <span>{procedure?.shortName} · {c.hospital_name}, {getHospitalCity(c.hospital_id)}</span>
              <span className="text-[#9b8872]">•</span>
              <span>Coordinator {c.coordinator}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {c.access_token && (
              <a href={`/case/${c.ref}?token=${c.access_token}`} target="_blank" rel="noreferrer" className="btn-ghost !py-2.5 !text-[12.5px]">
                <ExternalLink size={13} /> Patient view
              </a>
            )}
            <a href={`/api/staff/cases/${c.ref}/export`} className="btn-ghost !py-2.5 !text-[12.5px]">
              <FileDown size={13} /> Export record
            </a>
            {can("advance") && (
              <button type="button" onClick={advance} disabled={finalStage || busy !== null} className="btn-primary !py-2.5 !text-[12.5px]">
                {busy === "advance" ? <Loader2 size={14} className="animate-spin" /> : finalStage ? <Check size={14} /> : <ArrowRight size={14} />}
                {finalStage ? "Journey complete" : `Advance to ${STAGES[stageIndex + 1]?.label}`}
              </button>
            )}
          </div>
        </div>
      </div>

      {flash && (
        <div className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-[13px] ${flash.tone === "ok" ? "border-[#b9502b]/30 bg-[#b9502b]/[0.08] text-[#2f6149]" : "border-[#aa4136]/30 bg-[#aa4136]/10 text-[#8c3229]"}`} role="status">
          {flash.tone === "ok" ? <CheckCircle2 size={15} className="shrink-0" /> : <AlertTriangle size={15} className="shrink-0" />}
          {flash.msg}
        </div>
      )}

      {/* stage rail */}
      <div className="scrollbar-thin overflow-x-auto pb-1">
        <div className="flex min-w-[820px] items-center gap-1.5">
          {STAGES.map((s, i) => {
            const done = i < stageIndex;
            const current = i === stageIndex;
            return (
              <div key={s.id} className={`flex flex-1 items-center gap-2 rounded-xl border px-3 py-2.5 ${current ? "border-[#b9502b]/60 bg-[#b9502b]/[0.12]" : done ? "border-[#b9502b]/20 bg-[#b9502b]/[0.04]" : "border-[#3a2c22]/8 bg-[#3a2c22]/[0.015]"}`}>
                <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full font-mono text-[10px] ${current ? "bg-[#b9502b] text-[#fdf8ee]" : done ? "bg-[#b9502b]/25 text-[#a5461f]" : "bg-[#3a2c22]/8 text-[#8d7a65]"}`}>
                  {done ? <Check size={11} strokeWidth={3} /> : i + 1}
                </span>
                <span className={`whitespace-nowrap text-[12px] font-semibold ${current ? "text-[#2b211a]" : done ? "text-[#7a5a3e]" : "text-[#8d7a65]"}`}>{s.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.12fr_0.88fr]">
        {/* ------------------------------------------------- left */}
        <div className="space-y-5">
          {/* quote */}
          <section className="card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[15.5px] font-semibold text-[#2b211a]">Quote</h2>
              <span className="mono-label text-[#7f6c58]">10% fee · currency cap {Number(c.fx_usd) > 0 ? "1.5%" : "n/a"}</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
              {[
                ["Hospital tariff", usd(c.tariff_usd)],
                ["Nexura fee (10%)", usd(c.platform_fee_usd)],
                ["Travel & stay", usd(c.travel_usd)],
                ["Visa / filing", usd(c.visa_usd)],
                ["Currency reserve", usd(c.fx_usd)],
                ["Hospital commission", usd(c.commission_usd)],
                ["Total to patient", usd(c.total_usd)],
                ["Projected contribution", usd(c.contribution_usd)],
              ].map(([k, v]) => (
                <div key={k}>
                  <div className="mono-label !text-[9.5px] text-[#8d7a65]">{k}</div>
                  <div className="mt-1 font-mono text-[13px] text-[#2b211a]">{v}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-[#3a2c22]/8 pt-3.5 text-[11.5px] text-[#6f5d4c]">
              <span className="chip">Travel tier: {c.travel_tier}</span>
              <span className="chip">Companions: {c.companions}</span>
              <span className="chip">From {c.departure_city || "—"}</span>
              <span className="chip">Created {fmt(c.created_at)}</span>
            </div>
          </section>

          {/* documents */}
          <section className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[15.5px] font-semibold text-[#2b211a]">Documents</h2>
              <span className="font-mono text-[11px] text-[#6f5d4c]">{data.documents.filter((d: any) => d.status === "verified").length}/{data.documents.length} verified</span>
            </div>
            {requiredOpen > 0 && (
              <p className="mt-3 rounded-xl border border-[#a0661a]/20 bg-[#a0661a]/[0.05] px-3.5 py-2 text-[11.5px] leading-relaxed text-[#6d4b20]">
                {requiredOpen} required document{requiredOpen > 1 ? "s are" : " is"} not verified yet. Wait for the patient to upload or re-upload before promising a travel date.
              </p>
            )}
            <ul className="mt-4 space-y-2">
              {data.documents.map((d: any) => (
                <li key={d.id} className={`rounded-2xl border px-4 py-3 ${d.status === "rejected" ? "border-[#aa4136]/25 bg-[#aa4136]/[0.03]" : "border-[#3a2c22]/8 bg-[#3a2c22]/[0.02]"}`}>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-medium text-[#2b211a]">
                        {d.name} {!d.required && <span className="text-[11px] text-[#8d7a65]">(optional)</span>}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-[#7f6c58]">
                        {d.category}
                        {d.uploaded_at ? ` · uploaded ${fmt(d.uploaded_at)}` : " · not uploaded yet"}
                        {d.verified_by && d.status === "verified" ? ` · verified by ${d.verified_by}` : ""}
                      </span>
                    </span>
                    <span className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium ${
                      d.status === "verified" ? "border-[#b9502b]/35 bg-[#b9502b]/10 text-[#a5461f]"
                      : d.status === "uploaded" ? "border-[#a0661a]/35 bg-[#a0661a]/10 text-[#a0661a]"
                      : d.status === "rejected" ? "border-[#aa4136]/35 bg-[#aa4136]/10 text-[#aa4136]"
                      : "border-[#3a2c22]/12 text-[#6f5d4c]"
                    }`}>
                      {d.status}
                    </span>
                    {can("verify") && d.status === "uploaded" && (
                      <>
                        <button
                          type="button"
                          onClick={() => verifyDoc(d.id)}
                          disabled={busy !== null}
                          className="rounded-full border border-[#b9502b]/40 bg-[#b9502b]/10 px-3 py-1.5 text-[11.5px] font-semibold text-[#a5461f] transition-colors hover:bg-[#b9502b]/20 disabled:opacity-50"
                        >
                          {busy === `doc-${d.id}` ? "Saving…" : "Verify"}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setRejecting(rejecting === d.id ? null : d.id); setRejectReason(""); }}
                          disabled={busy !== null}
                          aria-expanded={rejecting === d.id}
                          className="rounded-full border border-[#aa4136]/35 bg-[#aa4136]/[0.07] px-3 py-1.5 text-[11.5px] font-semibold text-[#8c3229] transition-colors hover:bg-[#aa4136]/15 disabled:opacity-50"
                        >
                          {rejecting === d.id ? "Cancel" : "Reject"}
                        </button>
                      </>
                    )}
                    {can("verify") && d.status === "pending" && (
                      <span className="whitespace-nowrap text-[11px] text-[#9b8872]">awaiting patient upload</span>
                    )}
                  </div>
                  {d.status === "rejected" && (
                    <p className="mt-2 rounded-xl border border-[#aa4136]/20 bg-[#aa4136]/[0.06] px-3 py-2 text-[11.5px] leading-relaxed text-[#8c3229]">
                      Rejected{d.verified_by ? ` by ${d.verified_by}` : ""}: {d.rejection_reason || "No reason recorded."} · waiting for the patient to upload a new copy.
                    </p>
                  )}
                  {rejecting === d.id && (
                    <div className="mt-2.5 flex flex-col gap-2 rounded-xl border border-[#aa4136]/25 bg-[#aa4136]/[0.04] p-3 sm:flex-row sm:items-center">
                      <label className="sr-only" htmlFor={`reject-${d.id}`}>Reason for rejection</label>
                      <input
                        id={`reject-${d.id}`}
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        maxLength={300}
                        placeholder="Tell the patient what to fix — e.g. “Photo page is blurry, upload a flat scan”"
                        className="field flex-1 !py-2 !text-[12px]"
                        autoFocus
                      />
                      <button type="button" onClick={() => rejectDoc(d.id)} disabled={busy !== null} className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#aa4136]/45 bg-[#aa4136]/15 px-3.5 py-2 text-[11.5px] font-semibold text-[#8c3229] hover:bg-[#aa4136]/25 disabled:opacity-50">
                        {busy === `doc-${d.id}` ? <Loader2 size={12} className="animate-spin" /> : <X size={12} />} Send back to patient
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            {!can("verify") && <p className="mt-3 text-[11.5px] text-[#8d7a65]">Your role ({role}) can view documents but cannot verify or reject them.</p>}
          </section>

          {/* messages */}
          <section className="card p-6">
            <CaseThread
              messages={thread}
              sendUrl={`/api/staff/cases/${refCode}/messages`}
              canSend={can("message")}
              coordinator={c.patient_name}
              onSent={load}
              note={`Reply to ${c.patient_name.split(" ")[0]} as ${data.viewer.name}…`}
            />
            <p className="mt-3 text-[11px] leading-relaxed text-[#8d7a65]">
              You are writing to the patient in your own name. Do not give clinical advice or interpret results — route clinical questions to the treating surgeon.
            </p>
          </section>

          {/* notes */}
          <section className="card p-6">
            <h2 className="text-[15.5px] font-semibold text-[#2b211a]">Internal coordinator notes</h2>
            <p className="mt-1 text-[11.5px] text-[#8d7a65]">Visible to staff only — never sent to the patient.</p>
            {can("note") ? (
              <form onSubmit={addNote} className="mt-4">
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  maxLength={2000}
                  placeholder="Add a note for the care team — never paste clinical advice you are not qualified to give."
                  className="field resize-none"
                />
                <div className="mt-2.5 flex justify-end">
                  <button type="submit" disabled={busy !== null || note.trim().length < 2} className="btn-ghost !py-2 !text-[12px]">
                    {busy === "note" ? <Loader2 size={13} className="animate-spin" /> : <MessageSquarePlus size={13} />} Add note
                  </button>
                </div>
              </form>
            ) : (
              <p className="mt-2 text-[12px] text-[#8d7a65]">Your role ({role}) cannot add notes.</p>
            )}
            <ul className="mt-4 space-y-3">
              {data.notes.length === 0 && <li className="text-[12.5px] text-[#7f6c58]">No notes yet.</li>}
              {data.notes.map((n: any) => (
                <li key={n.id} className="rounded-2xl border border-[#3a2c22]/8 bg-[#3a2c22]/[0.02] px-4 py-3">
                  <div className="flex items-center justify-between gap-3 text-[11px] text-[#7f6c58]">
                    <span className="font-semibold text-[#5e4c3d]">{n.author}</span>
                    <span className="font-mono">{fmt(n.created_at)}</span>
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-[13px] leading-relaxed text-[#33281f]">{n.body}</p>
                </li>
              ))}
            </ul>
          </section>

          {/* timeline */}
          <section className="card p-6">
            <h2 className="text-[15.5px] font-semibold text-[#2b211a]">Timeline <span className="ml-1 text-[11px] font-normal text-[#8d7a65]">permanent</span></h2>
            <ol className="mt-4 space-y-0">
              {data.events.map((e: any, i: number, arr: any[]) => (
                <li key={e.id} className="relative flex gap-3.5 pb-4 last:pb-0">
                  {i < arr.length - 1 && <span className="absolute left-[4px] top-3 h-full w-px bg-[#3a2c22]/10" />}
                  <span className={`relative mt-1.5 h-[9px] w-[9px] shrink-0 rounded-full ${i === 0 ? "bg-[#b9502b]" : "bg-[#3a2c22]/20"}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span className="text-[13px] font-medium text-[#2b211a]">{e.title}</span>
                      <span className="font-mono text-[10.5px] text-[#8d7a65]">{fmt(e.created_at)}</span>
                    </div>
                    {e.detail && <p className="mt-0.5 text-[12px] leading-relaxed text-[#6f5d4c]">{e.detail}</p>}
                    <div className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#9b8872]">{e.actor} · {e.type}</div>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* ------------------------------------------------- right */}
        <div className="space-y-5">
          {/* payments */}
          <section className="card p-6">
            <h2 className="text-[15.5px] font-semibold text-[#2b211a]">Payments</h2>
            <ul className="mt-4 space-y-2.5">
              {data.payments.map((p: any) => (
                <li key={p.id} className="rounded-2xl border border-[#3a2c22]/8 bg-[#3a2c22]/[0.02] px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[13px] font-medium text-[#2b211a]">{p.kind.replace(/_/g, " ")}</span>
                    <span className="font-mono text-[13px] text-[#2b211a]">{usd(p.amount_usd)}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-3 text-[11px] text-[#7f6c58]">
                    <span>{p.provider} · <span className="font-mono">{p.reference}</span></span>
                    <span className="rounded-full border border-[#b9502b]/25 px-2 py-0.5 text-[10px] text-[#a5461f]">{p.status.replace(/_/g, " ")}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* refunds */}
          <section className="card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[15.5px] font-semibold text-[#2b211a]">Refunds</h2>
              <span className="chip"><Undo2 size={12} /> fixed order · incl. failed</span>
            </div>
            {data.refunds.length === 0 && <p className="mt-3 text-[12.5px] text-[#7f6c58]">No refund requests on this case.</p>}
            <ul className="mt-4 space-y-3">
              {data.refunds.map((r: any) => {
                const failed = r.status === "failed";
                const i = flow.indexOf(r.status);
                const stepIdx = failed ? flow.length - 2 : i;
                return (
                  <li key={r.id} className={`rounded-2xl border px-4 py-3.5 ${failed ? "border-[#aa4136]/25 bg-[#aa4136]/[0.03]" : "border-[#3a2c22]/8 bg-[#3a2c22]/[0.02]"}`}>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-[13.5px] text-[#2b211a]">{usd(r.amount_usd)}</span>
                      <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] ${failed ? "border-[#aa4136]/35 bg-[#aa4136]/10 text-[#8c3229]" : "border-[#a0661a]/30 bg-[#a0661a]/10 text-[#a0661a]"}`}>{r.status === "psp_submitted" ? "sent to partner" : r.status.replace(/_/g, " ")}</span>
                    </div>
                    <div className="mt-1 text-[12px] text-[#6f5d4c]">{r.reason}</div>
                    <div className="mt-3 flex items-center gap-1">
                      {flow.map((f, idx) => (
                        <div key={f} className="flex flex-1 items-center gap-1">
                          <span className={`h-1.5 flex-1 rounded-full ${failed ? (idx <= 3 ? "bg-[#a0661a]" : "bg-[#aa4136]") : idx <= i ? "bg-[#a0661a]" : "bg-[#3a2c22]/10"}`} title={f} />
                        </div>
                      ))}
                    </div>
                    {failed && (
                      <p className="mt-2.5 rounded-xl border border-[#aa4136]/20 bg-[#aa4136]/[0.06] px-3 py-2 text-[11.5px] leading-relaxed text-[#8c3229]">
                        Payout failed: {r.failure_reason || "rejected by the payment partner"}. The payable was reversed — funds are owed to the patient&apos;s hold again.
                      </p>
                    )}
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[10.5px] text-[#8d7a65]">refund #{r.id} · {fmt(r.requested_at)}</span>
                      {can("transition") && !failed && r.status === "psp_submitted" && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => advanceRefund(r.id, "settled")}
                            disabled={busy !== null}
                            className="rounded-full border border-[#a0661a]/40 bg-[#a0661a]/10 px-3 py-1.5 text-[11.5px] font-semibold text-[#a0661a] transition-colors hover:bg-[#a0661a]/20 disabled:opacity-50"
                          >
                            {busy === `refund-${r.id}` ? "Working…" : "Settle payout"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setFailFor(failFor === r.id ? null : r.id)}
                            disabled={busy !== null}
                            aria-expanded={failFor === r.id}
                            className="rounded-full border border-[#aa4136]/40 bg-[#aa4136]/[0.07] px-3 py-1.5 text-[11.5px] font-semibold text-[#8c3229] transition-colors hover:bg-[#aa4136]/15 disabled:opacity-50"
                          >
                            Mark failed
                          </button>
                        </div>
                      )}
                      {can("transition") && !failed && i >= 0 && i < 3 && (
                        <button
                          type="button"
                          onClick={() => advanceRefund(r.id, flow[i + 1])}
                          disabled={busy !== null}
                          className="rounded-full border border-[#a0661a]/40 bg-[#a0661a]/10 px-3 py-1.5 text-[11.5px] font-semibold text-[#a0661a] transition-colors hover:bg-[#a0661a]/20 disabled:opacity-50"
                        >
                          {busy === `refund-${r.id}` ? "Working…" : `Move to ${flow[i + 1] === "psp_submitted" ? "sent to partner" : flow[i + 1].replace(/_/g, " ")}`}
                        </button>
                      )}
                      {r.status === "settled" && <span className="text-[11px] text-[#a5461f]">Settled — payout posted</span>}
                    </div>
                    {failFor === r.id && (
                      <div className="mt-2.5 flex flex-col gap-2 rounded-xl border border-[#aa4136]/25 bg-[#aa4136]/[0.04] p-3 sm:flex-row sm:items-center">
                        <label className="sr-only" htmlFor={`fail-${r.id}`}>Reason the payout failed</label>
                        <input id={`fail-${r.id}`} value={failReason} onChange={(e) => setFailReason(e.target.value)} maxLength={300} className="field flex-1 !py-2 !text-[12px]" autoFocus />
                        <button type="button" onClick={() => failRefund(r.id)} disabled={busy !== null} className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#aa4136]/45 bg-[#aa4136]/15 px-3.5 py-2 text-[11.5px] font-semibold text-[#8c3229] hover:bg-[#aa4136]/25 disabled:opacity-50">
                          {busy === `refund-${r.id}` ? <Loader2 size={12} className="animate-spin" /> : <X size={12} />} Confirm failed payout
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            {can("refund") ? (
              <form onSubmit={requestRefund} className="mt-5 border-t border-[#3a2c22]/8 pt-4">
                <div className="flex items-center justify-between">
                  <div className="mono-label text-[#7f6c58]">Request a refund</div>
                  <span className="font-mono text-[11px] text-[#a5461f]">Refundable now {usd(refundable)}</span>
                </div>
                <div className="mt-2.5 grid grid-cols-[110px_1fr] gap-2.5">
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, refundable)}
                    step="0.01"
                    value={refundAmount}
                    onChange={(e) => setRefundAmount(e.target.value)}
                    aria-label="Refund amount in USD"
                    className="field font-mono"
                  />
                  <input value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder="Reason" aria-label="Refund reason" className="field" />
                </div>
                <button type="submit" disabled={busy !== null || refundable <= 0} className="btn-ghost mt-2.5 w-full !py-2.5 !text-[12.5px] disabled:opacity-50">
                  {busy === "refund" ? <Loader2 size={13} className="animate-spin" /> : <Undo2 size={13} />} {refundable <= 0 ? "Nothing left to refund" : "Create refund request"}
                </button>
                <p className="mt-2 text-[11px] leading-relaxed text-[#8d7a65]">
                  The request is checked against the refundable balance in one step. It starts as <span className="font-mono">requested</span> and can only
                  move forward through <span className="font-mono">finance review → approved → sent to partner → settled</span>, or <span className="font-mono">failed</span> if the payment partner rejects the payout.
                </p>
              </form>
            ) : (
              <p className="mt-4 border-t border-[#3a2c22]/8 pt-3 text-[11.5px] text-[#8d7a65]">Your role ({role}) cannot request refunds.</p>
            )}
          </section>

          {/* ledger */}
          <section className="card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[15.5px] font-semibold text-[#2b211a]">Ledger</h2>
              <span className="mono-label text-[#7f6c58]">permanent · double-entry</span>
            </div>
            <div className="scrollbar-thin mt-4 overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-[11.5px]">
                <thead>
                  <tr className="text-[10px] uppercase tracking-[0.1em] text-[#8d7a65]">
                    <th className="pb-2 font-medium">Account</th>
                    <th className="pb-2 font-medium">Memo</th>
                    <th className="pb-2 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {data.ledger.map((l: any) => (
                    <tr key={l.id} className="border-t border-[#3a2c22]/6">
                      <td className="py-2.5 pr-2 align-top">
                        <div className="font-mono text-[10.5px] text-[#5e4c3d]">{l.account}</div>
                        <div className={`mt-0.5 inline-block rounded px-1.5 py-0.5 font-mono text-[9.5px] ${l.direction === "debit" ? "bg-[#a5461f]/10 text-[#a5461f]" : "bg-[#a0661a]/10 text-[#a0661a]"}`}>{l.direction}</div>
                      </td>
                      <td className="py-2.5 pr-2 align-top text-[#6f5d4c]">{l.memo}</td>
                      <td className="whitespace-nowrap py-2.5 text-right align-top font-mono text-[#2b211a]">{usd(l.amount_usd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* privacy */}
          <section className="card p-6">
            <h2 className="text-[15.5px] font-semibold text-[#2b211a]">Privacy & data rights</h2>
            <div className="mt-3 space-y-2 text-[12.5px] text-[#5a493b]">
              <div className="flex justify-between gap-3"><span className="text-[#7f6c58]">Consent</span><span>{data.consents[0]?.version ?? "—"} · {data.consents[0] ? fmt(data.consents[0].granted_at) : "—"}</span></div>
              <div className="flex justify-between gap-3"><span className="text-[#7f6c58]">Purposes</span><span className="max-w-[70%] text-right">{data.consents[0]?.purposes ?? "—"}</span></div>
              <div className="flex justify-between gap-3"><span className="text-[#7f6c58]">Patient contact</span><span className="font-mono text-[11px]">{c.email} · {c.phone}</span></div>
            </div>
            {role === "admin" ? (
              <button type="button" onClick={erase} disabled={busy !== null || c.patient_name === "[erased]"} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[#aa4136]/35 bg-[#aa4136]/[0.08] px-3 py-2.5 text-[12.5px] font-semibold text-[#8c3229] transition-colors hover:bg-[#aa4136]/15 disabled:opacity-40">
                {busy === "erase" ? <Loader2 size={13} className="animate-spin" /> : c.patient_name === "[erased]" ? <ShieldAlert size={13} /> : <UserX size={13} />}
                {c.patient_name === "[erased]" ? "Identifiers already erased" : "Process erasure request"}
              </button>
            ) : (
              <p className="mt-4 text-[11.5px] leading-relaxed text-[#8d7a65]">Only an admin can process erasure. Export is available to every role that can read the case.</p>
            )}
            <p className="mt-3 text-[11px] leading-relaxed text-[#8d7a65]">
              Erasure replaces name, contact and free-text notes with a pseudonym, removes messages, then writes an erasure
              entry to the audit log. Financial entries remain under the case reference.
            </p>
          </section>

          {/* capabilities, decided by the server for this viewer */}
          <section className="rounded-2xl border border-[#3a2c22]/8 bg-[#3a2c22]/[0.02] p-4">
            <div className="mono-label text-[#7f6c58]">What you can do here</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(Object.keys(CAP) as CapKey[]).map((k) => (
                <span key={k} className={`rounded-full border px-2.5 py-0.5 text-[10.5px] ${can(k) ? "border-[#b9502b]/30 bg-[#b9502b]/10 text-[#a5461f]" : "border-[#3a2c22]/8 text-[#9b8872] line-through"}`}>
                  {CAP_LABEL[k]}
                </span>
              ))}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#7f6c58]">
              <span className="inline-flex items-center gap-1"><Download size={11} /> export record: allowed</span>
              <span className="inline-flex items-center gap-1"><ChevronRight size={11} /> signed in as {data.viewer.name} ({role})</span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function getHospitalCity(id: string) {
  // Local import avoided at module scope to keep this component lean.
  const map: Record<string, string> = {
    "vaidya-cardiac": "Bengaluru",
    "kaveri-ortho": "Chennai",
    "sanjeevani-multi": "Bengaluru",
    "chennai-heart": "Chennai",
  };
  return map[id] ?? "India";
}
