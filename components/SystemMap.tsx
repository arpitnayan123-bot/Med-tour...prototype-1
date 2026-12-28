"use client";

import { useState } from "react";
import { FileText, MessagesSquare, Plane, ShieldCheck, Stethoscope } from "lucide-react";

const STEPS = [
  { id: "01", name: "Your care file", icon: FileText, body: "One private file holds your reports, quotes, consent records and care-team messages." },
  { id: "02", name: "Clinical review", icon: Stethoscope, body: "A hospital and licensed clinician review your records and confirm whether the planned care is appropriate." },
  { id: "03", name: "Clear quote", icon: Plane, body: "Your itemised quote sets out hospital charges, coordination, travel and stay, visa filing and applicable taxes." },
  { id: "04", name: "Coordination", icon: MessagesSquare, body: "Your named coordinator helps with documents, visa filing, travel planning and follow-up dates." },
  { id: "05", name: "Private & controlled", icon: ShieldCheck, body: "Access is role-based, consent is recorded and can be withdrawn, and changes are logged." },
];

export default function SystemMap() {
  const [active, setActive] = useState(0);
  const s = STEPS[active];
  const Icon = s.icon;

  return (
    <div className="grid gap-6 lg:grid-cols-[0.94fr_1.06fr]">
      <div className="flex flex-col gap-1.5">
        {STEPS.map((x, i) => {
          const on = i === active;
          return (
            <button
              key={x.id}
              type="button"
              onClick={() => setActive(i)}
              aria-pressed={on}
              className={`choice-glass flex items-center gap-4 rounded-2xl px-4 py-4 text-left ${on ? "is-active" : ""}`}
            >
              <span className={`font-mono text-[10px] tracking-[0.12em] ${on ? "text-[#a5461f]" : "text-[#5c7181]"}`}>{x.id}</span>
              <span className={`font-display text-[25px] leading-none ${on ? "text-[#152531]" : "text-[#3c5060]"}`}>{x.name}</span>
            </button>
          );
        })}
      </div>
      <div className="glass-strong rounded-[28px] p-6 sm:p-8">
        <span className="grid h-11 w-11 place-items-center rounded-2xl border border-[#b9502b]/25 bg-[#b9502b]/10 text-[#a5461f]">
          <Icon size={18} strokeWidth={1.8} aria-hidden />
        </span>
        <h3 className="font-display mt-4 text-[32px] leading-[1.04] text-[#152531]">{s.name}</h3>
        <p className="mt-3 text-[13.5px] leading-[1.72] text-[#3c5060]">{s.body}</p>
      </div>
    </div>
  );
}
