import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Asterisk,
  BadgeCheck,
  Banknote,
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
import HeroGlobe from "@/components/HeroGlobe";
import InkBandVortex from "@/components/InkBandVortex";
import JourneyRail from "@/components/JourneyRail";
import SystemMap from "@/components/SystemMap";
import { CORRIDORS, HOSPITALS, PROCEDURES } from "@/lib/catalog";
import { computeQuote } from "@/lib/pricing";

const EXAMPLE = computeQuote({
  corridorId: "east-africa",
  procedureId: "cabg",
  hospitalId: "vaidya-cardiac",
  travelTier: "essential",
  companions: 1,
  departureCity: "Nairobi, Kenya",
});

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

const HERO_STATS = [
  { k: "466", l: "pages of architecture", s: "the full v2.0 blueprint, verified page by page" },
  { k: "22", l: "screens in the pilot", s: "narrowed from 123; the rest waits for a clear checkpoint" },
  { k: "5", l: "working parts", s: "each one completes a real patient journey end to end" },
  { k: "G0–G3", l: "pilot checkpoints", s: "50–100 accepted cases in 90–120 days, or we stop" },
];

const PROBLEMS = [
  {
    n: "01",
    title: "The quote arrives as a screenshot",
    body: "Patients compare WhatsApp forwards with no breakdown, no version, and no way to tell a hospital tariff from an agent's margin. Trust dies in the gaps.",
  },
  {
    n: "02",
    title: "Money moves before anyone can explain it",
    body: "Cash wires, floating currency margins and agent commissions hidden in the package price. When something goes wrong, nobody can trace which rupee went where.",
  },
  {
    n: "03",
    title: "Care stops at the airport",
    body: "No document trail, no visa discipline, no discharge handoff, no follow-up. The corridor is a series of handoffs between personal phones and notebooks.",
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
  "No screen shipped that isn't in the 22-screen pilot scope",
  "No launch before gate G0 is signed in writing",
];

const TICKER = [
  "Cardiac & orthopaedic packages",
  "6 corridors",
  "e-Medical visa · 1 year · multiple entry",
  "10% flat patient fee",
  "Currency reserve capped at 1.5%",
  "Payments via a licensed partner · demo",
  "Permanent, tamper-evident records",
  "Bengaluru · Chennai",
];

/** Rotating paper seal — transform-only motion, hidden on small screens and stilled by reduced-motion CSS. */
function PaperSeal() {
  return (
    <div className="pointer-events-none absolute -left-7 -top-7 z-10 hidden h-[112px] w-[112px] place-items-center rounded-full border border-[#3a2c22]/15 bg-[#fbf7ee] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_24px_44px_-26px_rgba(74,46,24,0.55)] md:grid">
      <svg viewBox="0 0 100 100" className="spin-slow absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <path id="seal-path" d="M 50,50 m -37,0 a 37,37 0 1,1 74,0 a 37,37 0 1,1 -74,0" />
        </defs>
        <text className="fill-[#8d7a65]" style={{ fontFamily: "var(--font-mono)", fontSize: "7.4px", letterSpacing: "1.2px" }} textLength="229" lengthAdjust="spacing">
          <textPath href="#seal-path" startOffset="0%">NEXURA OS · CARE COORDINATION · PILOT 2026 · </textPath>
        </text>
      </svg>
      <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-b from-[#c65a32] to-[#a8441f] text-[#fdf8ee] shadow-[inset_0_1px_0_rgba(255,225,200,0.35)]">
        <Asterisk size={17} strokeWidth={2.2} />
      </span>
    </div>
  );
}

export default function LandingPage() {
  const premium = computeQuote({
    corridorId: "gulf",
    procedureId: "knee",
    hospitalId: "sanjeevani-multi",
    travelTier: "comfort",
    companions: 2,
  });

  return (
    <main className="relative overflow-hidden">
      <SiteNav />

      {/* ============================================================ HERO */}
      <section className="hero-glow relative overflow-hidden pb-14 pt-[68px]">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-70 [mask-image:radial-gradient(78%_70%_at_50%_32%,black,transparent)]" />

        <div className="relative mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="grid items-center gap-10 pt-10 lg:grid-cols-[1.04fr_0.96fr] lg:gap-6 lg:pt-16">
            <div className="animate-fade-up">
              <div className="inline-flex items-center gap-2.5 rounded-full border border-[#3a2c22]/14 bg-[#fbf7ee]/70 py-1.5 pl-2 pr-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] backdrop-blur-md">
                <span className="rounded-full bg-gradient-to-b from-[#c65a32] to-[#a8441f] px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-[#fdf8ee]">v2.0</span>
                <span className="text-[12.5px] text-[#6f5d4c]">Built from a 466-page architecture · working prototype</span>
              </div>

              <h1 className="font-display mt-7 text-[54px] leading-[0.94] tracking-[-0.025em] text-[#2b211a] sm:text-[70px] lg:text-[78px]">
                The operating system for{" "}
                <span className="text-gradient italic">trusted medical travel.</span>
              </h1>

              <p className="mt-6 max-w-[540px] text-[16px] leading-[1.72] text-[#5a493b] sm:text-[17px]">
                Nexura turns one international care enquiry into a coordinated journey — an itemised quote, clinical review,
                visa file, payments through a licensed partner, and follow-up — inside a single audited case file.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/book" className="btn-primary !px-6 !py-3.5 !text-[15px]">
                  Plan my care <ArrowRight size={17} strokeWidth={2.4} />
                </Link>
                <a href="#platform" className="btn-ghost !py-3.5">
                  See the platform
                </a>
                <Link href="/staff/login" className="group px-2 text-[13.5px] font-semibold text-[#a5461f] underline-offset-4 hover:underline">
                  Open the staff console <span className="inline-block transition-transform duration-200 group-hover:translate-x-0.5">→</span>
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5">
                {["10% flat platform fee on tariff", "Currency reserve capped at 1.5%", "Refundable $500 hold (demo)"].map((t) => (
                  <span key={t} className="inline-flex items-center gap-1.5 text-[12.5px] text-[#6f5d4c]">
                    <BadgeCheck size={14} className="text-[#b9502b]" /> {t}
                  </span>
                ))}
              </div>
            </div>

            <div className="animate-fade-up relative mx-auto w-full max-w-[600px]" style={{ animationDelay: "120ms" }}>
              <div className="relative h-[440px] sm:h-[520px] lg:h-[608px]">
                <div aria-hidden className="absolute inset-3 -rotate-[2.4deg] rounded-[42px] border border-[#3a2c22]/12 bg-[#efe3ce]/70" />
                <div className="absolute inset-0 overflow-hidden rounded-[38px] border border-[#3a2c22]/30 bg-[#090604] shadow-[0_46px_90px_-46px_rgba(50,28,12,0.82),0_12px_26px_-16px_rgba(50,28,12,0.45)]">
                  <div aria-hidden className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(72%_58%_at_50%_0%,rgba(226,150,92,0.1),transparent_62%)]" />
                  <div aria-hidden className="pointer-events-none absolute inset-0 z-[1] rounded-[38px] ring-1 ring-inset ring-[#f5e7d2]/10" />
                  <HeroGlobe />
                </div>
                <PaperSeal />
              </div>
            </div>
          </div>
        </div>

        {/* editorial ticker */}
        <div className="relative mt-10 border-y border-[#3a2c22]/15 bg-[#2a1e16] py-3.5 text-[#f3e7d3] sm:mt-14">
          <div className="marquee-mask flex">
            <div className="marquee-track flex items-center gap-7 pr-7 font-mono text-[10.5px] uppercase tracking-[0.2em]">
              {[...TICKER, ...TICKER].map((t, i) => (
                <span key={`${t}-${i}`} className="flex shrink-0 items-center gap-7">
                  <span>{t}</span>
                  <span aria-hidden className="text-[#e08b58]">/</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* stats ledger */}
        <div className="relative mx-auto mt-0 max-w-[1240px] px-5 sm:px-8">
          <div className="grid grid-cols-2 gap-x-8 gap-y-8 py-10 lg:grid-cols-4">
            {HERO_STATS.map((s, i) => (
              <div key={s.l} className="border-t border-[#3a2c22]/14 pt-4">
                <div className="font-mono text-[10px] tracking-[0.16em] text-[#a5461f]">/ 0{i + 1}</div>
                <div className="font-display mt-2 text-[46px] leading-[0.9] text-[#2b211a] sm:text-[54px]">{s.k}</div>
                <div className="mt-3 text-[13px] font-bold text-[#a5461f]">{s.l}</div>
                <div className="mt-1 max-w-[250px] text-[12.5px] leading-relaxed text-[#75624f]">{s.s}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================================ PROBLEM */}
      <section className="relative mx-auto max-w-[1240px] px-5 py-20 sm:px-8 sm:py-28">
        <div className="max-w-[760px]">
          <div className="mono-label text-[#a5461f]">01 · Why this exists</div>
          <h2 className="font-display mt-4 text-[42px] leading-[1.02] text-[#2b211a] sm:text-[56px]">
            Medical travel runs on trust. Today it runs on <span className="italic text-[#a0661a]">screenshots.</span>
          </h2>
          <p className="mt-5 max-w-[640px] text-[15.5px] leading-relaxed text-[#5a493b]">
            India received 5.07 lakh medical travellers in 2025 and the market is projected to grow from $26.95B in 2026 to
            $77.40B by 2035. Yet the patient journey is still coordinated through personal phones, forwarded PDFs and
            untraceable payments. That gap is the product.
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {PROBLEMS.map((p, i) => (
            <div key={p.n} className="card card-hover relative overflow-hidden p-7">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[11px] tracking-[0.14em] text-[#a5461f]">/ {p.n}</span>
                {i === 1 && <span className="stamp -rotate-2">the trust gap</span>}
              </div>
              <h3 className="font-display relative mt-8 max-w-[270px] text-[31px] leading-[1.03] text-[#2b211a]">{p.title}</h3>
              <p className="relative mt-3 text-[14px] leading-relaxed text-[#6b5948]">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ============================================================ JOURNEY */}
      <section id="journey" className="band-warm relative border-y border-[#3a2c22]/12 py-20 sm:py-28">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-[640px]">
              <div className="mono-label text-[#a5461f]">02 · The patient journey</div>
              <h2 className="font-display mt-4 text-[42px] leading-[1.02] text-[#2b211a] sm:text-[56px]">
                Seven stages. One continuous file.
              </h2>
            </div>
            <p className="max-w-[360px] text-[14px] leading-relaxed text-[#6f5d4c]">
              Tap a stage to see what the patient sees, what Nexura does, what the hospital does — and the exact entry
              written to the permanent history.
            </p>
          </div>
          <div className="mt-12">
            <JourneyRail />
          </div>
          <div className="mt-8 flex justify-end">
            <Link href="/book" className="btn-primary">
              Experience it as a patient <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* ============================================================ PLATFORM */}
      <section id="platform" className="relative mx-auto max-w-[1240px] px-5 py-20 sm:px-8 sm:py-28">
        <div className="max-w-[760px]">
          <div className="mono-label text-[#a5461f]">03 · The platform</div>
          <h2 className="font-display mt-4 text-[42px] leading-[1.02] text-[#2b211a] sm:text-[56px]">
            Five parts. <span className="italic text-[#a5461f]">Every one of them runs here.</span>
          </h2>
          <p className="mt-5 max-w-[640px] text-[15.5px] leading-relaxed text-[#5a493b]">
            The blueprint narrows a 123-screen catalogue to a 22-screen pilot. This prototype implements the same five
            working parts, so every claim on this page maps to running code.
          </p>
        </div>
        <div className="mt-12">
          <SystemMap />
        </div>

        {/* engineering under the hood */}
        <div className="mt-16 grid gap-8 lg:grid-cols-[1fr_1.05fr] lg:items-center">
          <div className="flex flex-col justify-center">
            <div className="mono-label text-[#a0661a]">Under the hood</div>
            <h3 className="font-display mt-4 text-[38px] leading-[1.04] text-[#2b211a] sm:text-[46px]">
              A demo is a feature. <br />
              <span className="italic text-[#a0661a]">A product is a set of rules.</span>
            </h3>
            <p className="mt-5 max-w-[480px] text-[15px] leading-relaxed text-[#5a493b]">
              Every screen is backed by rules the database and the API enforce — not by copy on a slide. Three examples
              from the running codebase:
            </p>
            <ul className="mt-7 space-y-4">
              {[
                ["Money follows one fixed order", "A refund cannot skip finance review, cannot exceed what was paid (checked in one transaction), and cannot alter the ledger. A failed payout reverses its own entry."],
                ["History cannot be rewritten", "The database refuses edits or deletions on the audit trail, case history and ledger. Each record carries a fingerprint of the one before it, so a single edited row is caught and shown in the console."],
                ["Retrying cannot duplicate a case", "Every booking carries a one-time key, prices are recalculated on the server, and an out-of-date stage change is refused instead of overwriting a colleague's work."],
              ].map(([t, d]) => (
                <li key={t} className="flex gap-3.5 border-t border-[#3a2c22]/10 pt-4">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#a0661a]" />
                  <span className="text-[13.5px] leading-relaxed text-[#5a493b]">
                    <b className="font-semibold text-[#2b211a]">{t}.</b> {d}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="ink-panel overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-[#f5e7d2]/10 px-5 py-3.5">
              <span className="mono-label !text-[9.5px] text-[#efb083]">What the database enforces</span>
              <span className="font-mono text-[10.5px] tracking-[0.08em] text-[#b9a288]">schema v3 · SQLite</span>
            </div>
            <pre className="scrollbar-thin overflow-x-auto px-5 py-5 font-mono text-[12px] leading-[1.78] text-[#e9dcc7]">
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
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-[#f5e7d2]/10 px-5 py-4 font-mono text-[10.5px] tracking-[0.08em] text-[#bba58c]">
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
      </section>

      {/* ============================================================ CORRIDORS */}
      <section id="corridors" className="band-warm relative border-y border-[#3a2c22]/12 py-20 sm:py-28">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-[640px]">
              <div className="mono-label text-[#a5461f]">04 · Corridors</div>
              <h2 className="font-display mt-4 text-[42px] leading-[1.02] text-[#2b211a] sm:text-[56px]">
                One corridor to prove it. Six to scale it.
              </h2>
            </div>
            <p className="max-w-[380px] text-[14px] leading-relaxed text-[#6f5d4c]">
              The pilot starts with East Africa into Bengaluru and Chennai. Every corridor carries its own dated visa rules,
              travel economics and language support.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CORRIDORS.map((c, i) => (
              <div key={c.id} className={`card card-hover relative overflow-hidden p-6 ${i === 0 ? "!border-[#b9502b]/45" : ""}`}>
                {i === 0 && (
                  <div className="absolute right-5 top-5 rounded-full bg-gradient-to-b from-[#c65a32] to-[#a8441f] px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.08em] text-[#fdf8ee]">PILOT</div>
                )}
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.accent }} />
                  <h3 className="font-display text-[28px] leading-none text-[#2b211a]">{c.name}</h3>
                </div>
                <div className="mt-2 font-mono text-[10.5px] tracking-[0.08em] text-[#8d7a65]">{c.short}</div>
                <p className="mt-4 min-h-[72px] text-[13px] leading-relaxed text-[#5a493b]">{c.summary}</p>
                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#3a2c22]/10 pt-4">
                  <div>
                    <div className="mono-label !text-[9.5px] text-[#8d7a65]">Typical quote</div>
                    <div className="mt-1 text-[15px] font-semibold text-[#2b211a]">{usd(c.typicalQuoteUsd)}</div>
                  </div>
                  <div>
                    <div className="mono-label !text-[9.5px] text-[#8d7a65]">Visa</div>
                    <div className="mt-1 text-[13px] font-semibold text-[#a5461f]">{c.visa.required ? c.visa.type : "Not required"}</div>
                  </div>
                </div>
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#3a2c22]/10 bg-[#3a2c22]/[0.045] px-3 py-2.5">
                  <Waypoints size={13} className="mt-0.5 shrink-0 text-[#a0661a]" />
                  <p className="text-[11.5px] leading-relaxed text-[#6b5948]">{c.dataPoint}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-5 text-[11.5px] leading-relaxed text-[#8d7a65]">
            Corridor facts come from the v2.0 source register (S-01 to S-15), accessed 22 Dec 2026. Typical quote values are
            illustrative planning figures, not offers.
          </p>
        </div>
      </section>

      {/* ============================================================ PRICING */}
      <section id="pricing" className="relative mx-auto max-w-[1240px] px-5 py-20 sm:px-8 sm:py-28">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <div className="mono-label text-[#a5461f]">05 · Transparent pricing</div>
            <h2 className="font-display mt-4 text-[42px] leading-[1.02] text-[#2b211a] sm:text-[56px]">
              The quote is the <span className="italic text-[#a0661a]">product.</span>
            </h2>
            <p className="mt-5 max-w-[480px] text-[15px] leading-relaxed text-[#5a493b]">
              Patients see every rupee of the journey before they commit: the hospital's published package, Nexura's 10%
              coordination fee, travel at cost plus 6%, visa fees, and a currency reserve that is capped at 1.5% and refunded
              if unused. The hospital's 10% partner commission is disclosed but never added to the patient's total.
            </p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {[
                { icon: Stethoscope, t: "Procedure packages", d: "Cardiac & orthopaedic, four hospitals, named surgeons" },
                { icon: Plane, t: "Travel & stay", d: "Two tiers, companions, airport pickup, hotel near the hospital" },
                { icon: FileCheck2, t: "Visa & documents", d: "Dated rules, checklist, a human check on every document" },
                { icon: Banknote, t: "Payments", d: "Licensed payment partner, permanent records, traceable refunds" },
              ].map((x) => (
                <div key={x.t} className="rounded-2xl border border-[#3a2c22]/10 bg-[#fbf7ee]/55 p-4">
                  <span className="grid h-9 w-9 place-items-center rounded-xl border border-[#b9502b]/20 bg-[#b9502b]/[0.07] text-[#a5461f]">
                    <x.icon size={16} />
                  </span>
                  <div className="mt-3 text-[13.5px] font-semibold text-[#2b211a]">{x.t}</div>
                  <div className="mt-1 text-[12px] leading-relaxed text-[#75624f]">{x.d}</div>
                </div>
              ))}
            </div>
            <Link href="/book" className="btn-primary mt-8">
              Build a live quote <ArrowRight size={16} />
            </Link>
          </div>

          {/* receipt-style example card */}
          <div className="glass-strong relative rounded-[28px] p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="mono-label text-[#a5461f]">Example · calculated live</div>
                <h3 className="font-display mt-2 text-[25px] leading-[1.05] text-[#2b211a]">
                  CABG at {EXAMPLE.hospitalName.replace("Vaidya Institute of Cardiac Sciences", "Vaidya Cardiac")}, Bengaluru
                </h3>
                <p className="mt-1.5 text-[12.5px] text-[#75624f]">East Africa corridor · Essential travel · 1 companion</p>
              </div>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-[#aa4136]/25 bg-[#aa4136]/[0.07] text-[#aa4136]">
                <HeartPulse size={19} />
              </span>
            </div>

            <div className="mt-6">
              {EXAMPLE.lines.map((l) => (
                <div key={l.key} className={`flex items-start justify-between gap-6 border-t border-dashed border-[#3a2c22]/16 py-3.5 ${l.kind === "info" ? "opacity-60" : ""}`}>
                  <div>
                    <div className="text-[13.5px] font-semibold text-[#3c2f25]">{l.label}</div>
                    <div className="mt-0.5 text-[11.5px] leading-relaxed text-[#8d7a65]">{l.detail}</div>
                  </div>
                  <div className="whitespace-nowrap font-mono text-[13px] text-[#2b211a]">
                    {l.kind === "info" ? "included" : usd(l.amountUsd)}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-end justify-between gap-4 border-t border-[#b9502b]/40 pt-5">
              <div>
                <div className="mono-label text-[#8d7a65]">Total, all-in</div>
                <div className="mt-1 text-[12px] text-[#75624f]">
                  Refundable hold today {usd(EXAMPLE.dueNowUsd)} · demo
                </div>
              </div>
              <div className="text-right">
                <div className="font-display text-[50px] leading-none text-[#2b211a]">{usd(EXAMPLE.totalUsd)}</div>
                <div className="mt-1 font-mono text-[11px] text-[#a5461f]">Currency reserve capped at {EXAMPLE.fxCapPct}%</div>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-dashed border-[#3a2c22]/16 pt-5">
              {[
                ["Nexura contribution", usd(EXAMPLE.contributionUsd)],
                ["Hospital commission", usd(EXAMPLE.commissionUsd)],
                ["Travel & visa", usd(EXAMPLE.travelTotalUsd + EXAMPLE.visaUsd)],
              ].map(([k, v]) => (
                <div key={k}>
                  <div className="mono-label !text-[9px] text-[#8d7a65]">{k}</div>
                  <div className="mt-1 font-mono text-[12.5px] text-[#3c2f25]">{v}</div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[11px] leading-relaxed text-[#8d7a65]">
              How contribution is derived: platform fee + hospital commission + travel handling + currency reserve − variable
              cost (4.1% of quote). A Comfort-tier example in the Gulf corridor prices at {usd(premium.totalUsd)} for a knee
              replacement with two companions.
            </p>
          </div>
        </div>
      </section>

      {/* ============================================================ TRUST */}
      <section id="trust" className="band-warm relative border-y border-[#3a2c22]/12 py-20 sm:py-28">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-[660px]">
              <div className="mono-label text-[#a5461f]">06 · Trust by design</div>
              <h2 className="font-display mt-4 text-[42px] leading-[1.02] text-[#2b211a] sm:text-[56px]">
                Trust is a control, not a promise.
              </h2>
            </div>
            <p className="max-w-[380px] text-[14px] leading-relaxed text-[#6f5d4c]">
              These controls run in the prototype today, not on a roadmap. Before real patient data enters, production adds
              managed infrastructure with row-level access controls, formal privacy notices, a data protection officer and an
              independent security audit.
            </p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TRUST.map((t) => (
              <div key={t.title} className="card card-hover p-6">
                <span className="grid h-11 w-11 place-items-center rounded-2xl border border-[#b9502b]/20 bg-[#b9502b]/[0.07] text-[#a5461f]">
                  <t.icon size={18} strokeWidth={1.8} />
                </span>
                <h3 className="mt-5 text-[15.5px] font-bold text-[#2b211a]">{t.title}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-[#6b5948]">{t.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 rounded-2xl border border-[#aa4136]/20 bg-[#aa4136]/[0.05] px-5 py-4">
            <span className="mono-label text-[#aa4136]">Red lines</span>
            {SAFEGUARDS.map((s) => (
              <span key={s} className="text-[12.5px] text-[#6e4b45]">✕ {s}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================================ EVIDENCE */}
      <section id="evidence" className="relative mx-auto max-w-[1240px] px-5 py-20 sm:px-8 sm:py-28">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.05fr]">
          <div>
            <div className="mono-label text-[#a5461f]">07 · The evidence base</div>
            <h2 className="font-display mt-4 text-[42px] leading-[1.02] text-[#2b211a] sm:text-[54px]">
              The numbers were rebuilt before the <span className="italic text-[#a0661a]">screens.</span>
            </h2>
            <p className="mt-5 max-w-[500px] text-[15px] leading-relaxed text-[#5a493b]">
              The v2.0 edition re-derived every financial claim in the original 410-page baseline from primary sources, dated
              each one, and logged 15 defects in the baseline. The result is a stricter plan: more cases to break even, lower
              margin, and a pilot designed to fail cheaply if the unit economics don't hold.
            </p>
            <div className="mt-8 grid grid-cols-2 gap-y-4 rounded-2xl border border-[#3a2c22]/10 bg-[#fbf7ee]/90 px-5 py-5 sm:grid-cols-5 sm:divide-x sm:divide-[#3a2c22]/10">
              {[
                ["466", "pages, v2.0"],
                ["410", "baseline pages kept"],
                ["9", "verification gates"],
                ["15", "defects logged"],
                ["36", "claims restated"],
              ].map(([n, l]) => (
                <div key={l} className="px-1 sm:px-4 sm:first:pl-0 sm:last:pr-0">
                  <div className="font-display text-[28px] leading-none text-[#2b211a]">{n}</div>
                  <div className="mt-1.5 text-[11.5px] leading-snug text-[#75624f]">{l}</div>
                </div>
              ))}
            </div>
            <div className="mt-8 rounded-2xl border border-[#3a2c22]/10 bg-[#fbf7ee]/60 p-5">
              <div className="flex items-center gap-2.5">
                <Globe2 size={16} className="text-[#b9502b]" />
                <span className="text-[13px] font-bold text-[#2b211a]">Market context · sourced and dated</span>
              </div>
              <div className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                {[
                  ["$26.95B", "India medical tourism market, 2026 (IMARC)"],
                  ["12.06%", "projected CAGR 2027–2035"],
                  ["5,07,244", "medical arrivals in 2025 · e-Medical 60,718"],
                  ["1 year", "e-Medical visa validity · multiple entry · 171 countries"],
                ].map(([v, l]) => (
                  <div key={l}>
                    <div className="font-display text-[30px] leading-none text-[#2b211a]">{v}</div>
                    <div className="mt-1 text-[12px] leading-relaxed text-[#75624f]">{l}</div>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[11px] leading-relaxed text-[#8d7a65]">
                Sources: IMARC Group; CNBC-TV18; The Hindu; ET TravelWorld — accessed 22 Dec 2026. Full register in the master PDF.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {EVIDENCE.map((e, i) => (
                <div key={e.l} className="card relative overflow-hidden p-6">
                  <div className="mono-label !text-[9px] text-[#a5461f]">/ 0{i + 1}</div>
                  <div className="font-display mt-4 text-[46px] leading-none text-[#2b211a]">{e.k}</div>
                  <div className="mt-2.5 text-[13px] font-bold text-[#a5461f]">{e.l}</div>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#75624f]">{e.s}</p>
                </div>
              ))}
            </div>
            <div className="card flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[#a0661a]/30 bg-[#a0661a]/[0.08] text-[#a0661a]">
                  <Clock3 size={19} />
                </span>
                <div>
                  <div className="text-[14px] font-bold text-[#2b211a]">From blueprint to evidence in one pilot</div>
                  <div className="mt-0.5 text-[12.5px] text-[#75624f]">
                    90–120 days · 50–100 accepted cases · gates G0 → G3 · stop rule if unit economics miss
                  </div>
                </div>
              </div>
              <Link href="/book" className="btn-ghost shrink-0">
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
                <div key={x.l} className="rounded-2xl border border-[#3a2c22]/10 bg-[#fbf7ee]/60 px-4 py-4 text-center">
                  <div className="font-display text-[32px] leading-none text-[#2b211a]">{x.n}</div>
                  <div className="mt-1.5 text-[11.5px] text-[#75624f]">{x.l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ CTA */}
      <section className="band-espresso relative overflow-hidden">
        {/* Warm luminous tornado embedded in the dark CTA band, centred behind
            the copy. A soft radial scrim above it keeps the headline crisp while
            the funnel glows through the band and fades at the edges. */}
        <InkBandVortex />
        <div aria-hidden className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(48%_58%_at_50%_50%,rgba(31,22,16,0.66),transparent_78%)]" />
        <div aria-hidden className="pointer-events-none absolute -left-24 top-1/2 z-[2] hidden h-[440px] w-[440px] -translate-y-1/2 rounded-full border border-[#f5e7d2]/10 md:block" />
        <div aria-hidden className="pointer-events-none absolute -left-10 top-1/2 z-[2] hidden h-[310px] w-[310px] -translate-y-1/2 rounded-full border border-dashed border-[#f5e7d2]/12 md:block" />
        <div aria-hidden className="pointer-events-none absolute -right-28 top-1/2 z-[2] hidden h-[400px] w-[400px] -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(226,150,92,0.22),transparent_66%)] md:block" />

        <div className="relative z-10 mx-auto max-w-[1240px] px-5 py-24 text-center sm:px-8 sm:py-32">
          <div className="mono-label text-[#e8b48d]">Start a care plan</div>
          <h2 className="font-display mx-auto mt-5 max-w-[820px] text-[46px] leading-[0.98] text-[#fdf6e8] sm:text-[68px]">
            See the whole journey for <span className="text-gradient-cream italic">one patient,</span> right now.
          </h2>
          <p className="mx-auto mt-6 max-w-[520px] text-[15.5px] leading-relaxed text-[#d9c8b2]">
            Build a live itemised quote in under two minutes. No account needed — you'll get a private case link you can
            return to on any device.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link href="/book" className="btn-cream !px-7 !py-4 !text-[15px]">
              Plan my care <ArrowRight size={17} />
            </Link>
            <Link href="/staff/login" className="btn-ghost-cream !py-4">
              Explore the staff console
            </Link>
          </div>
          <div className="mx-auto mt-10 flex max-w-[640px] flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12px] text-[#c9b6a0]">
            <span className="inline-flex items-center gap-1.5"><ScanLine size={13} className="text-[#e8a273]" /> Synthetic data only</span>
            <span className="inline-flex items-center gap-1.5"><Banknote size={13} className="text-[#e8a273]" /> No real payment is taken</span>
            <span className="inline-flex items-center gap-1.5"><Stethoscope size={13} className="text-[#e8a273]" /> No clinical advice given</span>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
