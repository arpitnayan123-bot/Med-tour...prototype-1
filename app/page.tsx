import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Banknote,
  Check,
  Clock3,
  Database,
  FileCheck2,
  Fingerprint,
  Globe2,
  HeartPulse,
  LockKeyhole,
  Plane,
  ScanLine,
  Scale,
  ShieldCheck,
  Stethoscope,
  Waypoints,
} from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import HeroBackdrop from "@/components/HeroBackdrop";
import InkBandVortex from "@/components/InkBandVortex";
import JourneyRail from "@/components/JourneyRail";
import SystemMap from "@/components/SystemMap";
import Faq from "@/components/Faq";
import { CORRIDORS, HOSPITALS, PROCEDURES } from "@/lib/catalog";
import { computeQuote } from "@/lib/pricing";
import {
  PRICE_CONDITIONS,
  PRICE_COUNTRIES,
  PRICE_DATA_REVIEWED,
  PRICE_DISCLAIMER,
  REQUEST_QUOTE_LABEL,
  pricePublicationStats,
} from "@/lib/price-comparison";

const EXAMPLE = computeQuote({
  corridorId: "east-africa",
  procedureId: "cabg",
  hospitalId: "vaidya-cardiac",
  travelTier: "essential",
  companions: 1,
  departureCity: "Nairobi, Kenya",
});

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

const PROBLEMS = [
  {
    n: "01",
    title: "The quote arrives as a screenshot",
    body: "Patients compare forwards with no breakdown, no version and no way to tell a hospital tariff from an agent's margin. Trust dies in the gaps.",
  },
  {
    n: "02",
    title: "Money moves before anyone can explain it",
    body: "Cash wires, floating currency margins and commissions hidden inside the package. When something goes wrong, nobody can trace which rupee went where.",
  },
  {
    n: "03",
    title: "Care stops at the airport",
    body: "No recovery milestones, no signed fit-to-fly, no follow-up owner. The corridor is a series of handoffs between personal phones and notebooks.",
  },
];

const TRUST = [
  { icon: LockKeyhole, title: "Each hospital sees only its own cases", body: "Every staff view is filtered to the signed-in user's organisation at the data layer. Another organisation's case returns “not found”, never “forbidden” — the system never confirms that it exists." },
  { icon: Fingerprint, title: "Sessions that cannot be forged", body: "Passwords are stored as salted hashes, and session cookies are signed, private to the browser and strict about cross-site requests. Every change re-checks origin, role and request type; the browser runs under a strict content security policy." },
  { icon: Database, title: "Records that cannot be edited", body: "The database blocks updates and deletions on the audit trail, case history and ledger. Each audit entry carries a fingerprint of the one before it, so even a bypassed block is caught and shown live in the console." },
  { icon: Scale, title: "Money moves in one allowed order", body: "A refund can only move requested → finance review → approved → sent to the bank → settled. A payout that fails reverses its own entry, and every posting keeps debits and credits equal." },
  { icon: Banknote, title: "Patient money never sits with Nexura", body: "Refundable holds are authorised through a licensed payment partner in demo mode. We record the flow; Nexura never pools patient funds." },
  { icon: ShieldCheck, title: "Privacy you can exercise", body: "Versioned consent, a portable copy of your record on request, and erasure or consent-withdrawal requests raised directly from your case page. Erasure removes identifiers and messages while keeping the anonymous financial record." },
];

const EVIDENCE = [
  { k: "883", l: "cases to break even", s: "restated with marketing spend; 943 with $12K compliance cost. The printed baseline said 363." },
  { k: "$628.3K", l: "P10 EBITDA", s: "restated model, against $789.2K in the printed baseline." },
  { k: "14.43%", l: "P10 national share", s: "of India's 5.07 lakh medical arrivals — deliberately conservative." },
  { k: "$724.85", l: "value per accepted case", s: "dual-sided contribution: patient fee + hospital commission, after variable cost." },
];

const SAFEGUARDS = [
  "No AI diagnosis, prescription or clinical advice — ever",
  "No visa filing without dated rules and a human check",
  "No patient funds held or pooled by Nexura",
  "No real patient data in this prototype — synthetic only",
  "No price published without a source, date and approval",
  "No complication cover described as insurance unless a licensed insurer or TPA underwrites it",
  "No launch before the defined gates are signed off",
];

const CARE_PREVIEW = [
  {
    icon: HeartPulse,
    title: "Recovery & fit-to-fly",
    status: "Pilot build",
    statusClass: "status-pilot",
    body: "Recovery has a plan, a named owner and a next review date — partner-first recovery tiers, physiotherapy, nutrition and accessibility support, licensed clinical observations, and a fit-to-fly decision signed by a credentialed clinician.",
    points: ["No unsigned “cleared to fly”", "Partner facilities before any building", "Red flags route to a human first"],
  },
  {
    icon: Stethoscope,
    title: "Chronic care",
    status: "Future module · gated",
    statusClass: "status-future",
    body: "Online-first follow-up that starts with one validated condition: scheduled virtual reviews, home monitoring only where appropriate, medication review by an authorised prescriber and clear escalation when something changes.",
    points: ["One validated condition first", "No automated clinical decisions", "Outcome measures with dates and missing-data reasons"],
  },
  {
    icon: ShieldCheck,
    title: "Child development & mental health",
    status: "Future module · gated",
    statusClass: "status-future",
    body: "A verified multidisciplinary partner, guardian consent plus age-appropriate child assent, parent coaching and school collaboration only with specific consent — with safeguarding and additional data protection from first contact.",
    points: ["Assessment, sessions and programme priced separately", "Every school disclosure logged", "Named safeguarding lead and after-hours route"],
  },
];

