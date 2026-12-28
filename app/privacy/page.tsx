import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
  FileCheck2,
  HeartPulse,
  LockKeyhole,
  RotateCcw,
  ShieldAlert,
  Stethoscope,
} from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import { PRICE_DISCLAIMER, REQUEST_QUOTE_LABEL } from "@/lib/price-comparison";

export const metadata: Metadata = {
  title: "Privacy, terms & refunds · Nexura",
  description:
    "How Nexura handles care-request information, consent and privacy requests; the terms of this prototype; refund guidance; and how to reach the care team.",
};

const JUMP_LINKS = [
  { href: "#privacy", label: "Privacy & records" },
  { href: "#terms", label: "Terms of use" },
  { href: "#refunds", label: "Refunds" },
  { href: "#contact", label: "Contact & support" },
];

const PRIVACY_POINTS = [
  {
    title: "What you share",
    body: "When you start a care request: your name, contact details and country of residence, the care you are asking about, reports you choose to upload, and messages with your care team.",
  },
  {
    title: "How it is used",
    body: "To prepare an indicative quote, seek a hospital opinion, coordinate travel and visa support, and keep a record of your care journey. We do not sell your information or use it for automated clinical decisions.",
  },
  {
    title: "Who can see it",
    body: "You, your coordinator, treating clinicians, and a hospital or partner only where you agree to share and only what that care needs. Access and changes are recorded in your care file.",
  },
  {
    title: "Your choices",
    body: "You can withdraw consent or request erasure from your private care file, and ask your coordinator for a copy of your record. Withdrawing consent may affect what we can coordinate; your coordinator explains what changes first.",
  },
];

const TERMS_POINTS = [
  {
    title: "Prototype, not a medical provider",
    body: "This is a prototype of a care-coordination service. Nexura is not a hospital, clinic, insurer or travel agency. It organises the care file, quote, travel, recovery and follow-up; licensed hospitals, surgeons and clinicians provide care.",
  },
  {
    title: "No medical advice or emergency service",
    body: "Nothing on this site is medical advice, diagnosis or treatment. Clinical decisions rest with registered clinicians and the treating hospital. Nexura does not provide emergency care — in an emergency, contact local emergency services immediately.",
  },
  {
    title: "Prices stay indicative until confirmed",
    body: `Nexura prices are indicative until a treating clinician and provider confirm a final quote from your records. If a price is not verified with a source, date and scope, it reads “${REQUEST_QUOTE_LABEL}” — never zero and never an estimate. ${PRICE_DISCLAIMER}`,
  },
  {
    title: "Published market guide prices",
    body: "Figures in “Comparing markets” are publicly published provider guide prices, kept in the currency and basis each market publishes and marked with the date checked. They are not Nexura offers, are not like-for-like, and are not a ranking.",
  },
  {
    title: "Payments and complication cover",
    body: "No payment is taken in this prototype. When payments go live, they route through a licensed payment partner — Nexura does not hold or pool patient funds. Complication cover is offered only where a licensed insurer or TPA underwrites it.",
  },
];

