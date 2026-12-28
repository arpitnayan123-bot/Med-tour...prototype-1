import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Banknote,
  Check,
  ClipboardCheck,
  FileCheck2,
  HeartPulse,
  History,
  LockKeyhole,
  Plane,
  ScanLine,
  ShieldCheck,
  Stethoscope,
  Users,
  Waypoints,
} from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import HeroBackdrop from "@/components/HeroBackdrop";
import InkBandVortex from "@/components/InkBandVortex";
import JourneyRail from "@/components/JourneyRail";
import Faq from "@/components/Faq";
import MarketBenchmarks from "@/components/MarketBenchmarks";
import { CORRIDORS } from "@/lib/catalog-public";
import { computeQuote } from "@/lib/pricing";
import { PRICE_DISCLAIMER } from "@/lib/price-comparison";

const EXAMPLE = computeQuote({
  corridorId: "east-africa",
  procedureId: "cabg",
  hospitalId: "partner-cardiac",
  travelTier: "essential",
  companions: 1,
  departureCity: "Nairobi, Kenya",
});

const EXAMPLE_LINES = [
  { label: "Hospital charges — cardiac surgery package", detail: "Procedure, hospital stay and standard package inclusions", amountUsd: EXAMPLE.tariffUsd },
  { label: "Nexura care coordination", detail: "Quote, documents, visa file and your named coordinator", amountUsd: EXAMPLE.platformFeeUsd },
  { label: "Travel & stay", detail: "Flights, airport transfers, hotel near the hospital and local SIM", amountUsd: EXAMPLE.travelTotalUsd },
  { label: "Visa & document filing", detail: EXAMPLE.visa.required ? `${EXAMPLE.visa.type} · ${EXAMPLE.visa.validity}` : "Domestic / NRI document check", amountUsd: EXAMPLE.visaUsd },
];
const EXAMPLE_TOTAL = EXAMPLE_LINES.reduce((sum, line) => sum + line.amountUsd, 0);

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

const PROBLEMS = [
  {
    n: "01",
    title: "The quote arrives as a screenshot",
    body: "Patients compare forwards with no breakdown, no version and no way to tell what is hospital charges, coordination fee or travel. Trust dies in the gaps.",
  },
  {
    n: "02",
    title: "Money moves before anyone can explain it",
    body: "Cash wires, unclear exchange rates and charges nobody explained. When something goes wrong, it is hard to see what was paid for.",
  },
  {
    n: "03",
    title: "Care stops at the airport",
    body: "No recovery milestones, no signed fit-to-fly, no follow-up owner. The journey becomes a series of handoffs between personal phones and notebooks.",
  },
];

const TRUST_SUMMARY = [
  { icon: LockKeyhole, title: "Secure access", body: "Your care file opens with a private link. Staff sign-in is separate and only for authorised people." },
  { icon: FileCheck2, title: "Verified documents", body: "A person checks every report and passport page; you see what is pending, verified or needs attention." },
  { icon: ClipboardCheck, title: "Recorded consent", body: "We ask before sharing your records with a hospital or partner, and you can withdraw consent." },
  { icon: Users, title: "Role-based permissions", body: "Only the people whose role requires it can see your file — your coordinator, treating clinicians and a hospital you agree to share with." },
  { icon: History, title: "Audit history", body: "Access and changes are recorded, so you can ask what happened to your file and when." },
];

const TRUST_ASSURANCES = [
  { title: "Hospitals see only shared cases", body: "A hospital or partner sees only the case you have agreed to share with them, and only what that care needs." },
  { title: "Staff access is role-based", body: "Coordinators, clinicians and support staff each see only what their role requires." },
  { title: "Consent is recorded and withdrawable", body: "You can see what you agreed to, and withdraw consent. We explain what changes for your care." },
  { title: "Changes are logged", body: "Access and changes are kept in an audit history so questions can be answered accurately." },
  { title: "Payments through a licensed partner", body: "When payments go live, they route through a licensed payment partner. Nexura does not hold or pool patient funds." },
  { title: "Prices stay indicative until confirmed", body: "No figure is published without a verified source and date. A final quote comes after a clinician reviews your records." },
];

const RED_LINES = [
  "No AI diagnosis, prescription or automated clinical decisions",
  "No visa approval guaranteed",
  "No patient funds held or pooled by Nexura",
  "No price published without a verified source and date",
  "No complication cover described as insurance unless a licensed insurer or TPA underwrites it",
  "No emergency guidance delayed by a portal reply",
];

