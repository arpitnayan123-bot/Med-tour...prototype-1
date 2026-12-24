"use client";

import { useState } from "react";
import { STAGES } from "@/lib/catalog";

const DETAIL: Record<string, { patient: string; nexura: string; hospital: string; audited: string; slice: string }> = {
  enquiry: {
    patient: "Shares the diagnosis, reports and preferred hospital in a 2-minute form — or a coordinator does it on WhatsApp.",
    nexura: "Opens the case file, records consent, assigns a named coordinator and starts the clock on a 48-hour response.",
    hospital: "Not yet involved. Nothing is sent until the patient consents.",
    audited: "case created · consent recorded",
    slice: "S1 · Case hub",
  },
  quote_shared: {
    patient: "Reviews one itemised quote: hospital package, 10% Nexura fee, travel, visa, currency reserve capped at 1.5%.",
    nexura: "Builds the quote from published package prices. A refundable $500 hold is authorised through a licensed payment partner.",
    hospital: "Confirms availability and the named surgeon; package letter is issued for the visa file.",
    audited: "quote issued · hold authorised",
    slice: "S2 · Quote engine",
  },
  docs_review: {
    patient: "Uploads reports and passport bio page once; sees exactly which documents are pending, verified or rejected.",
    nexura: "Text is extracted from uploads, a person approves every extract and translation, and the hospital gets a structured clinical summary.",
    hospital: "Reviews the file and returns a second opinion or confirms the clinical plan.",
    audited: "document uploaded · document verified",
    slice: "S4 · Comms & docs",
  },
  visa_travel: {
    patient: "Gets a dated visa checklist (e-Medical, 1 year, multiple entry), flights, hotel near the hospital, pickup and companion visas.",
    nexura: "Checks the visa rules against the file, books travel at cost plus 6%, and tracks every leg on one timeline.",
    hospital: "Confirms the appointment date and admission instructions.",
    audited: "visa checked · travel booked",
    slice: "S5 · Corridor ops",
  },
  admission: {
    patient: "Lands, is picked up, meets the care team and is admitted. The family stays in vetted accommodation nearby.",
    nexura: "Hands over to the hospital desk with a complete brief; monitors milestones and balance payment.",
    hospital: "Admits the patient, performs the procedure and updates the plan.",
    audited: "stage advanced · balance settled",
    slice: "S1 + S3",
  },
  discharge: {
    patient: "Receives the discharge summary, medicines, fit-to-fly certificate and a reconciled final invoice. Unused currency reserve is refunded.",
    nexura: "Reconciles the final hospital bill against the quote; any refund runs through the fixed four-step approval order.",
    hospital: "Issues discharge documents and the fit-to-fly clearance.",
    audited: "discharge recorded · refund settled",
    slice: "S3 · Money rail",
  },
  follow_up: {
    patient: "Gets tele-follow-up check-ins at 2, 6 and 12 weeks and a single place to request records or erasure.",
    nexura: "Closes the case, measures satisfaction and contribution, and keeps the ledger and audit trail for statutory retention.",
    hospital: "Joins the tele-follow-up call if clinically required.",
    audited: "follow-up completed · case closed",
    slice: "S5 · Dashboard",
  },
};

export default function JourneyRail() {
  const [active, setActive] = useState(2);
  const stage = STAGES[active];
  const d = DETAIL[stage.id];

  return (
    <div className="grid gap-6 lg:grid-cols-[1.02fr_0.98fr]">
      <div className="flex flex-col gap-1.5">
        {STAGES.map((s, i) => {
          const on = i === active;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
              aria-pressed={on}
              className={`group flex w-full items-center gap-4 rounded-2xl border px-4 py-3.5 text-left transition-all duration-300 sm:px-5 ${
                on
                  ? "border-[#b9502b]/30 bg-[#fbf7ee] shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_18px_36px_-28px_rgba(74,46,24,0.45)]"
                  : "border-transparent hover:border-[#3a2c22]/12 hover:bg-[#fbf7ee]/55"
              }`}
            >
              <span
                className={`w-7 font-display text-[22px] leading-none transition-colors ${
                  on ? "text-[#b9502b]" : "text-[#a08c76]"
                }`}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="flex-1">
                <span className={`block font-display text-[25px] leading-none transition-colors ${on ? "text-[#2b211a]" : "text-[#5a493b]"}`}>
                  {s.patientLabel}
                </span>
                <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#8d7a65]">{DETAIL[s.id].slice}</span>
              </span>
              <span
                className={`h-2 w-2 rounded-full transition-colors ${on ? "bg-[#b9502b]" : "bg-[#3a2c22]/15 group-hover:bg-[#3a2c22]/30"}`}
              />
            </button>
          );
        })}
      </div>

      <div className="glass-strong rounded-[28px] p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <span className="chip !border-[#b9502b]/25 !bg-[#b9502b]/[0.07] !text-[#a5461f]">
            <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#b9502b]" /> Stage {active + 1} of 7
          </span>
          <span className="mono-label !text-[9.5px] text-[#8d7a65]">{d.slice}</span>
        </div>
        <h3 className="font-display mt-6 text-[36px] leading-[1.02] text-[#2b211a]">{stage.patientLabel}</h3>
        <p className="mt-3 text-[14.5px] leading-relaxed text-[#5a493b]">{stage.hint}</p>

        <dl className="mt-7 space-y-4">
          {[
            ["Patient sees", d.patient],
            ["Nexura does", d.nexura],
            ["Hospital does", d.hospital],
          ].map(([k, v]) => (
            <div key={k} className="grid grid-cols-[96px_1fr] gap-4 border-t border-[#3a2c22]/10 pt-4">
              <dt className="mono-label pt-0.5 !text-[9.5px] text-[#8d7a65]">{k}</dt>
              <dd className="text-[13.5px] leading-relaxed text-[#46372b]">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-7 flex flex-wrap items-center gap-2.5 rounded-xl border border-[#a0661a]/25 bg-[#a0661a]/[0.07] px-3.5 py-3">
          <span className="mono-label !text-[9.5px] text-[#a0661a]">Logged</span>
          <span className="font-mono text-[11.5px] text-[#6d4b20]">{d.audited}</span>
        </div>
      </div>
    </div>
  );
}