export default function PrivacyPage() {
  return (
    <main className="relative overflow-hidden">
      <SiteNav />

      {/* hero */}
      <section className="hero-glow relative border-b border-[#152531]/[0.06] pb-14 pt-32 sm:pb-16 sm:pt-40">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="max-w-[780px] animate-fade-up">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/70 bg-white/55 py-1.5 pl-3 pr-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_12px_26px_-22px_rgba(10,38,60,0.5)] backdrop-blur-md">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#0e6b66]" />
              <span className="text-[12px] font-medium tracking-[0.005em] text-[#3c5060]">
                Privacy · terms · refunds · contact
              </span>
            </div>
            <h1 className="hero-title mt-7 max-w-[760px] text-[#152531]">
              Clear answers, <span className="text-gradient italic">before you share anything.</span>
            </h1>
            <p className="lede mt-6 max-w-[640px]">
              What happens to your information, what this prototype is — and is not — and how to reach the care team when
              you need a person.
            </p>
          </div>
          <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-2.5">
            {JUMP_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="rounded-full border border-[#152531]/12 bg-white/60 px-4 py-1.5 text-[12.5px] font-semibold text-[#22343f] backdrop-blur-md transition-colors hover:border-[#b9502b]/30 hover:text-[#9c3f1d]"
              >
                {l.label}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 sm:py-20">
        <div className="rounded-2xl border border-[#b9502b]/20 bg-[#b9502b]/[0.055] px-5 py-4 sm:px-6">
          <p className="text-[12.5px] leading-[1.7] text-[#6b4a1c]">
            <b className="font-semibold text-[#7e3114]">Prototype notice.</b> This public prototype demonstrates the care
            journey only. Please use test details and do not upload real medical reports or enter sensitive health
            information. When the live service opens, its formal privacy notice will be published before real patient
            records are accepted.
          </p>
        </div>

        {/* privacy */}
        <section id="privacy" aria-labelledby="privacy-heading" className="mt-14 scroll-mt-24">
          <div className="flex items-start gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-[#0e6b66]/20 bg-[#0e6b66]/[0.07] text-[#0e6b66]">
              <LockKeyhole size={19} strokeWidth={1.8} aria-hidden />
            </span>
            <div>
              <div className="mono-label text-[#0e6b66]">01 · Privacy</div>
              <h2 id="privacy-heading" className="display-section mt-2 !text-[34px] sm:!text-[42px] text-[#152531]">
                Your records, <span className="italic text-[#a5461f]">on your terms.</span>
              </h2>
            </div>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {PRIVACY_POINTS.map((p) => (
              <div key={p.title} className="card p-6">
                <h3 className="text-[14.5px] font-bold text-[#152531]">{p.title}</h3>
                <p className="mt-2 text-[13px] leading-[1.7] text-[#4c6070]">{p.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px]">
            <span className="inline-flex items-center gap-1.5 text-[#4c6070]">
              <FileCheck2 size={14} className="text-[#0e6b66]" aria-hidden /> Consent and access changes are recorded
            </span>
            <Link href="/case" className="font-semibold text-[#a5461f] underline-offset-4 hover:underline">
              Open your care file to raise a privacy request →
            </Link>
          </div>
        </section>

        {/* terms */}
        <section id="terms" aria-labelledby="terms-heading" className="mt-16 scroll-mt-24 border-t border-[#152531]/[0.08] pt-14">
          <div className="flex items-start gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-[#b9502b]/20 bg-[#b9502b]/[0.07] text-[#a5461f]">
              <Stethoscope size={19} strokeWidth={1.8} aria-hidden />
            </span>
            <div>
              <div className="mono-label text-[#a5461f]">02 · Terms</div>
              <h2 id="terms-heading" className="display-section mt-2 !text-[34px] sm:!text-[42px] text-[#152531]">
                Plain rules, <span className="italic text-[#a5461f]">no small print.</span>
              </h2>
            </div>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {TERMS_POINTS.map((p) => (
              <div key={p.title} className="card p-6">
                <h3 className="text-[14.5px] font-bold text-[#152531]">{p.title}</h3>
                <p className="mt-2 text-[13px] leading-[1.7] text-[#4c6070]">{p.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* refunds */}
        <section id="refunds" aria-labelledby="refunds-heading" className="mt-16 scroll-mt-24 border-t border-[#152531]/[0.08] pt-14">
          <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12">
            <div>
              <div className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-[#96580f]/20 bg-[#96580f]/[0.07] text-[#96580f]">
                  <RotateCcw size={19} strokeWidth={1.8} aria-hidden />
                </span>
                <div>
                  <div className="mono-label text-[#96580f]">03 · Refunds</div>
                  <h2 id="refunds-heading" className="display-section mt-2 !text-[34px] sm:!text-[42px] text-[#152531]">
                    Refunds, <span className="italic text-[#a5461f]">without the runaround.</span>
                  </h2>
                </div>
              </div>
              <p className="mt-5 text-[13.5px] leading-[1.75] text-[#4c6070]">
                No payment is collected in this prototype, so no refund can arise here. When payments go live, the route
                stays visible in your care file.
              </p>
            </div>
            <div className="space-y-3">
              {[
                {
                  icon: Banknote,
                  title: "If a payment is made later",
                  body: "Payments will run through a licensed payment partner — Nexura does not hold or pool patient funds. A refund is paid back through that partner once approved.",
                },
                {
                  icon: RotateCcw,
                  title: "How a refund request works",
                  body: "Message your coordinator from your private care file or ask in your care thread. The care team reviews the request, and the decision, amount and reason are recorded on your timeline.",
                },
                {
                  icon: FileCheck2,
                  title: "What your final quote will say",
                  body: "Before anything is paid, the final itemised quote sets out hospital charges, the Nexura coordination fee, travel and stay, visa and document filing, taxes and any other applicable charges — plus the cancellation and refund terms that apply.",
                },
              ].map((item) => (
                <div key={item.title} className="card flex gap-4 p-5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#152531]/12 bg-[#152531]/[0.04] text-[#22343f]">
                    <item.icon size={16} strokeWidth={1.8} aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-[14px] font-semibold text-[#152531]">{item.title}</h3>
                    <p className="mt-1.5 text-[12.5px] leading-[1.7] text-[#4c6070]">{item.body}</p>
                  </div>
                </div>
              ))}
              <p className="text-[12px] leading-relaxed text-[#5c7181]">
                The same guidance sits with the exception paths on the{" "}
                <Link href="/care#exceptions" className="font-semibold text-[#a5461f] underline-offset-4 hover:underline">
                  care pathways page
                </Link>{" "}
                and in the payments section of your private care file.
              </p>
            </div>
          </div>
        </section>

        {/* contact */}
        <section id="contact" aria-labelledby="contact-heading" className="mt-16 scroll-mt-24 border-t border-[#152531]/[0.08] pt-14">
          <div className="flex items-start gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-[#0b5d7a]/20 bg-[#0b5d7a]/[0.07] text-[#0b5d7a]">
              <HeartPulse size={19} strokeWidth={1.8} aria-hidden />
            </span>
            <div>
              <div className="mono-label text-[#0b5d7a]">04 · Contact &amp; support</div>
              <h2 id="contact-heading" className="display-section mt-2 !text-[34px] sm:!text-[42px] text-[#152531]">
                Reach a person, <span className="italic text-[#a5461f]">not a queue.</span>
              </h2>
            </div>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              {
                title: "Already have a care file",
                body: "Open it with your case reference and private token, then message your coordinator in the care thread.",
                href: "/case",
                cta: "Open your care file",
              },
              {
                title: "Starting a new enquiry",
                body: "Share your care need and reports. A coordinator receives your request and confirms the next step.",
                href: "/book",
                cta: "Plan my care",
              },
              {
                title: "Staff and care partners",
                body: "Authorised staff and care partners sign in separately to access the care workspace.",
                href: "/staff/login",
                cta: "Staff or partner sign in",
              },
            ].map((item) => (
              <div key={item.title} className="card flex flex-col p-6">
                <h3 className="text-[14.5px] font-bold text-[#152531]">{item.title}</h3>
                <p className="mt-2 flex-1 text-[13px] leading-[1.7] text-[#4c6070]">{item.body}</p>
                <Link
                  href={item.href}
                  className="mt-5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#a5461f] underline-offset-4 hover:underline"
                >
                  {item.cta} <ArrowUpRight size={14} aria-hidden />
                </Link>
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#aa4136]/20 bg-[#aa4136]/[0.055] px-5 py-4">
            <ShieldAlert size={17} className="mt-0.5 shrink-0 text-[#aa4136]" aria-hidden />
            <p className="text-[12.5px] leading-[1.7] text-[#6d3b35]">
              <b className="font-semibold text-[#8c3229]">Medical emergency?</b> Nexura coordinates planned care only. If
              you think you are having a medical emergency, contact your local emergency services immediately — do not
              wait for a reply in the portal.
            </p>
          </div>
        </section>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-[#152531]/[0.08] pt-8">
          <p className="max-w-[560px] text-[12.5px] leading-relaxed text-[#5c7181]">
            Still have a question? Start with your reports and ask your coordinator — or read the{" "}
            <Link href="/#faq" className="font-semibold text-[#a5461f] underline-offset-4 hover:underline">
              frequently asked questions
            </Link>
            .
          </p>
          <Link href="/book" className="btn-primary btn-md">
            Plan my care <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      </div>

      <SiteFooter />
    </main>
  );
}
