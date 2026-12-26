"use client";

import { useEffect, useState } from "react";
import { Activity, CheckCircle2, LockKeyhole, RefreshCw, ShieldAlert } from "lucide-react";

const TONE: Record<string, string> = {
  auth: "text-[#a5461f] border-[#b9502b]/25 bg-[#b9502b]/[0.07]",
  refund: "text-[#96580f] border-[#96580f]/25 bg-[#96580f]/[0.07]",
  privacy: "text-[#8c3229] border-[#aa4136]/25 bg-[#aa4136]/[0.07]",
  case: "text-[#415564] border-[#152531]/12 bg-[#152531]/[0.03]",
};

function toneFor(action: string) {
  const prefix = action.split(".")[0];
  return TONE[prefix] ?? TONE.case;
}

export default function AuditClient() {
  const [entries, setEntries] = useState<any[] | null>(null);
  const [forbidden, setForbidden] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState("all");
  const [chain, setChain] = useState<{ ok: boolean; checked: number; brokenAt: number | null; head: string } | null>(null);

  async function load() {
    setError(null);
    try {
      const res = await fetch("/api/staff/audit?limit=150", { cache: "no-store" });
      const j = await res.json();
      if (res.status === 403) {
        setForbidden(j?.error?.message ?? "Your role cannot read the audit log.");
        return;
      }
      if (!res.ok || !j.ok) {
        setError(j?.error?.message ?? "Unable to load the audit log");
        return;
      }
      setForbidden(null);
      setEntries(j.data.entries);
      setChain(j.data.chain ?? null);
    } catch {
      setError("Network error while loading the audit log.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (forbidden) {
    return (
      <div className="space-y-5">
        <Head onRefresh={load} />
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-full border border-[#96580f]/30 bg-[#96580f]/10 text-[#96580f]"><ShieldAlert size={20} /></span>
          <h2 className="mt-4 text-[17px] font-semibold text-[#152531]">Audit log is restricted</h2>
          <p className="mt-2 max-w-[420px] text-[13px] leading-relaxed text-[#4c6070]">{forbidden} Sign in as an admin or finance user to inspect the permanent trail.</p>
        </div>
      </div>
    );
  }

  const actions = Array.from(new Set((entries ?? []).map((e) => e.action))).sort();
  const shown = (entries ?? []).filter((e) => action === "all" || e.action === action);

  return (
    <div className="space-y-6">
      <Head onRefresh={load} />

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#b9502b]/20 bg-[#b9502b]/[0.05] px-4 py-3">
        <LockKeyhole size={15} className="text-[#a5461f]" />
        <p className="flex-1 text-[12.5px] leading-relaxed text-[#54697a]">
          Rows below are written by the service and cannot be edited or deleted — the database blocks any change. Each row also
          stores a fingerprint of the row before it, so even a bypassed block is caught.
        </p>
        <select value={action} onChange={(e) => setAction(e.target.value)} className="field !w-auto !py-2 !text-[12px]" aria-label="Filter by action">
          <option value="all">All actions ({entries?.length ?? 0})</option>
          {actions.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      {chain && (
        <div className={`flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 ${chain.ok ? "border-[#b9502b]/25 bg-[#b9502b]/[0.06]" : "border-[#aa4136]/35 bg-[#aa4136]/10"}`} role="status">
          {chain.ok ? <CheckCircle2 size={15} className="text-[#b9502b]" /> : <ShieldAlert size={15} className="text-[#aa4136]" />}
          <div className="flex-1 text-[12.5px] leading-relaxed">
            {chain.ok ? (
              <span className="text-[#1f6b57]">
                <span className="font-semibold">Hash chain verified</span> across all {chain.checked} audit events in your organisation.
              </span>
            ) : (
              <span className="text-[#8c3229]">
                <span className="font-semibold">Hash chain broken at event #{chain.brokenAt}</span> — a stored row no longer matches its hash. Escalate to the data protection officer.
              </span>
            )}
            <span className="ml-2 font-mono text-[10.5px] text-[#5b7080]" title={chain.head}>head {chain.head.slice(0, 16)}…</span>
          </div>
        </div>
      )}

      {error && <div className="rounded-2xl border border-[#aa4136]/30 bg-[#aa4136]/10 px-5 py-4 text-[13px] text-[#8c3229]">{error}</div>}

      <div className="card overflow-hidden p-0">
        <div className="scrollbar-thin overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-[12px]">
            <thead>
              <tr className="border-b border-[#152531]/8 bg-[#152531]/[0.02] text-[10px] uppercase tracking-[0.1em] text-[#5b7080]">
                <th className="px-5 py-3 font-medium">#</th>
                <th className="px-3 py-3 font-medium">When</th>
                <th className="px-3 py-3 font-medium">Actor</th>
                <th className="px-3 py-3 font-medium">Action</th>
                <th className="px-3 py-3 font-medium">Entity</th>
                <th className="px-3 py-3 font-medium">Meta</th>
                <th className="px-3 py-3 font-medium">Hash</th>
                <th className="px-5 py-3 font-medium">IP</th>
              </tr>
            </thead>
            <tbody>
              {entries === null &&
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-[#152531]/5"><td colSpan={8} className="px-5 py-4"><div className="shimmer h-5 rounded-md" /></td></tr>
                ))}
              {entries !== null && shown.length === 0 && (
                <tr><td colSpan={8} className="px-5 py-12 text-center text-[13px] text-[#4c6070]">No audit events for this filter yet.</td></tr>
              )}
              {shown.map((e) => (
                <tr key={e.id} className="border-b border-[#152531]/5 last:border-0 hover:bg-[#152531]/[0.02]">
                  <td className="px-5 py-3 align-top font-mono text-[10.5px] text-[#5c7181]">{e.id}</td>
                  <td className="whitespace-nowrap px-3 py-3 align-top font-mono text-[10.5px] text-[#4c6070]">
                    {new Date(e.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", second: "2-digit" })}
                  </td>
                  <td className="px-3 py-3 align-top text-[11.5px] text-[#3c5060]">{e.actor_email}</td>
                  <td className="px-3 py-3 align-top">
                    <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] ${toneFor(e.action)}`}>{e.action}</span>
                  </td>
                  <td className="px-3 py-3 align-top font-mono text-[10.5px] text-[#3c5060]">
                    {e.entity_type}{e.entity_id ? <span className="text-[#5c7181]"> · {String(e.entity_id).slice(0, 26)}</span> : null}
                  </td>
                  <td className="max-w-[220px] truncate px-3 py-3 align-top font-mono text-[10.5px] text-[#5b7080]" title={e.meta}>{e.meta === "{}" ? "—" : e.meta}</td>
                  <td className="whitespace-nowrap px-3 py-3 align-top font-mono text-[10.5px] text-[#a5461f]" title={e.hash}><span className="rounded bg-[#b9502b]/10 px-1.5 py-0.5">{String(e.hash || "").slice(0, 10)}…</span></td>
                  <td className="whitespace-nowrap px-5 py-3 align-top font-mono text-[10.5px] text-[#5b7080]">{e.ip || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Head({ onRefresh }: { onRefresh: () => void }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <div className="mono-label text-[#a5461f]">Governance</div>
        <h1 className="font-display mt-2 flex items-center gap-3 text-[38px] leading-none text-[#152531]">
          Audit log <Activity size={24} className="text-[#b9502b]" />
        </h1>
        <p className="mt-2 text-[13.5px] text-[#4c6070]">Who did what, when, from where — across sign-ins, case work, money and privacy actions.</p>
      </div>
      <button type="button" onClick={onRefresh} className="btn-ghost !py-2.5 !text-[12.5px]"><RefreshCw size={13} /> Refresh</button>
    </div>
  );
}
