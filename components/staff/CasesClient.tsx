"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { STAGES, getProcedure } from "@/lib/catalog";

const usd = (n: number) => `$${Math.round(Number(n)).toLocaleString("en-US")}`;

const STAGE_TONE: Record<string, string> = {
  enquiry: "border-[#a0661a]/30 bg-[#a0661a]/10 text-[#a0661a]",
  quote_shared: "border-[#a5461f]/30 bg-[#a5461f]/10 text-[#a5461f]",
  docs_review: "border-[#a97a3a]/30 bg-[#a97a3a]/10 text-[#855c24]",
  visa_travel: "border-[#7c7a4a]/30 bg-[#7c7a4a]/10 text-[#5f6238]",
  admission: "border-[#aa4136]/30 bg-[#aa4136]/10 text-[#8c3229]",
  discharge: "border-[#b9502b]/35 bg-[#b9502b]/12 text-[#a5461f]",
  follow_up: "border-[#3a2c22]/15 bg-[#3a2c22]/[0.05] text-[#5a493b]",
};

export default function CasesClient() {
  const [cases, setCases] = useState<any[] | null>(null);
  const [stage, setStage] = useState("all");
  const [q, setQ] = useState("");
  const [loadedFor, setLoadedFor] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      setError(null);
      try {
        const params = new URLSearchParams({ stage, q });
        const res = await fetch(`/api/staff/cases?${params.toString()}`, { cache: "no-store" });
        const j = await res.json();
        if (cancelled) return;
        if (!res.ok || !j.ok) {
          setError(j?.error?.message ?? "Unable to load cases");
          return;
        }
        setCases(j.data.cases);
        setLoadedFor(`${stage}:${q}`);
      } catch {
        if (!cancelled) setError("Network error while loading cases.");
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [stage, q]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: cases?.length ?? 0 };
    for (const c of cases ?? []) map[c.stage] = (map[c.stage] ?? 0) + 1;
    return map;
  }, [cases]);

  const loading = cases === null || loadedFor !== `${stage}:${q}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mono-label text-[#a5461f]">Case hub · S1</div>
          <h1 className="font-display mt-2 text-[38px] leading-none text-[#2b211a]">Cases</h1>
          <p className="mt-2 text-[13.5px] text-[#6f5d4c]">Every case here belongs to your organisation. Other organisations&apos; cases never appear.</p>
        </div>
        <div className="relative w-full sm:w-[300px]">
          <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7f6c58]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, ref or hospital…"
            aria-label="Search cases"
            className="field !pl-10"
          />
        </div>
      </div>

      <div className="scrollbar-thin flex gap-2 overflow-x-auto pb-1">
        {[{ id: "all", label: "All" }, ...STAGES.map((s) => ({ id: s.id, label: s.label }))].map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStage(s.id)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${
              stage === s.id ? "border-[#b9502b]/60 bg-[#b9502b]/15 text-[#2b211a]" : "border-[#3a2c22]/10 bg-[#3a2c22]/[0.02] text-[#6f5d4c] hover:border-[#3a2c22]/25"
            }`}
          >
            {s.label}
            {stage === "all" && s.id !== "all" && counts[s.id] ? <span className="ml-1.5 font-mono text-[10.5px] text-[#7f6c58]">{counts[s.id]}</span> : null}
          </button>
        ))}
      </div>

      {error && <div className="rounded-2xl border border-[#aa4136]/30 bg-[#aa4136]/10 px-5 py-4 text-[13px] text-[#8c3229]">{error}</div>}

      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead>
              <tr className="border-b border-[#3a2c22]/8 bg-[#3a2c22]/[0.02] text-[10.5px] uppercase tracking-[0.1em] text-[#7f6c58]">
                <th className="px-5 py-3 font-medium">Case</th>
                <th className="px-3 py-3 font-medium">Patient</th>
                <th className="px-3 py-3 font-medium">Corridor / procedure</th>
                <th className="px-3 py-3 font-medium">Stage</th>
                <th className="px-3 py-3 font-medium">Coordinator</th>
                <th className="px-3 py-3 text-right font-medium">Quote</th>
                <th className="px-5 py-3 text-right font-medium">Updated</th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                (cases ?? Array.from({ length: 6 })).map((_, i) => (
                  <tr key={`sk-${i}`} className="border-b border-[#3a2c22]/5">
                    <td colSpan={7} className="px-5 py-4"><div className="shimmer h-5 rounded-md" /></td>
                  </tr>
                ))}
              {!loading && cases && cases.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center">
                    <SlidersHorizontal size={20} className="mx-auto text-[#8d7a65]" />
                    <div className="mt-2 text-[13.5px] text-[#5a493b]">No cases match this filter.</div>
                  </td>
                </tr>
              )}
              {!loading &&
                cases?.map((c) => (
                  <tr key={c.id} className="border-b border-[#3a2c22]/5 transition-colors last:border-0 hover:bg-[#3a2c22]/[0.03]">
                    <td className="px-5 py-3.5 align-top">
                      <Link href={`/staff/cases/${c.ref}`} className="font-mono text-[12px] text-[#a5461f] hover:underline">{c.ref}</Link>
                      {c.priority === "high" && <span className="ml-2 rounded-full bg-[#aa4136]/15 px-2 py-0.5 text-[10px] font-semibold text-[#8c3229]">High</span>}
                      <div className="mt-1 font-mono text-[10.5px] text-[#8d7a65]">{new Date(c.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</div>
                    </td>
                    <td className="px-3 py-3.5 align-top">
                      <div className="text-[13px] font-medium text-[#2b211a]">{c.patient_name}</div>
                      <div className="text-[11px] text-[#7f6c58]">{c.nationality}</div>
                    </td>
                    <td className="px-3 py-3.5 align-top">
                      <div className="text-[12.5px] text-[#33281f]">{c.corridor}</div>
                      <div className="text-[11px] text-[#7f6c58]">{getProcedure(c.procedure_id)?.shortName ?? c.procedure_id} · {c.hospital_name}</div>
                    </td>
                    <td className="px-3 py-3.5 align-top">
                      <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium ${STAGE_TONE[c.stage] ?? "border-[#3a2c22]/10 text-[#5a493b]"}`}>
                        {STAGES.find((s) => s.id === c.stage)?.label ?? c.stage}
                      </span>
                      {Number(c.review_docs) > 0 && <div className="mt-1.5 text-[10.5px] text-[#a0661a]">{c.review_docs} doc in review</div>}
                      {Number(c.pending_docs) > 0 && <div className="mt-0.5 text-[10.5px] text-[#7f6c58]">{c.pending_docs} pending</div>}
                    </td>
                    <td className="px-3 py-3.5 align-top text-[12.5px] text-[#5a493b]">{c.coordinator}</td>
                    <td className="px-3 py-3.5 align-top text-right font-mono text-[12.5px] text-[#2b211a]">{usd(c.total_usd)}</td>
                    <td className="px-5 py-3.5 align-top text-right text-[11.5px] text-[#7f6c58]">
                      {new Date(c.updated_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-[11.5px] text-[#8d7a65]">
        Showing {loading ? "…" : cases?.length ?? 0} case{cases?.length === 1 ? "" : "s"}. High-priority cases are pinned first.
      </p>
    </div>
  );
}