const CARE_PREVIEW = [
  {
    icon: HeartPulse,
    title: "Recovery & fit-to-fly",
    status: "Prototype · verification in progress",
    statusClass: "status-pilot",
    body: "Recovery has a plan, a named owner and a next review date — verified recovery partners, physiotherapy, nutrition and accessibility support, licensed clinical observations, and a fit-to-fly decision signed by a credentialed clinician.",
    points: ["No unsigned “cleared to fly”", "Verified recovery partner facilities", "Red flags route to a human first"],
  },
  {
    icon: Stethoscope,
    title: "Chronic care",
    status: "Planned pathway",
    statusClass: "status-future",
    body: "Online-first follow-up that starts with one validated condition: scheduled virtual reviews, home monitoring only where appropriate, medication review by an authorised prescriber and clear escalation when something changes.",
    points: ["One validated condition first", "No automated clinical decisions", "Outcome measures with dates and missing-data reasons"],
  },
  {
    icon: ShieldCheck,
    title: "Child development & mental health",
    status: "Planned pathway",
    statusClass: "status-future",
    body: "A verified multidisciplinary partner, guardian consent plus age-appropriate child assent, parent coaching and school collaboration only with specific consent — with safeguarding and additional data protection from first contact.",
    points: ["Assessment, sessions and programme priced separately", "School collaboration only with specific consent", "Named safeguarding lead and after-hours route"],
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
  "Verified prices only — or request a quote",
  "e-Medical visa · 1 year · multiple entry",
  "Bengaluru · Chennai",
];

export default function LandingPage() {
  return (
    <main className="relative overflow-hidden">
      <SiteNav />

      {/* ============================================================ HERO */}
      <section className="relative overflow-hidden">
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
                  Nexura helps you plan treatment abroad: one itemised quote, clinical review by licensed clinicians, your
                  visa file, travel and stay, recovery and follow-up — all inside one secure care file.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3 sm:mt-8">
                  <Link href="/book" className="btn-primary btn-lg">
                    Plan my care <ArrowRight size={17} strokeWidth={2.4} />
                  </Link>
                  <Link href="/pricing" className="btn-ghost btn-lg">
                    See how pricing works
                  </Link>
                  <Link href="/staff/login" className="group px-1 text-[13px] font-semibold text-[#9c3f1d] underline-offset-4 hover:text-[#7e3114] hover:underline">
                    Staff sign in <span className="inline-block transition-transform duration-200 group-hover:translate-x-0.5">→</span>
                  </Link>
                </div>

                <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2.5 sm:mt-7">
                  {["One itemised quote, reviewed line by line", "Request a verified quote — no payment taken today", "One care team, from enquiry to follow-up"].map((t) => (
                    <span key={t} className="inline-flex items-center gap-1.5 text-[12px] font-medium tracking-[0.002em] text-[#3c5060]">
                      <BadgeCheck size={14} className="shrink-0 text-[#0e6b66]" /> {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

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
            Planning treatment abroad often means forwarded PDFs, unclear totals and handoffs between personal phones.
            Nexura brings the quote, clinical review, documents, travel and follow-up into one clear, secure care file —
            so you know what is happening, what it costs and who is responsible.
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
              Tap a stage to see what you see, what Nexura does, what the hospital does — and what is recorded at each
              step.
            </p>
          </div>
          <div className="mt-12">
            <JourneyRail />
          </div>
          <div className="mt-9 flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-[520px] text-[12px] leading-relaxed text-[#5c7181]">
              Every stage has an owner and a next action. Clinical decisions stay with licensed clinicians; coordinators
              coordinate, and your care file keeps the record.
            </p>
            <Link href="/book" className="btn-primary btn-md">
              Start a care request <ArrowRight size={16} />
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

      {/* ============================================================ TRUST SUMMARY */}
      <section id="trust-summary" className="band-warm relative border-y border-[#152531]/[0.08] py-24 sm:py-32">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="max-w-[780px]">
            <div className="mono-label text-[#a5461f]">04 · Built around trust</div>
            <h2 className="display-section mt-5 text-[#152531]">
              You shouldn&apos;t need to understand technology to know your records are <span className="italic text-[#a5461f]">handled carefully.</span>
            </h2>
            <p className="lede mt-6 max-w-[640px]">
              Nexura coordinates your care file, quotes, documents, travel and follow-up. Hospitals and licensed clinicians
              provide examination, treatment and every clinical decision. Here is how the file is kept safe and clear.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {TRUST_SUMMARY.map((t) => (
              <div key={t.title} className="card card-hover p-6">
                <span className="grid h-11 w-11 place-items-center rounded-2xl border border-[#0b2545]/15 bg-[#0b2545]/[0.05] text-[#0b2545]">
                  <t.icon size={18} strokeWidth={1.8} />
                </span>
                <h3 className="mt-5 text-[14.5px] font-bold tracking-[-0.005em] text-[#152531]">{t.title}</h3>
                <p className="mt-2.5 text-[13px] leading-[1.68] text-[#465a6a]">{t.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 rounded-2xl border border-[#152531]/[0.08] bg-[#f7fbfd]/75 px-5 py-4 text-[12.5px] leading-relaxed text-[#3c5060]">
            <span className="mono-label text-[#0b2545]">What Nexura does</span>
            <span>Coordinates your care file, itemised quotes, document checks, visa file, travel and follow-up.</span>
            <span className="mono-label text-[#0b2545]">What hospitals provide</span>
            <span>Examination, surgery, treatment, clinical observations and fit-to-fly decisions by licensed clinicians.</span>
          </div>
        </div>
      </section>

      {/* ============================================================ CORRIDORS */}
      <section id="corridors" className="relative mx-auto max-w-[1240px] px-5 py-24 sm:px-8 sm:py-32">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-[640px]">
            <div className="mono-label text-[#a5461f]">05 · Corridors</div>
            <h2 className="display-section mt-5 text-[#152531]">
              Six care corridors. <span className="italic text-[#a5461f]">One clear file.</span>
            </h2>
          </div>
          <p className="max-w-[380px] text-[14px] leading-[1.72] text-[#4c6070]">
            Each corridor carries its own dated visa rules, language support and travel planning. The first planned route
            is East Africa into Bengaluru and Chennai.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CORRIDORS.map((c, i) => (
            <div key={c.id} className={`card card-hover relative overflow-hidden p-6 ${i === 0 ? "!border-[#b9502b]/45" : ""}`}>
              {i === 0 && (
                <div className="absolute right-5 top-5 rounded-full bg-gradient-to-b from-[#0c4e4a] to-[#0e6b66] px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.08em] text-[#f9fcfe]">FIRST ROUTE</div>
              )}
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.accent }} />
                <h3 className="font-display text-[28px] leading-none text-[#152531]">{c.name}</h3>
              </div>
              <div className="mt-2 font-mono text-[10.5px] tracking-[0.08em] text-[#5c7181]">{c.short}</div>
              <p className="mt-4 min-h-[72px] text-[13px] leading-[1.68] text-[#3c5060]">{c.summary}</p>
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#152531]/[0.08] pt-4">
                <div>
                  <div className="mono-label text-[#5c7181]">Visa</div>
                  <div className="mt-1 text-[13px] font-semibold text-[#a5461f]">{c.visa.required ? c.visa.type : "Not required"}</div>
                </div>
                <div>
                  <div className="mono-label text-[#5c7181]">Support</div>
                  <div className="mt-1 text-[13px] font-semibold text-[#22343f]">{c.languages.slice(0, 2).join(" · ")}</div>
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
          Visa rules change. We check the current rules against your passport and hospital appointment before you file.
          A visa outcome is never guaranteed.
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
                You see the costs before you decide: hospital charges, Nexura&apos;s coordination fee, travel and stay, visa
                and document filing, and any other applicable charges — set out line by line. No payment is taken today.
              </p>
              <div className="mt-9 grid gap-3 sm:grid-cols-2">
                {[
                  { icon: Stethoscope, t: "Hospital packages", d: "Cardiac and orthopaedic procedures, with provider details confirmed in your quote" },
                  { icon: Plane, t: "Travel & stay", d: "Flights, companion options, airport pickup and a hotel near the hospital" },
                  { icon: FileCheck2, t: "Visa & documents", d: "Dated rules, checklist and a human check on every document" },
                  { icon: Banknote, t: "Payments", d: "When live, through a licensed payment partner — never held by Nexura" },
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
                  Request a verified quote <ArrowRight size={16} />
                </Link>
                <Link href="/pricing" className="btn-ghost btn-md">
                  Compare UK · Turkey · India
                </Link>
              </div>
              <p className="mt-4 max-w-[460px] text-[11.5px] leading-relaxed text-[#5c7181]">
                {PRICE_DISCLAIMER} A final quote is confirmed from your records and the treating clinician&apos;s plan.
              </p>
            </div>

            {/* patient-facing example quote */}
            <div className="glass-strong relative rounded-[28px] p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="mono-label text-[#a5461f]">Example · patient quote</div>
                  <h3 className="font-display mt-2.5 text-[25px] leading-[1.06] text-[#152531]">
                    CABG in Bengaluru
                  </h3>
                  <p className="mt-2 text-[12.5px] text-[#566b7b]">East Africa corridor · Essential travel · 1 companion</p>
                </div>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-[#aa4136]/25 bg-[#aa4136]/[0.07] text-[#aa4136]">
                  <HeartPulse size={19} />
                </span>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="status-chip status-next">Illustrative quote</span>
                <span className="text-[11px] text-[#5c7181]">Final quote after clinical review</span>
              </div>

              <div className="mt-4">
                {EXAMPLE_LINES.map((l) => (
                  <div key={l.label} className="flex items-start justify-between gap-6 border-t border-dashed border-[#152531]/[0.14] py-3.5">
                    <div>
                      <div className="text-[13.5px] font-semibold text-[#22343f]">{l.label}</div>
                      <div className="mt-0.5 text-[11.5px] leading-relaxed text-[#5c7181]">{l.detail}</div>
                    </div>
                    <div className="whitespace-nowrap font-mono text-[13px] text-[#152531]">{usd(l.amountUsd)}</div>
                  </div>
                ))}
              </div>

              <div className="flex items-end justify-between gap-4 border-t border-[#b9502b]/40 pt-5">
                <div>
                  <div className="mono-label text-[#5c7181]">Indicative total</div>
                  <div className="mt-1.5 text-[12px] text-[#566b7b]">No payment taken today · prototype example</div>
                </div>
                <div className="text-right">
                  <div className="font-display text-[50px] leading-none text-[#152531]">{usd(EXAMPLE_TOTAL)}</div>
                  <div className="mt-1.5 font-mono text-[10.5px] font-medium tracking-[0.02em] text-[#a5461f]">Final quote after clinical review</div>
                </div>
              </div>

              <p className="mt-5 text-[11px] leading-[1.7] text-[#5c7181]">
                This example is illustrative. Your itemised quote will set out hospital charges, the Nexura coordination
                fee, travel and stay, visa and document filing, taxes and any other applicable charges before you decide.
              </p>
            </div>
          </div>

          {/* published market benchmarks — separate from Nexura's verified-quote table */}
          <MarketBenchmarks />
        </div>
      </section>

      {/* ============================================================ TRUST */}
      <section id="trust" className="relative mx-auto max-w-[1240px] px-5 py-24 sm:px-8 sm:py-32">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-[660px]">
            <div className="mono-label text-[#a5461f]">07 · Trust by design</div>
            <h2 className="display-section mt-5 text-[#152531]">
              Clear rules, <span className="italic text-[#a5461f]">in plain language.</span>
            </h2>
          </div>
          <p className="max-w-[380px] text-[14px] leading-[1.72] text-[#4c6070]">
            This is a prototype with illustrative data. Before real patient records enter, production adds formal privacy
            notices, a data protection officer and an independent security review.
          </p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TRUST_ASSURANCES.map((t) => (
            <div key={t.title} className="card card-hover p-7">
              <span className="grid h-11 w-11 place-items-center rounded-2xl border border-[#0b2545]/15 bg-[#0b2545]/[0.05] text-[#0b2545]">
                <ShieldCheck size={18} strokeWidth={1.8} />
              </span>
              <h3 className="mt-5 text-[15px] font-bold tracking-[-0.005em] text-[#152531]">{t.title}</h3>
              <p className="mt-2.5 text-[13.5px] leading-[1.7] text-[#465a6a]">{t.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-[#aa4136]/20 bg-[#aa4136]/[0.05] px-5 py-4">
          <span className="mono-label text-[#aa4136]">Red lines</span>
          {RED_LINES.map((s) => (
            <span key={s} className="text-[12.5px] text-[#75494c]">✕ {s}</span>
          ))}
        </div>
      </section>

      {/* ============================================================ FAQ */}
      <section id="faq" className="relative mx-auto max-w-[1240px] px-5 py-24 sm:px-8 sm:py-32">
        <div className="grid gap-10 lg:grid-cols-[0.78fr_1.22fr]">
          <div>
            <div className="mono-label text-[#a5461f]">08 · In the open</div>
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
            Request a verified quote in under two minutes. No account needed — you&apos;ll get a private care-file link you
            can return to on any device. No sales call, no pressure.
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
            {PRICE_DISCLAIMER} Nexura coordinates planned care only — in an emergency, contact your local emergency services
            immediately.
          </p>
          <div className="mx-auto mt-8 flex max-w-[700px] flex-wrap items-center justify-center gap-x-7 gap-y-2.5 text-[12px] text-[#b6cad9]">
            <span className="inline-flex items-center gap-1.5"><ScanLine size={13} className="text-[#e8a273]" /> Illustrative data only</span>
            <span className="inline-flex items-center gap-1.5"><Banknote size={13} className="text-[#e8a273]" /> No real payment is taken</span>
            <span className="inline-flex items-center gap-1.5"><Stethoscope size={13} className="text-[#e8a273]" /> No clinical advice given</span>
          </div>
          <Link href="/staff/login" className="mt-6 inline-block text-[12.5px] font-semibold text-[#e8b48d] underline-offset-4 hover:underline">
            Staff or partner sign in →
          </Link>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
