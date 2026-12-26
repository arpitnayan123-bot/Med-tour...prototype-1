"use client";

import { useState } from "react";
import { Check, ShieldCheck, FileText, Wallet, MessagesSquare, Compass } from "lucide-react";

const SLICES = [
  {
    id: "S1",
    name: "Case hub",
    icon: FileText,
    tagline: "One file per patient, from first message to follow-up",
    points: ["One case file across seven stages", "Versioned consent and role-based access", "Permanent timeline and audit trail", "Document vault with verify or send-back"],
    live: "Staff console · case list · case detail · a demo booking creates a real case",
  },
  {
    id: "S2",
    name: "Quote engine",
    icon: Compass,
    tagline: "Itemised, versioned and reproducible to the cent",
    points: ["10% platform fee on the hospital tariff", "10% hospital commission disclosed, never added", "Currency reserve capped at 1.5%, unused refunded", "Recalculated on the server at every booking"],
    live: "Live quote API · 6 corridors × 4 procedures × 4 hospitals",
  },
  {
    id: "S3",
    name: "Money rail",
    icon: Wallet,
    tagline: "Patient funds stay with a licensed payment partner",
    points: ["Refundable $500 hold via a licensed partner (demo)", "Permanent ledger with balanced debits and credits", "Refunds in one fixed order: requested → finance review → approved → sent to bank → settled", "Finance console with reconciliation view"],
    live: "Demo payments · ledger · refund steps · finance console",
  },
  {
    id: "S4",
    name: "Comms & docs",
    icon: MessagesSquare,
    tagline: "No coordinator works from a personal inbox",
    points: ["Document checklist with patient upload", "A person checks every extract and translation", "Templated notices; no clinical advice by AI", "Consent, record copy and erasure requests"],
    live: "Patient portal uploads · document checks · record copy & erasure",
  },
  {
    id: "S5",
    name: "Corridor ops",
    icon: ShieldCheck,
    tagline: "Rules that change by country, versioned by date",
    points: ["Visa rules v2: e-Medical, 1 year, multiple entry", "Travel tiers, companion handling, airport pickup", "Pilot dashboard with five blocks", "Admin: roles, audit export, visa rules"],
    live: "Corridor explorer · visa checklist · operations dashboard",
  },
];

const LAYERS = [
  { label: "Interface", value: "Next.js · TypeScript · Tailwind · live Three.js corridor map", tone: "#b9502b" },
  { label: "App rules", value: "Quote engine · refund steps · consent · hospital isolation · rate limiting · input validation", tone: "#96580f" },
  { label: "Security", value: "Protected history · tamper-evident audit trail · hashed passwords & signed sessions · licensed payment partner (demo)", tone: "#2f6b58" },
];

export default function SystemMap() {
  const [active, setActive] = useState(0);
  const s = SLICES[active];
  const Icon = s.icon;

  return (
    <div className="grid gap-6 lg:grid-cols-[0.94fr_1.06fr]">
      <div className="flex flex-col gap-1.5">
        {SLICES.map((x, i) => {
          const on = i === active;
          return (
            <button
              key={x.id}
              type="button"
              onClick={() => setActive(i)}
              aria-pressed={on}
              className={`choice-glass flex items-center gap-4 rounded-2xl px-4 py-4 text-left ${
                on ? "is-active" : ""
              }`}
            >
              <span
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border transition-colors ${
                  on
                    ? "border-[#b9502b]/25 bg-[#b9502b]/10 text-[#a5461f]"
                    : "border-[#152531]/12 bg-[#f7fbfd]/70 text-[#5c7181]"
                }`}
              >
                <x.icon size={18} strokeWidth={1.8} />
              </span>
              <span className="flex-1">
                <span className="flex items-baseline gap-2.5">
                  <span className={`font-mono text-[10px] tracking-[0.12em] ${on ? "text-[#a5461f]" : "text-[#5c7181]"}`}>{x.id}</span>
                  <span className={`font-display text-[25px] leading-none ${on ? "text-[#152531]" : "text-[#3c5060]"}`}>{x.name}</span>
                </span>
                <span className="mt-1 block text-[12.5px] text-[#566b7b]">{x.tagline}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-4">
        <div className="glass-strong relative overflow-hidden rounded-[28px] p-6 sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-[#d9965c]/25 blur-3xl" />
          <div className="relative flex items-center justify-between">
            <span className="chip !border-[#b9502b]/25 !bg-[#b9502b]/[0.07] !text-[#a5461f]">
              <Icon size={13} /> Part {s.id}
            </span>
            <span className="mono-label !text-[9.5px] text-[#5c7181]">Pilot scope</span>
          </div>
          <h3 className="font-display relative mt-5 text-[34px] leading-none text-[#152531]">{s.name}</h3>
          <ul className="relative mt-5 space-y-3">
            {s.points.map((p) => (
              <li key={p} className="flex items-start gap-3 text-[14px] leading-relaxed text-[#2a3d4b]">
                <span className="mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-[#b9502b]/12 text-[#a5461f]">
                  <Check size={11} strokeWidth={3} />
                </span>
                {p}
              </li>
            ))}
          </ul>
          <div className="relative mt-6 rounded-xl border border-[#152531]/10 bg-[#152531]/[0.045] px-4 py-3">
            <div className="mono-label !text-[9.5px] text-[#5c7181]">Working in this prototype</div>
            <div className="mt-1 text-[13px] text-[#22343f]">{s.live}</div>
          </div>
        </div>

        <div className="grid gap-2">
          {LAYERS.map((l) => (
            <div key={l.label} className="flex items-start gap-4 rounded-2xl border border-[#152531]/10 bg-[#f7fbfd]/55 px-4 py-3.5">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: l.tone }} />
              <div className="grid flex-1 gap-1 sm:grid-cols-[120px_1fr] sm:gap-4">
                <div className="mono-label pt-0.5 !text-[9.5px] text-[#5c7181]">{l.label}</div>
                <div className="text-[13px] leading-relaxed text-[#2a3d4b]">{l.value}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
