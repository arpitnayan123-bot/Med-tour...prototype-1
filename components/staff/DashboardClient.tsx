"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, CheckCircle2, CircleDollarSign, FileCheck2, ListChecks, RefreshCw, Target, Users } from "lucide-react";

const usd = (n: number) => `$${Math.round(Number(n)).toLocaleString("en-US")}`;

type Overview = {
  total: number;
  active: number;
  pipelineValue: number;
  contribution: number;
  avgQuote: number;
  pendingDocs: number;
  byStage: { id: string; label: string; count: number }[];
  docsToReview: any[];
  recentEvents: any[];
  cases: any[];
  money: { totals: { debits: number; credits: number; entries: number; balanced: boolean }; revenue: { platform: number; commission: number } };
  user: { name: string; role: string };
};

function stageIndex(stage: string, byStage: { id: string }[]) {
  return byStage.findIndex((s) => s.id === stage);
}

export default function DashboardClient() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyDoc, setBusyDoc] = useState<number | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch("/api/staff/overview", { cache: "no-store" });
      const j = await res.json();
      if (!res.ok || !j.ok) {
        setError(j?.error?.message ?? "Unable to load overview");
        return;
      }
      setData(j.data);
    } catch {
      setError("Network error while loading the overview.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function verifyDoc(id: number) {
    setBusyDoc(id);
    await fetch(`/api/staff/documents/${id}/verify`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    await load();
    setBusyDoc(null);
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-[#aa4136]/30 bg-[#aa4136]/10 px-5 py-4 text-[13.5px] text-[#8c3229]">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-5">
        <div className="shimmer h-16 rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="shimmer h-28 rounded-2xl" />)}
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="shimmer h-80 rounded-2xl" />
          <div className="shimmer h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  const maxStage = Math.max(1, ...data.byStage.map((s) => s.count));
  const acceptedIdx = 2; // docs_review and beyond = clinically accepted pipeline
  const enquiries = data.total;
  const quotes = data.cases.filter((c) => stageIndex(c.stage, data.byStage) >= 1).length;
  const accepted = data.cases.filter((c) => stageIndex(c.stage, data.byStage) >= acceptedIdx).length;
  const gates = [
    { label: "Enquiries", now: enquiries, target: 25 },
    { label: "Quotes shared", now: quotes, target: 12 },
    { label: "Accepted cases", now: accepted, target: 8 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mono-label text-[#a5461f]">Pilot operations · {data.user.role}</div>
          <h1 className="font-display mt-2 text-[38px] leading-none text-[#2b211a]">Overview</h1>
          <p className="mt-2 text-[13.5px] text-[#6f5d4c]">
            Good to see you, {data.user.name.split(" ")[0]}. Here is the corridor at a glance.
          </p>
        </div>
        <button type="button" onClick={load} className="btn-ghost !py-2.5 !text-[12.5px]">
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: Users, label: "Active cases", value: String(data.active), sub: `${data.total} total in the pilot` },
          { icon: CircleDollarSign, label: "Pipeline value", value: usd(data.pipelineValue), sub: `Avg quote ${usd(data.avgQuote)}` },
          { icon: Target, label: "Booked contribution", value: usd(data.contribution), sub: `Revenue ${usd(data.money.revenue.platform + data.money.revenue.commission)} recognised in ledger` },
          { icon: FileCheck2, label: "Documents to review", value: String(data.docsToReview.length), sub: `${data.pendingDocs} still awaited from patients` },
        ].map((k) => (
          <div key={k.label} className="card p-5">
            <div className="flex items-center justify-between">
              <span className="mono-label text-[#7f6c58]">{k.label}</span>
              <k.icon size={16} className="text-[#a5461f]" />
            </div>
            <div className="font-display mt-4 text-[38px] leading-none text-[#2b211a]">{k.value}</div>
            <div className="mt-2 text-[11.5px] leading-relaxed text-[#6f5d4c]">{k.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        {/* pipeline */}
        <section className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[15.5px] font-semibold text-[#2b211a]">Pipeline by stage</h2>
            <span className="mono-label text-[#7f6c58]">7 stages · one file</span>
          </div>
          <div className="mt-5 space-y-3">
            {data.byStage.map((s, i) => (
              <div key={s.id} className="grid grid-cols-[104px_1fr_26px] items-center gap-3">
                <span className="truncate text-[12.5px] text-[#5a493b]">{s.label}</span>
                <div className="h-2.5 overflow-hidden rounded-full bg-[#3a2c22]/[0.05]">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${(s.count / maxStage) * 100}%`,
                      background: i === 0 ? "#a0661a" : i >= 5 ? "#a5461f" : "#b9502b",
                      opacity: s.count === 0 ? 0.2 : 0.55 + (i / 6) * 0.45,
                    }}
                  />
                </div>
                <span className="text-right font-mono text-[12px] text-[#33281f]">{s.count}</span>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-2xl border border-[#b9502b]/20 bg-[#b9502b]/[0.05] p-4">
            <div className="flex items-center justify-between">
              <span className="mono-label text-[#a5461f]">Gate G1 · week 4 targets</span>
              <span className="font-mono text-[10.5px] text-[#7f6c58]">illustrative · demo data</span>
            </div>
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              {gates.map((g) => (
                <div key={g.label}>
                  <div className="flex items-baseline justify-between">
                    <span className="text-[12px] text-[#5e4c3d]">{g.label}</span>
                    <span className="font-mono text-[11.5px] text-[#2b211a]">{g.now}<span className="text-[#8d7a65]">/{g.target}</span></span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#3a2c22]/8">
                    <div className="h-full rounded-full bg-[#b9502b]" style={{ width: `${Math.min(100, (g.now / g.target) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* docs to review */}
        <section className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[15.5px] font-semibold text-[#2b211a]">Documents to review</h2>
            <span className="chip !text-[11px]">{data.docsToReview.length} waiting</span>
          </div>
          {data.docsToReview.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-[#3a2c22]/10 px-4 py-8 text-center">
              <CheckCircle2 size={22} className="mx-auto text-[#b9502b]" />
              <div className="mt-2 text-[13px] text-[#5a493b]">Queue is clear.</div>
            </div>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {data.docsToReview.map((d) => (
                <li key={d.id} className="flex items-center gap-3 rounded-2xl border border-[#3a2c22]/8 bg-[#3a2c22]/[0.02] px-3.5 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium text-[#2b211a]">{d.name}</div>
                    <Link href={`/staff/cases/${d.ref}`} className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-[#a5461f] hover:underline">
                      {d.ref} · {d.patient_name} <ArrowUpRight size={11} />
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={() => verifyDoc(d.id)}
                    disabled={busyDoc !== null}
                    className="rounded-full border border-[#b9502b]/40 bg-[#b9502b]/10 px-3 py-1.5 text-[11.5px] font-semibold text-[#a5461f] transition-colors hover:bg-[#b9502b]/20 disabled:opacity-50"
                  >
                    {busyDoc === d.id ? "Verifying…" : "Verify"}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex items-center justify-between rounded-xl bg-[#3a2c22]/[0.035] px-3.5 py-2.5 text-[11.5px] text-[#6f5d4c]">
            <span>Ledger integrity</span>
            <span className={`font-mono ${data.money.totals.balanced ? "text-[#a5461f]" : "text-[#a0661a]"}`}>
              {data.money.totals.balanced ? "debits = credits ✓" : "check entries"} · {data.money.totals.entries} entries
            </span>
          </div>
        </section>
      </div>

      {/* recent activity + recent cases */}
      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="card p-6">
          <h2 className="text-[15.5px] font-semibold text-[#2b211a]">Recent activity</h2>
          <ol className="mt-4 space-y-0">
            {data.recentEvents.slice(0, 7).map((e, i, arr) => (
              <li key={e.id} className="relative flex gap-3.5 pb-4 last:pb-0">
                {i < arr.length - 1 && <span className="absolute left-[4px] top-3 h-full w-px bg-[#3a2c22]/10" />}
                <span className={`relative mt-1.5 h-[9px] w-[9px] shrink-0 rounded-full ${i === 0 ? "bg-[#b9502b]" : "bg-[#3a2c22]/20"}`} />
                <div className="min-w-0 flex-1">
                  <div className="text-[12.5px] text-[#33281f]">
                    <Link href={`/staff/cases/${e.ref}`} className="font-mono text-[11px] text-[#a5461f] hover:underline">{e.ref}</Link>
                    <span className="mx-1.5 text-[#9b8872]">·</span>
                    {e.title}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#7f6c58]">{e.actor} · {new Date(e.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</div>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="card overflow-hidden p-0">
          <div className="flex items-center justify-between px-6 py-5">
            <h2 className="text-[15.5px] font-semibold text-[#2b211a]">Priority cases</h2>
            <Link href="/staff/cases" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#a5461f] hover:underline">
              <ListChecks size={13} /> All cases
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-y border-[#3a2c22]/8 bg-[#3a2c22]/[0.02] text-[10.5px] uppercase tracking-[0.1em] text-[#7f6c58]">
                  <th className="px-6 py-2.5 font-medium">Case</th>
                  <th className="px-3 py-2.5 font-medium">Patient</th>
                  <th className="px-3 py-2.5 font-medium">Stage</th>
                  <th className="px-6 py-2.5 text-right font-medium">Quote</th>
                </tr>
              </thead>
              <tbody>
                {data.cases.slice(0, 7).map((c) => (
                  <tr key={c.id} className="border-b border-[#3a2c22]/5 last:border-0 hover:bg-[#3a2c22]/[0.025]">
                    <td className="px-6 py-3 font-mono text-[11.5px] text-[#a5461f]">
                      <Link href={`/staff/cases/${c.ref}`} className="hover:underline">{c.ref}</Link>
                    </td>
                    <td className="px-3 py-3">
                      <div className="text-[13px] font-medium text-[#2b211a]">{c.patient_name}</div>
                      <div className="text-[11px] text-[#7f6c58]">{c.hospital_name}</div>
                    </td>
                    <td className="px-3 py-3">
                      <span className="rounded-full border border-[#3a2c22]/10 bg-[#3a2c22]/[0.03] px-2.5 py-1 text-[11px] text-[#5a493b]">
                        {data.byStage.find((s) => s.id === c.stage)?.label ?? c.stage}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right font-mono text-[12px] text-[#2b211a]">{usd(c.total_usd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
