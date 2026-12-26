"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  Globe2,
  HeartPulse,
  Home,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import {
  CARE_PATHWAYS,
  PATHWAY_STATUS_LABEL,
  type CarePathway,
} from "@/lib/care-pathways";

const ICONS = [HeartPulse, Home, Stethoscope, Sparkles];

function StatusChip({ pathway }: { pathway: CarePathway }) {
  const cls =
    pathway.status === "pilot_build"
      ? "status-chip status-pilot"
      : "status-chip status-future";
  return <span className={cls}>{PATHWAY_STATUS_LABEL[pathway.status]}</span>;
}

export default function CarePathwayExplorer() {
  const [active, setActive] = useState(0);
  const pathway = CARE_PATHWAYS[active];
  const panelId = `pathway-panel-${pathway.id}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      {/* selector */}
      <div className="flex flex-col gap-2.5" role="group" aria-label="Care pathways">
        {CARE_PATHWAYS.map((p, i) => {
          const on = i === active;
          const Icon = ICONS[i % ICONS.length];
          return (
            <button
              key={p.id}
              type="button"
              id={`pathway-tab-${p.id}`}
              aria-pressed={on}
              aria-controls={on ? panelId : undefined}
              onClick={() => setActive(i)}
              className={`choice-glass flex items-start gap-4 rounded-2xl px-4 py-4 text-left sm:px-5 ${
                on ? "is-active" : ""
              }`}
            >
              <span
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border ${
                  on
                    ? "border-[#0e6b66]/25 bg-[#0e6b66]/10 text-[#0e6b66]"
                    : "border-[#152531]/10 bg-[#f7fbfd]/70 text-[#5c7181]"
                }`}
              >
                <Icon size={18} strokeWidth={1.8} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className={`font-mono text-[10px] uppercase tracking-[0.14em] ${on ? "text-[#0e6b66]" : "text-[#5c7181]"}`}>
                    {p.kicker}
                  </span>
                  {p.status === "gated" && <span className="status-chip status-future">Gated</span>}
                </span>
                <span className="mt-1 block font-display text-[27px] leading-[1.02] text-[#152531]">
                  {p.name}
                </span>
                <span className="mt-1.5 block text-[12.5px] leading-[1.6] text-[#4c6070]">
                  {p.status === "pilot_build" ? "In the pilot build" : "Future module — opens only after gates pass"}
                </span>
              </span>
            </button>
          );
        })}

        <div className="mt-2 flex items-start gap-2.5 rounded-2xl border border-[#0e6b66]/20 bg-[#0e6b66]/[0.05] px-4 py-3.5">
          <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#0e6b66]" aria-hidden />
          <p className="text-[11.5px] leading-relaxed text-[#3c5060]">
            Statuses are part of the product. Nothing is described as live until partner agreements, clinical protocols and
            safeguards are approved. This prototype shows the pathway design, not a live clinical service.
          </p>
        </div>
      </div>

      {/* detail */}
      <div
        id={panelId}
        role="region"
        aria-labelledby={`pathway-tab-${pathway.id}`}
        className="glass-strong rounded-[28px] p-6 sm:p-8"
        aria-live="polite"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="mono-label text-[#0e6b66]">{pathway.kicker}</span>
          <StatusChip pathway={pathway} />
        </div>
        <h3 className="font-display mt-4 text-[34px] leading-[1.02] text-[#152531]">{pathway.name}</h3>
        <p className="mt-3 text-[14px] leading-[1.72] text-[#3c5060]">{pathway.summary}</p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#152531]/10 bg-[#f7fbfd]/80 p-4">
            <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#0b2545]">
              <Globe2 size={14} className="text-[#0b5d7a]" aria-hidden /> Online-first
            </div>
            <p className="mt-1.5 text-[12px] leading-[1.65] text-[#4c6070]">{pathway.onlineFirst}</p>
          </div>
          <div className="rounded-2xl border border-[#152531]/10 bg-[#f7fbfd]/80 p-4">
            <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#0b2545]">
              <Stethoscope size={14} className="text-[#0e6b66]" aria-hidden /> In-country when hands-on care adds value
            </div>
            <p className="mt-1.5 text-[12px] leading-[1.65] text-[#4c6070]">{pathway.inCountry}</p>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#8a5a00]/20 bg-[#8a5a00]/[0.06] px-4 py-3">
          <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#8a5a00]" aria-hidden />
          <p className="text-[12px] leading-relaxed text-[#5f4a17]">
            <b className="font-semibold">Open gate.</b> {pathway.gate}
          </p>
        </div>

        <ol className="mt-7 space-y-0">
          {pathway.steps.map((s, i) => (
            <li key={s.title} className="relative flex gap-4 border-t border-[#152531]/[0.08] py-4 first:border-t-0 first:pt-0">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[#0e6b66]/25 bg-[#0e6b66]/[0.08] font-mono text-[10.5px] font-medium text-[#0e6b66]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                  <h4 className="text-[13.5px] font-semibold text-[#152531]">{s.title}</h4>
                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5c7181]">{s.owner}</span>
                </div>
                <p className="mt-1 text-[12.5px] leading-[1.65] text-[#4c6070]">{s.detail}</p>
              </div>
            </li>
          ))}
        </ol>

        <p className="mt-5 flex items-start gap-2 rounded-xl border border-[#152531]/10 bg-[#152531]/[0.03] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-[#5c7181]">
          <Check size={13} className="mt-0.5 shrink-0 text-[#0e6b66]" aria-hidden />
          Every stage change, consent version and handoff is written to an append-only timeline. Clinical content is never
          invented by the platform or by a coordinator.
        </p>
      </div>
    </div>
  );
}