const TICKER = [
  "One care file, all the way through",
  "Care, continued",
  "Every cost in the open",
  "Recovery is part of the treatment",
  "Online where clinically appropriate",
  "In-country where hands-on care adds value",
  "Cardiac & orthopaedic care",
  "6 care corridors",
  "e-Medical visa · 1 year · multiple entry",
  "10% flat coordination fee",
  "Payments via a licensed partner · demo",
  "Bengaluru · Chennai",
];

export default function LandingPage() {
  const premium = computeQuote({
    corridorId: "gulf",
    procedureId: "knee",
    hospitalId: "sanjeevani-multi",
    travelTier: "comfort",
    companions: 2,
  });
  const priceStats = pricePublicationStats();
  const comparisonPreview = PRICE_CONDITIONS.slice(0, 4);

  return (
    <main className="relative overflow-hidden">
      <SiteNav />

      {/* ============================================================ HERO */}
      <section className="relative overflow-hidden">
        {/* Powder-blue stage with a sunrise warmth on the copy side and a sky
            bloom behind the organ film. On phones and tablets the film spans
            the full width below the nav with breathing room, the copy follows.
            On desktop the copy is centred in the left column while the film
            hangs from just under the nav, larger and masked into the paper. The
            film is unboxed — never a card, never behind the words. */}
        <div className="hero-stage relative isolate overflow-hidden">
          <div className="hero-stage-main relative z-10 mx-auto grid w-full max-w-[1240px] grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-8 lg:px-8 xl:grid-cols-[0.82fr_1.18fr]">
            <div className="hero-visual order-1 lg:order-2">
              <HeroBackdrop />
            </div>

            <div className="hero-copy order-2 px-5 pb-12 pt-4 sm:px-8 sm:pb-14 lg:order-1 lg:px-0 lg:py-0">
              <div className="animate-fade-up">
                <div className="inline-flex items-center gap-2.5 rounded-full border border-white/70 bg-white/55 py-1.5 pl-3 pr-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_12px_26px_-22px_rgba(10,38,60,0.5)] backdrop-blur-md">
                  <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#0e6b66] shadow-[0_0_0_3px_rgba(14,107,102,0.16)]" />
                  <span className="text-[12px] font-medium tracking-[0.005em] text-[#3c5060]">One secure care file, from first question to follow-up</span>
                </div>

                <h1 className="hero-title mt-7 max-w-[600px] text-[#152531]">
                  One care file, <span className="text-gradient italic">all the way through.</span>
                </h1>

                <p className="lede mt-6 max-w-[500px]">
                  Nexura turns one international care enquiry into a coordinated journey — an itemised quote, clinical review,
                  visa file, payments through a licensed partner, and structured recovery with follow-up — inside one secure
                  care file.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3 sm:mt-8">
                  <Link href="/book" className="btn-primary btn-lg">
                    Plan my care <ArrowRight size={17} strokeWidth={2.4} />
                  </Link>
                  <Link href="/pricing" className="btn-ghost btn-lg">
                    See how pricing works
                  </Link>
                  <Link href="/staff/login" className="group px-1 text-[13px] font-semibold text-[#9c3f1d] underline-offset-4 hover:text-[#7e3114] hover:underline">
                    Open the staff console <span className="inline-block transition-transform duration-200 group-hover:translate-x-0.5">→</span>
                  </Link>
                </div>

                <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2.5 sm:mt-7">
                  {["10% flat coordination fee on your hospital quote", "Refundable $500 booking hold", "One care team, from enquiry to follow-up"].map((t) => (
                    <span key={t} className="inline-flex items-center gap-1.5 text-[12px] font-medium tracking-[0.002em] text-[#3c5060]">
                      <BadgeCheck size={14} className="shrink-0 text-[#0e6b66]" /> {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* editorial ticker — blue-white glass strip, the same paper as the page */}
          <div className="relative z-10 border-y border-[#152531]/[0.08] bg-white/40 py-4 text-[#3c5060] backdrop-blur-xl">
            <div className="marquee-mask flex">
              <div className="marquee-track flex w-max">
                {[0, 1].map((half) => (
                  <div
                    key={half}
                    aria-hidden={half === 1 ? true : undefined}
                    className="flex shrink-0 items-center gap-9 pr-9 font-mono text-[10px] font-medium uppercase tracking-[0.22em]"
                  >
                    {TICKER.map((t) => (
                      <span key={`${half}-${t}`} className="flex shrink-0 items-center gap-9">
                        <span>{t}</span>
                        <span aria-hidden className="text-[#0e6b66]">/</span>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ PROBLEM */}
      <section className="relative mx-auto max-w-[1240px] px-5 py-24 sm:px-8 sm:py-32">
        <div className="max-w-[820px]">
          <div className="mono-label text-[#a5461f]">01 · Why this exists</div>
          <h2 className="display-section mt-5 text-[#152531]">
            Medical travel runs on trust. Today it runs on <span className="italic text-[#96580f]">screenshots.</span>
          </h2>
          <p className="lede mt-6 max-w-[680px]">
            India received 5.07 lakh medical travellers in 2025 and the market is projected to grow from $26.95B in 2026 to
            $77.40B by 2035. Yet the journey is still coordinated through personal phones, forwarded PDFs and untraceable
            payments. Nexura is the accountable care file that closes those gaps — and keeps the patient, not the middleman,
            at the centre.
          </p>
        </div>

        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {PROBLEMS.map((p, i) => (
            <div key={p.n} className="card card-hover relative overflow-hidden p-7 sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[10.5px] font-medium tracking-[0.16em] text-[#a5461f]">/ {p.n}</span>
                {i === 1 && <span className="stamp -rotate-2">the trust gap</span>}
              </div>
              <h3 className="font-display relative mt-8 max-w-[285px] text-[31px] leading-[1.04] text-[#152531]">{p.title}</h3>
              <p className="relative mt-3.5 text-[13.5px] leading-[1.7] text-[#4c6070]">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ============================================================ JOURNEY */}
      <section id="journey" className="band-warm relative border-y border-[#152531]/[0.08] py-24 sm:py-32">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-[640px]">
              <div className="mono-label text-[#a5461f]">02 · The patient journey</div>
              <h2 className="display-section mt-5 text-[#152531]">
                Seven stages. One continuous file.
              </h2>
            </div>
            <p className="max-w-[380px] text-[14px] leading-[1.72] text-[#4c6070]">
              Tap a stage to see what the patient sees, what Nexura does, what the hospital does — and the exact entry
              written to the permanent history.
            </p>
          </div>
          <div className="mt-12">
            <JourneyRail />
          </div>
          <div className="mt-9 flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-[520px] text-[12px] leading-relaxed text-[#5c7181]">
              Every stage has an owner and a next action. Clinical decisions stay with licensed clinicians; coordinators
              coordinate, and the platform records.
            </p>
            <Link href="/book" className="btn-primary btn-md">
              Experience it as a patient <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* ============================================================ CARE PATHWAYS */}
      <section id="care" className="relative mx-auto max-w-[1240px] px-5 py-24 sm:px-8 sm:py-32">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-[720px]">
            <div className="mono-label text-[#0e6b66]">03 · Care pathways</div>
            <h2 className="display-section mt-5 text-[#152531]">
              Care doesn&apos;t stop at <span className="italic text-[#a5461f]">discharge.</span>
            </h2>
            <p className="lede mt-6 max-w-[640px]">
              Recovery is part of the treatment. The same care file carries recovery milestones, physiotherapy, nutrition,
              accessibility support and a fit-to-fly decision signed by a licensed clinician — then follow-up at home.
            </p>
          </div>
          <Link href="/care" className="btn-ghost btn-md shrink-0">
            Explore care pathways <ArrowRight size={15} />
          </Link>
        </div>

        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {CARE_PREVIEW.map((c) => (
            <article key={c.title} className="card card-hover relative flex flex-col p-7">
              <div className="flex items-center justify-between gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl border border-[#0e6b66]/20 bg-[#0e6b66]/[0.07] text-[#0e6b66]">
                  <c.icon size={19} strokeWidth={1.8} />
                </span>
                <span className={`status-chip ${c.statusClass}`}>{c.status}</span>
              </div>
              <h3 className="font-display mt-6 text-[29px] leading-[1.04] text-[#152531]">{c.title}</h3>
              <p className="mt-3 text-[13.5px] leading-[1.72] text-[#4c6070]">{c.body}</p>
              <ul className="mt-5 space-y-2 border-t border-[#152531]/[0.08] pt-4">
                {c.points.map((p) => (
                  <li key={p} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-[#3c5060]">
                    <Check size={13} className="mt-0.5 shrink-0 text-[#0e6b66]" /> {p}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-[#0b2545]/10 bg-[#0b2545]/[0.03] px-5 py-4">
          <span className="mono-label text-[#0b2545]">Care-first rules</span>
          {[
            "Online where clinically appropriate",
            "In-country where hands-on care adds value",
            "Coordinator ≠ clinician",
            "No AI diagnosis, prescription or automated decisions",
          ].map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5 text-[12px] text-[#3c5060]">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#0e6b66]" /> {t}
            </span>
          ))}
        </div>
      </section>

      {/* ============================================================ PLATFORM */}
      <section id="platform" className="band-warm relative border-y border-[#152531]/[0.08] py-24 sm:py-32">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="max-w-[780px]">
            <div className="mono-label text-[#a5461f]">04 · The platform</div>
            <h2 className="display-section mt-5 text-[#152531]">
              Five parts. <span className="italic text-[#a5461f]">Every one of them runs here.</span>
            </h2>
            <p className="lede mt-6 max-w-[640px]">
              The blueprint narrows a 123-screen catalogue to a 22-screen pilot. This prototype implements the same five
              working parts, so every claim on this page maps to running code.
            </p>
          </div>
          <div className="mt-12">
            <SystemMap />
          </div>

          {/* engineering under the hood */}
          <div className="mt-20 grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:items-center">
            <div className="flex flex-col justify-center">
              <div className="mono-label text-[#96580f]">Under the hood</div>
              <h3 className="display-sub mt-5 text-[#152531]">
                A demo is a feature. <br />
                <span className="italic text-[#96580f]">A product is a set of rules.</span>
              </h3>
              <p className="lede mt-5 max-w-[520px]">
                Every screen is backed by rules the database and the API enforce — not by copy on a slide. Three examples
                from the running codebase:
              </p>
              <ul className="mt-8 space-y-5">
                {[
                  ["Money follows one fixed order", "A refund cannot skip finance review, cannot exceed what was paid (checked in one transaction), and cannot alter the ledger. A failed payout reverses its own entry."],
                  ["History cannot be rewritten", "The database refuses edits or deletions on the audit trail, case history and ledger. Each record carries a fingerprint of the one before it, so a single edited row is caught and shown in the console."],
                  ["Retrying cannot duplicate a case", "Every booking carries a one-time key, prices are recalculated on the server, and an out-of-date stage change is refused instead of overwriting a colleague's work."],
                ].map(([t, d]) => (
                  <li key={t} className="flex gap-3.5 border-t border-[#152531]/[0.08] pt-4">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0e6b66]" />
                    <span className="text-[13.5px] leading-[1.7] text-[#3c5060]">
                      <b className="font-semibold text-[#152531]">{t}.</b> {d}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="ink-panel overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-[#d9e7f1]/10 px-5 py-4">
                <span className="mono-label text-[#efb083]">What the database enforces</span>
                <span className="font-mono text-[10.5px] tracking-[0.08em] text-[#93a8b7]">schema v3 · SQLite</span>
              </div>
              <pre className="scrollbar-thin overflow-x-auto px-5 py-5 font-mono text-[12px] leading-[1.78] text-[#d5e3ee]">
                <code>{`-- Append-only: history cannot be edited, even by a bug
CREATE TRIGGER audit_log_no_update
BEFORE UPDATE ON audit_log
BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;

-- Tamper-evident: each row hashes the one before it
hash = sha256([prev_hash, org, actor, action, meta, at]);
verifyAuditChain(rows)  // brokenAt = first edited row

-- Money: one legal order, checked in a transaction
requested → finance_review → approved → psp_submitted
                                   ├─→ settled
                                   └─→ failed   // reverses refund_payable
BEGIN IMMEDIATE;        // balance check + posting are atomic

-- Retries: same key + same body = same case, not two
INSERT INTO idempotency_keys ... ON CONFLICT → replay

-- Tenancy: the org comes from the signed session,
-- never from the request body
WHERE c.org_id = ?      // other org = 404, not 403

-- Pricing: server recomputes, never trusts client
const quote = computeQuote(input);`}</code>
              </pre>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-[#d9e7f1]/10 px-5 py-4 font-mono text-[10.5px] tracking-[0.08em] text-[#9db1bf]">
                <span className="text-[#efb083]">✓ 5 parts running</span>
                <span>✓ tamper-evident audit trail</span>
                <span>✓ balanced ledger</span>
                <span>✓ duplicate-safe booking</span>
                <span>✓ automated tests</span>
                <span>✓ rate limiting</span>
                <span>✓ strict browser security</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ CORRIDORS */}
      <section id="corridors" className="relative mx-auto max-w-[1240px] px-5 py-24 sm:px-8 sm:py-32">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-[640px]">
            <div className="mono-label text-[#a5461f]">05 · Corridors</div>
            <h2 className="display-section mt-5 text-[#152531]">
              One corridor to prove it. <span className="italic text-[#a5461f]">Six to scale it.</span>
            </h2>
          </div>
          <p className="max-w-[380px] text-[14px] leading-[1.72] text-[#4c6070]">
            The pilot starts with East Africa into Bengaluru and Chennai. Every corridor carries its own dated visa rules,
            travel economics and language support.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CORRIDORS.map((c, i) => (
            <div key={c.id} className={`card card-hover relative overflow-hidden p-6 ${i === 0 ? "!border-[#b9502b]/45" : ""}`}>
              {i === 0 && (
                <div className="absolute right-5 top-5 rounded-full bg-gradient-to-b from-[#0c4e4a] to-[#0e6b66] px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.08em] text-[#f9fcfe]">PILOT</div>
              )}
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.accent }} />
                <h3 className="font-display text-[28px] leading-none text-[#152531]">{c.name}</h3>
              </div>
              <div className="mt-2 font-mono text-[10.5px] tracking-[0.08em] text-[#5c7181]">{c.short}</div>
              <p className="mt-4 min-h-[72px] text-[13px] leading-[1.68] text-[#3c5060]">{c.summary}</p>
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#152531]/[0.08] pt-4">
                <div>
                  <div className="mono-label text-[#5c7181]">Typical quote</div>
                  <div className="mt-1 text-[15px] font-semibold text-[#152531]">{usd(c.typicalQuoteUsd)}</div>
                </div>
                <div>
                  <div className="mono-label text-[#5c7181]">Visa</div>
                  <div className="mt-1 text-[13px] font-semibold text-[#a5461f]">{c.visa.required ? c.visa.type : "Not required"}</div>
                </div>
              </div>
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#152531]/[0.08] bg-[#152531]/[0.035] px-3 py-2.5">
                <Waypoints size={13} className="mt-0.5 shrink-0 text-[#96580f]" />
                <p className="text-[11.5px] leading-[1.65] text-[#465a6a]">{c.dataPoint}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-5 max-w-[760px] text-[11.5px] leading-relaxed text-[#5c7181]">
          Corridor facts come from the v2.0 source register (S-01 to S-15), accessed 22 Dec 2026. Typical quote values are
          illustrative planning figures, not offers.
        </p>
      </section>

      {/* ============================================================ PRICING */}
      <section id="pricing" className="band-warm relative border-y border-[#152531]/[0.08] py-24 sm:py-32">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <div className="mono-label text-[#a5461f]">06 · Transparent pricing</div>
              <h2 className="display-section mt-5 text-[#152531]">
                The quote is the <span className="italic text-[#96580f]">product.</span>
              </h2>
              <p className="lede mt-6 max-w-[500px]">
                Patients see every rupee of the journey before they commit: the hospital package, Nexura&apos;s 10%
                coordination fee, travel at cost plus 6%, visa fees, and a currency reserve capped at 1.5% that is refunded
                if unused. The hospital partner&apos;s 10% commission is disclosed but never added to your total.
              </p>
              <div className="mt-9 grid gap-3 sm:grid-cols-2">
                {[
                  { icon: Stethoscope, t: "Procedure packages", d: "Cardiac & orthopaedic, four hospitals, named surgeons" },
                  { icon: Plane, t: "Travel & stay", d: "Two tiers, companions, airport pickup, hotel near the hospital" },
                  { icon: FileCheck2, t: "Visa & documents", d: "Dated rules, checklist, a human check on every document" },
                  { icon: Banknote, t: "Payments", d: "Licensed payment partner, permanent records, traceable refunds" },
                ].map((x) => (
                  <div key={x.t} className="rounded-2xl border border-[#152531]/[0.08] bg-[#f7fbfd]/70 p-4">
                    <span className="grid h-9 w-9 place-items-center rounded-xl border border-[#0b2545]/15 bg-[#0b2545]/[0.05] text-[#0b2545]">
                      <x.icon size={16} />
                    </span>
                    <div className="mt-3 text-[13.5px] font-semibold text-[#152531]">{x.t}</div>
                    <div className="mt-1 text-[12px] leading-[1.65] text-[#566b7b]">{x.d}</div>
                  </div>
                ))}
              </div>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Link href="/book" className="btn-primary btn-md">
                  Build a live quote <ArrowRight size={16} />
                </Link>
                <Link href="/pricing" className="btn-ghost btn-md">
                  Compare UK · Turkey · India
                </Link>
              </div>
              <p className="mt-4 max-w-[460px] text-[11.5px] leading-relaxed text-[#5c7181]">
                {PRICE_DISCLAIMER}. A final quote is confirmed from your records and the treating clinician&apos;s plan.
              </p>
            </div>

            {/* receipt-style example card */}
            <div className="glass-strong relative rounded-[28px] p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="mono-label text-[#a5461f]">Example · calculated live</div>
                  <h3 className="font-display mt-2.5 text-[25px] leading-[1.06] text-[#152531]">
                    CABG at {EXAMPLE.hospitalName.replace("Vaidya Institute of Cardiac Sciences", "Vaidya Cardiac")}, Bengaluru
                  </h3>
                  <p className="mt-2 text-[12.5px] text-[#566b7b]">East Africa corridor · Essential travel · 1 companion</p>
                </div>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-[#aa4136]/25 bg-[#aa4136]/[0.07] text-[#aa4136]">
                  <HeartPulse size={19} />
                </span>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="status-chip status-next">Quote v1 · demo package estimate</span>
                <span className="text-[11px] text-[#5c7181]">Final quote after clinical review</span>
              </div>

              <div className="mt-4">
                {EXAMPLE.lines.map((l) => (
                  <div key={l.key} className={`flex items-start justify-between gap-6 border-t border-dashed border-[#152531]/[0.14] py-3.5 ${l.kind === "info" ? "opacity-60" : ""}`}>
                    <div>
                      <div className="text-[13.5px] font-semibold text-[#22343f]">{l.label}</div>
                      <div className="mt-0.5 text-[11.5px] leading-relaxed text-[#5c7181]">{l.detail}</div>
                    </div>
                    <div className="whitespace-nowrap font-mono text-[13px] text-[#152531]">
                      {l.kind === "info" ? "included" : usd(l.amountUsd)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-end justify-between gap-4 border-t border-[#b9502b]/40 pt-5">
                <div>
                  <div className="mono-label text-[#5c7181]">Total, all-in</div>
                  <div className="mt-1.5 text-[12px] text-[#566b7b]">
                    Refundable hold today {usd(EXAMPLE.dueNowUsd)} · demo
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display text-[50px] leading-none text-[#152531]">{usd(EXAMPLE.totalUsd)}</div>
                  <div className="mt-1.5 font-mono text-[10.5px] font-medium tracking-[0.02em] text-[#a5461f]">Currency reserve capped at {EXAMPLE.fxCapPct}%</div>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3 border-t border-dashed border-[#152531]/[0.14] pt-5">
                {[
                  ["Nexura contribution", usd(EXAMPLE.contributionUsd)],
                  ["Hospital commission", usd(EXAMPLE.commissionUsd)],
                  ["Travel & visa", usd(EXAMPLE.travelTotalUsd + EXAMPLE.visaUsd)],
                ].map(([k, v]) => (
                  <div key={k}>
                    <div className="mono-label text-[#5c7181]">{k}</div>
                    <div className="mt-1.5 font-mono text-[12.5px] text-[#22343f]">{v}</div>
                  </div>
                ))}
              </div>
              <p className="mt-5 text-[11px] leading-[1.7] text-[#5c7181]">
                How contribution is derived: platform fee + hospital commission + travel handling + currency reserve − variable
                cost (4.1% of quote). A Comfort-tier example in the Gulf corridor prices at {usd(premium.totalUsd)} for a knee
                replacement with two companions. Figures are the prototype&apos;s working model, not a live tariff.
              </p>
            </div>
          </div>

          {/* comparison preview */}
          <div className="mt-16 rounded-[28px] border border-[#152531]/[0.08] bg-[#f7fbfd]/75 p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div className="max-w-[640px]">
                <div className="mono-label text-[#0e6b66]">Comparing markets · reviewed {PRICE_DATA_REVIEWED}</div>
                <h3 className="font-display mt-3 text-[34px] leading-[1.04] text-[#152531] sm:text-[40px]">
                  Same procedure. Three markets. <span className="italic text-[#a5461f]">No invented numbers.</span>
                </h3>
                <p className="mt-3 text-[13px] leading-[1.7] text-[#4c6070]">
                  {priceStats.publishedCells} of {priceStats.totalCells} country prices are verified and published so far.
                  Every other cell reads <b className="font-semibold text-[#152531]">{REQUEST_QUOTE_LABEL}</b> — never zero
                  and never an estimate.
                </p>
              </div>
              <Link href="/pricing" className="btn-ghost btn-md shrink-0">
                See all {PRICE_CONDITIONS.length} procedures <ArrowUpRight size={15} />
              </Link>
            </div>

            <div className="mt-7 overflow-hidden rounded-2xl border border-[#152531]/[0.09] bg-white/55">
              <div className="hidden grid-cols-[1.25fr_repeat(3,1fr)] gap-3 border-b border-[#152531]/[0.08] bg-[#e9f2f7] px-5 py-3 md:grid">
                <span className="mono-label !text-[9.5px] text-[#3c5060]">Procedure</span>
                {PRICE_COUNTRIES.map((c) => (
                  <span key={c.code} className="mono-label !text-[9.5px] text-[#3c5060]">{c.name} · {c.currency}</span>
                ))}
              </div>
              <ul>
                {comparisonPreview.map((c) => (
                  <li key={c.id} className="grid gap-2 border-b border-[#152531]/[0.07] px-5 py-4 last:border-b-0 md:grid-cols-[1.25fr_repeat(3,1fr)] md:gap-3">
                    <div className="flex flex-col items-start gap-1.5">
                      <span className="text-[13.5px] font-semibold text-[#152531]">{c.name}</span>
                      <span className={`status-chip ${c.status === "pilot" ? "status-pilot" : c.status === "next" ? "status-next" : "status-later"}`}>
                        {c.status === "pilot" ? "Pilot candidate" : c.status === "next" ? "Next after gate" : "Later phase"}
                      </span>
                    </div>
                    {PRICE_COUNTRIES.map((country) => (
                      <div key={country.code} className="flex items-baseline justify-between gap-3 md:block">
                        <span className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#5c7181] md:hidden">{country.shortName}</span>
                        <span className="text-[11.5px] font-semibold leading-snug text-[#8a5a00] md:block">{REQUEST_QUOTE_LABEL}</span>
                      </div>
                    ))}
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-4 text-[11px] leading-relaxed text-[#5c7181]">
              {PRICE_DISCLAIMER}. Scope must match before prices are shown as comparable: procedure, side, units, stay,
              inclusions, exclusions and date window.
            </p>
          </div>
        </div>
      </section>

      {/* ============================================================ TRUST */}
      <section id="trust" className="relative mx-auto max-w-[1240px] px-5 py-24 sm:px-8 sm:py-32">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-[660px]">
            <div className="mono-label text-[#a5461f]">07 · Trust by design</div>
            <h2 className="display-section mt-5 text-[#152531]">
              Trust is a control, <span className="italic text-[#a5461f]">not a promise.</span>
            </h2>
          </div>
          <p className="max-w-[380px] text-[14px] leading-[1.72] text-[#4c6070]">
            These controls run in the prototype today, not on a roadmap. Before real patient data enters, production adds
            managed infrastructure with row-level access controls, formal privacy notices, a data protection officer and an
            independent security audit.
          </p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TRUST.map((t) => (
            <div key={t.title} className="card card-hover p-7">
              <span className="grid h-11 w-11 place-items-center rounded-2xl border border-[#0b2545]/15 bg-[#0b2545]/[0.05] text-[#0b2545]">
                <t.icon size={18} strokeWidth={1.8} />
              </span>
              <h3 className="mt-5 text-[15px] font-bold tracking-[-0.005em] text-[#152531]">{t.title}</h3>
              <p className="mt-2.5 text-[13.5px] leading-[1.7] text-[#465a6a]">{t.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-[#aa4136]/20 bg-[#aa4136]/[0.05] px-5 py-4">
          <span className="mono-label text-[#aa4136]">Red lines</span>
          {SAFEGUARDS.map((s) => (
            <span key={s} className="text-[12.5px] text-[#75494c]">✕ {s}</span>
          ))}
        </div>
      </section>

      {/* ============================================================ EVIDENCE */}
      <section id="evidence" className="band-warm relative border-y border-[#152531]/[0.08] py-24 sm:py-32">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.05fr]">
            <div>
              <div className="mono-label text-[#a5461f]">08 · The evidence base</div>
              <h2 className="display-section mt-5 text-[#152531]">
                The numbers were rebuilt before the <span className="italic text-[#96580f]">screens.</span>
              </h2>
              <p className="lede mt-6 max-w-[500px]">
                The v2.0 edition re-derived every financial claim in the original 410-page baseline from primary sources, dated
                each one, and logged 15 defects in the baseline. The result is a stricter plan: more cases to break even, lower
                margin, and a pilot designed to fail cheaply if the unit economics don&apos;t hold.
              </p>
              <div className="mt-9 grid grid-cols-2 gap-y-5 rounded-2xl border border-[#152531]/[0.08] bg-[#f7fbfd]/85 px-5 py-5 sm:grid-cols-5 sm:divide-x sm:divide-[#152531]/[0.08]">
                {[
                  ["466", "pages, v2.0"],
                  ["410", "baseline pages kept"],
                  ["9", "verification gates"],
                  ["15", "defects logged"],
                  ["36", "claims restated"],
                ].map(([n, l]) => (
                  <div key={l} className="px-1 sm:px-4 sm:first:pl-0 sm:last:pr-0">
                    <div className="font-display text-[30px] leading-none text-[#152531]">{n}</div>
                    <div className="mt-2 text-[11.5px] leading-snug text-[#566b7b]">{l}</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-2xl border border-[#152531]/[0.08] bg-[#f7fbfd]/70 p-6">
                <div className="flex items-center gap-2.5">
                  <Globe2 size={16} className="text-[#b9502b]" />
                  <span className="text-[13px] font-bold text-[#152531]">Market context · sourced and dated</span>
                </div>
                <div className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2">
                  {[
                    ["$26.95B", "India medical tourism market, 2026 (IMARC)"],
                    ["12.06%", "projected CAGR 2027–2035"],
                    ["5,07,244", "medical arrivals in 2025 · e-Medical 60,718"],
                    ["1 year", "e-Medical visa validity · multiple entry · 171 countries"],
                  ].map(([v, l]) => (
                    <div key={l}>
                      <div className="font-display text-[30px] leading-none text-[#152531]">{v}</div>
                      <div className="mt-1.5 text-[12px] leading-[1.6] text-[#566b7b]">{l}</div>
                    </div>
                  ))}
                </div>
                <p className="mt-5 text-[11px] leading-relaxed text-[#5c7181]">
                  Sources: IMARC Group; CNBC-TV18; The Hindu; ET TravelWorld — accessed 22 Dec 2026. Full register in the master PDF.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {EVIDENCE.map((e, i) => (
                  <div key={e.l} className="card card-hover relative overflow-hidden p-6">
                    <div className="mono-label text-[#a5461f]">/ 0{i + 1}</div>
                    <div className="font-display mt-4 text-[46px] leading-none text-[#152531]">{e.k}</div>
                    <div className="mt-3 text-[13px] font-bold text-[#a5461f]">{e.l}</div>
                    <p className="mt-1.5 text-[12.5px] leading-[1.65] text-[#566b7b]">{e.s}</p>
                  </div>
                ))}
              </div>
              <div className="card flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[#96580f]/25 bg-[#96580f]/[0.08] text-[#96580f]">
                    <Clock3 size={19} />
                  </span>
                  <div>
                    <div className="text-[14px] font-bold text-[#152531]">From blueprint to evidence in one pilot</div>
                    <div className="mt-1 text-[12.5px] leading-relaxed text-[#566b7b]">
                      90–120 days · 50–100 accepted cases · gates G0 → G3 · stop rule if unit economics miss
                    </div>
                  </div>
                </div>
                <Link href="/book" className="btn-ghost btn-sm shrink-0">
                  Try the flow <ArrowUpRight size={15} />
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  { n: String(CORRIDORS.length), l: "corridors" },
                  { n: String(PROCEDURES.length), l: "procedures" },
                  { n: String(HOSPITALS.length), l: "hospitals" },
                  { n: "7", l: "stages, one file" },
                ].map((x) => (
                  <div key={x.l} className="rounded-2xl border border-[#152531]/[0.08] bg-[#f7fbfd]/70 px-4 py-5 text-center">
                    <div className="font-display text-[32px] leading-none text-[#152531]">{x.n}</div>
                    <div className="mt-2 text-[11.5px] text-[#566b7b]">{x.l}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* standards: outcomes & verified partners */}
          <div className="mt-14 grid gap-4 lg:grid-cols-2">
            <div className="standard-card">
              <div className="flex items-center justify-between gap-3">
                <span className="mono-label text-[#0e6b66]">Outcome reporting standard</span>
                <BadgeCheck size={17} className="text-[#0e6b66]" aria-hidden />
              </div>
              <h3 className="font-display mt-3 text-[30px] leading-[1.04] text-[#152531]">
                A number needs a denominator.
              </h3>
              <p className="mt-2.5 text-[13px] leading-[1.7] text-[#4c6070]">
                No clinical outcome figure is published here yet. The pilot will publish its first audited measures only
                after enough cases complete follow-up — and every report will show:
              </p>
              <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {[
                  "Measure: clinician-selected, validated instrument",
                  "Numerator and denominator, never a percentage alone",
                  "Date range and inclusion window",
                  "Exclusions and missing-data reasons",
                  "Audit sign-off before publication",
                  "No testimonial presented as outcome evidence",
                ].map((t) => (
                  <li key={t} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-[#3c5060]">
                    <Check size={13} className="mt-0.5 shrink-0 text-[#0e6b66]" /> {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="standard-card">
              <div className="flex items-center justify-between gap-3">
                <span className="mono-label text-[#0b5d7a]">Verified partner standard</span>
                <ShieldCheck size={17} className="text-[#0b5d7a]" aria-hidden />
              </div>
              <h3 className="font-display mt-3 text-[30px] leading-[1.04] text-[#152531]">
                Verified. Then re-verified.
              </h3>
              <p className="mt-2.5 text-[13px] leading-[1.7] text-[#4c6070]">
                Hospital, surgeon, recovery and home-clinician profiles will show what was checked and when. Credentials are
                never just a badge:
              </p>
              <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {[
                  "Credential and accreditation source",
                  "Scope, languages and exclusions",
                  "Verification date and named verifier",
                  "Expiry date and re-verification before it lapses",
                  "Expired verification hides the public badge",
                  "Commission disclosure never ranks a partner higher on price alone",
                ].map((t) => (
                  <li key={t} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-[#3c5060]">
                    <Check size={13} className="mt-0.5 shrink-0 text-[#0b5d7a]" /> {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ FAQ */}
      <section id="faq" className="relative mx-auto max-w-[1240px] px-5 py-24 sm:px-8 sm:py-32">
        <div className="grid gap-10 lg:grid-cols-[0.78fr_1.22fr]">
          <div>
            <div className="mono-label text-[#a5461f]">09 · In the open</div>
            <h2 className="display-section mt-5 text-[#152531]">
              Questions people ask before they share a report.
            </h2>
            <p className="lede mt-6">
              Transparency is not a section of the site — it is how the product is built. If something is not verified, it
              is labelled, not guessed.
            </p>
            <Link href="/book" className="btn-primary btn-md mt-8">
              Start with your reports <ArrowRight size={16} />
            </Link>
          </div>
          <Faq />
        </div>
      </section>

      {/* ============================================================ CTA */}
      <section className="band-deep relative overflow-hidden">
        {/* Luminous ice-blue tornado embedded in the deep navy CTA band, centred
            behind the copy. A soft radial scrim above it keeps the headline crisp
            while the funnel glows through the band and fades at the edges. */}
        <InkBandVortex />
        <div aria-hidden className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(48%_58%_at_50%_50%,rgba(6,18,28,0.7),transparent_78%)]" />
        <div aria-hidden className="pointer-events-none absolute -left-24 top-1/2 z-[2] hidden h-[440px] w-[440px] -translate-y-1/2 rounded-full border border-[#d9e7f1]/10 md:block" />
        <div aria-hidden className="pointer-events-none absolute -left-10 top-1/2 z-[2] hidden h-[310px] w-[310px] -translate-y-1/2 rounded-full border border-dashed border-[#d9e7f1]/[0.12] md:block" />
        <div aria-hidden className="pointer-events-none absolute -right-28 top-1/2 z-[2] hidden h-[400px] w-[400px] -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(226,150,92,0.22),transparent_66%)] md:block" />

        <div className="relative z-10 mx-auto max-w-[1240px] px-5 py-24 text-center sm:px-8 sm:py-32">
          <div className="mono-label text-[#e3a67c]">Start a care plan</div>
          <h2 className="font-display mx-auto mt-6 max-w-[840px] text-[44px] leading-[0.98] tracking-[-0.022em] text-[#f6fbfe] sm:text-[66px]">
            Start with your reports. <span className="text-gradient-cream italic">Get a clear next step.</span>
          </h2>
          <p className="mx-auto mt-6 max-w-[560px] text-[15.5px] leading-[1.72] text-[#c7d8e3]">
            Build an itemised quote in under two minutes. No account needed — you&apos;ll get a private care-file link you can
            return to on any device. No sales call, no pressure.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link href="/book" className="btn-cream btn-lg">
              Plan my care <ArrowRight size={17} />
            </Link>
            <Link href="/care" className="btn-ghost-cream btn-lg">
              Explore care pathways
            </Link>
          </div>
          <p className="mx-auto mt-7 max-w-[660px] text-[12px] leading-relaxed text-[#b6cad9]">
            {PRICE_DISCLAIMER}. Nexura coordinates planned care only — in an emergency, contact your local emergency services
            immediately.
          </p>
          <div className="mx-auto mt-8 flex max-w-[700px] flex-wrap items-center justify-center gap-x-7 gap-y-2.5 text-[12px] text-[#b6cad9]">
            <span className="inline-flex items-center gap-1.5"><ScanLine size={13} className="text-[#e8a273]" /> Synthetic data only</span>
            <span className="inline-flex items-center gap-1.5"><Banknote size={13} className="text-[#e8a273]" /> No real payment is taken</span>
            <span className="inline-flex items-center gap-1.5"><Stethoscope size={13} className="text-[#e8a273]" /> No clinical advice given</span>
          </div>
          <Link href="/staff/login" className="mt-6 inline-block text-[12.5px] font-semibold text-[#e8b48d] underline-offset-4 hover:underline">
            Open the staff console →
          </Link>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
