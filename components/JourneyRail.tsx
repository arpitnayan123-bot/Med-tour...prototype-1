"use client";

import { useState } from "react";
import { STAGES } from "@/lib/catalog-public";

const DETAIL: Record<string, { patient: string; nexura: string; hospital: string; audited: string; slice: string }> = {
  enquiry: {
    patient: "Shares the diagnosis, reports and preferred hospital in a 2-minute form — or a coordinator does it on WhatsApp.",
    nexura: "Opens the care file, records consent, assigns a named coordinator and acknowledges your request.",
    hospital: "Not yet involved. Nothing is sent until the patient consents.",
    audited: "Request received · consent recorded",
    slice: "S1 · Care file",
  },
  quote_shared: {
    patient: "Reviews one itemised quote: hospital charges, the Nexura coordination fee, travel, visa, taxes and other applicable charges.",
    nexura: "Prepares the itemised quote from verified provider information. No payment is taken until a final quote is confirmed.",
    hospital: "Confirms availability, clinical scope and the appointment.",
    audited: "Quote shared",
    slice: "S2 · Quote",
  },
  docs_review: {
    patient: "Uploads reports and passport bio page once; sees exactly which documents are pending, verified or rejected.",
    nexura: "Checks each upload, explains anything that needs fixing and shares a structured summary with the hospital.",
    hospital: "Reviews the file and returns a second opinion or confirms the clinical plan.",
    audited: "Documents received · reviewed",
    slice: "S3 · Documents",
  },
  visa_travel: {
    patient: "Gets a dated visa checklist, flights, stay near the hospital, airport pickup and companion support.",
    nexura: "Checks the visa rules against your file, plans travel and stay, and tracks every step on one timeline.",
    hospital: "Confirms the appointment date and admission instructions.",
    audited: "Visa file checked · travel planned",
    slice: "S4 · Travel",
  },
  admission: {
    patient: "Lands, is picked up, meets the care team and is admitted. The family stays in vetted accommodation nearby.",
    nexura: "Hands over to the hospital desk with a complete brief and monitors your milestones.",
    hospital: "Admits the patient, performs the procedure and updates the plan.",
    audited: "Admission recorded",
    slice: "S5 · Treatment",
  },
  discharge: {
    patient: "Receives the discharge summary, medicines, fit-to-fly certificate and a reconciled final invoice.",
    nexura: "Checks the final hospital invoice against your quote; your coordinator handles any refund request or decision.",
    hospital: "Issues discharge documents and the fit-to-fly clearance.",
    audited: "Discharge recorded",
    slice: "S6 · Discharge",
  },
  follow_up: {
    patient: "Gets tele-follow-up check-ins after you fly home and a single place to request records or erasure.",
    nexura: "Closes the case and keeps required records securely for as long as the law requires.",
    hospital: "Joins the tele-follow-up call if clinically required.",
    audited: "Follow-up completed · case closed",
    slice: "S7 · Follow-up",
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
              className={`choice-glass group flex w-full items-center gap-4 rounded-2xl px-4 py-3.5 text-left sm:px-5 ${
                on ? "is-active" : ""
              }`}
            >
              <span
                className={`w-7 font-display text-[22px] leading-none transition-colors ${
                  on ? "text-[#b9502b]" : "text-[#687d8d]"
                }`}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="flex-1">
                <span className={`block font-display text-[25px] leading-none transition-colors ${on ? "text-[#152531]" : "text-[#3c5060]"}`}>
                  {s.patientLabel}
                </span>
                <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#5c7181]">{DETAIL[s.id].slice}</span>
              </span>
              <span
                className={`h-2 w-2 rounded-full transition-colors ${on ? "bg-[#b9502b]" : "bg-[#152531]/15 group-hover:bg-[#152531]/30"}`}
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
          <span className="mono-label !text-[9.5px] text-[#5c7181]">{d.slice}</span>
        </div>
        <h3 className="font-display mt-6 text-[36px] leading-[1.02] text-[#152531]">{stage.patientLabel}</h3>
        <p className="mt-3 text-[14.5px] leading-relaxed text-[#3c5060]">{stage.hint}</p>

        <dl className="mt-7 space-y-4">
          {[
            ["Patient sees", d.patient],
            ["Nexura does", d.nexura],
            ["Hospital does", d.hospital],
          ].map(([k, v]) => (
            <div key={k} className="grid grid-cols-[96px_1fr] gap-4 border-t border-[#152531]/10 pt-4">
              <dt className="mono-label pt-0.5 !text-[9.5px] text-[#5c7181]">{k}</dt>
              <dd className="text-[13.5px] leading-relaxed text-[#2a3d4b]">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-7 flex flex-wrap items-center gap-2.5 rounded-xl border border-[#96580f]/25 bg-[#96580f]/[0.07] px-3.5 py-3">
          <span className="mono-label !text-[9.5px] text-[#96580f]">Logged</span>
          <span className="font-mono text-[11.5px] text-[#6b4a1c]">{d.audited}</span>
        </div>
      </div>
    </div>
  );
}
