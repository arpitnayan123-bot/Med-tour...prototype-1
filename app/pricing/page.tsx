import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Banknote,
  ClipboardCheck,
  FileCheck2,
  Landmark,
  ScrollText,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import PriceComparison from "@/components/PriceComparison";
import {
  PRICE_APPROVAL_STEPS,
  PRICE_DATA_REVIEWED,
  PRICE_DISCLAIMER,
  PRICE_RULES,
  PRICE_TYPE_LABEL,
  SOURCE_REGISTER_FIELDS,
  VERIFICATION_REGISTER,
  pricePublicationStats,
} from "@/lib/price-comparison";

export const metadata: Metadata = {
  title: "Pricing transparency — UK, Turkey & India · Nexura",
  description:
    "Disease-by-disease indicative price comparison for the UK, Turkey and India — every price verified, sourced and dated, or shown as “Request a verified quote”. Indicative prices — final quote after clinical review.",
};

const FEE_COMPONENTS = [
  {
    icon: Stethoscope,
    title: "Hospital package",
    type: "Package price — scope as listed",
    body: "Procedure, named surgeon, hospital stay, standard implant or consumables and listed diagnostics, as confirmed by the hospital and treating clinician.",
  },
  {
    icon: BadgeCheck,
    title: "Nexura coordination fee",
    type: "Shown separately · prototype model 10% of hospital package",
    body: "Care file, itemised quote, document verification, visa file coordination, travel planning and a named coordinator. The final fee schedule is confirmed before launch.",
  },
  {
    icon: ArrowUpRight,
    title: "Travel & stay",
    type: "Pass-through at cost + 6% handling (prototype)",
    body: "Flights, airport transfers, stay near the hospital and companion travel, each itemised in the quote. Companion travel is estimated separately.",
  },
  {
    icon: FileCheck2,
    title: "Visa & document filing",
    type: "Pass-through · corridor-specific",
    body: "Government fees and filing support for the applicable visa route, or identity/document verification for domestic and NRI patients.",
  },
  {
    icon: Landmark,
    title: "Currency reserve",
    type: "Prototype cap 1.5% · unused reserve refunded",
    body: "A disclosed reserve for exchange-rate movement, capped and shown on the quote. Any unused part is returned after final settlement.",
  },
  {
    icon: Users,
    title: "Hospital partner commission",
    type: "Disclosed separately · never added to your total",
    body: "In the prototype model, 10% of the hospital tariff paid by the hospital partner. It is shown for transparency and is not a charge to the patient.",
  },
  {
    icon: ScrollText,
    title: "Taxes",
    type: "Shown separately in the final quote",
    body: "Applicable taxes and levies are stated on the final hospital invoice and quote; they are never hidden inside a headline number.",
  },
  {
    icon: ShieldCheck,
    title: "Complication cover",
    type: "Only via a licensed insurer or TPA",
    body: "Cover appears in a quote only where a licensed insurer or TPA underwrites it, with eligibility, limits, exclusions, waiting periods and claims steps published.",
  },
];

const TYPE_ORDER: (keyof typeof PRICE_TYPE_LABEL)[] = ["starting_from", "indicative", "package", "final_quote"];

export default function PricingPage() {
  const stats = pricePublicationStats();

  return (
    <main className="relative overflow-hidden">
      <SiteNav />

      {/* hero */}
      <section className="hero-glow relative border-b border-[#152531]/[0.06] pb-16 pt-32 sm:pb-20 sm:pt-40">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:items-end">
            <div className="animate-fade-up">
              <div className="inline-flex items-center gap-2.5 rounded-full border border-white/70 bg-white/55 py-1.5 pl-3 pr-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_12px_26px_-22px_rgba(10,38,60,0.5)] backdrop-blur-md">
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#0e6b66]" />
                <span className="text-[12px] font-medium tracking-[0.005em] text-[#3c5060]">
                  UK · Turkey · India · price data reviewed {PRICE_DATA_REVIEWED}
                </span>
              </div>
              <h1 className="hero-title mt-7 max-w-[720px] text-[#152531]">
                Every cost in the open. <span className="text-gradient italic">Nothing guessed.</span>
              </h1>
              <p className="lede mt-6 max-w-[600px]">
                A disease-by-disease comparison of indicative treatment prices across the UK, Turkey and India — with scope,
                inclusions, exclusions and verification shown beside every figure. If a price has not been verified, we say
                so plainly: <b className="font-semibold text-[#152531]">Request a verified quote.</b>
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/book" className="btn-primary btn-lg">
                  Plan my care <ArrowRight size={17} aria-hidden />
                </Link>
                <a href="#rules" className="btn-ghost btn-lg">
                  Read the pricing rules
                </a>
              </div>
            </div>

            <div className="glass-strong rounded-[28px] p-6 sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <span className="mono-label text-[#0e6b66]">Verification status</span>
                <span className="status-chip status-pending">Live count</span>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-4">
                <div>
                  <div className="font-display text-[42px] leading-none text-[#152531]">{stats.procedures}</div>
                  <div className="mt-1.5 text-[11.5px] leading-snug text-[#566b7b]">procedures mapped</div>
                </div>
                <div>
                  <div className="font-display text-[42px] leading-none text-[#152531]">3</div>
                  <div className="mt-1.5 text-[11.5px] leading-snug text-[#566b7b]">country markets</div>
                </div>
                <div>
                  <div className="font-display text-[42px] leading-none text-[#152531]">
                    {stats.publishedCells}
                    <span className="text-[22px] text-[#5c7181]">/{stats.totalCells}</span>
                  </div>
                  <div className="mt-1.5 text-[11.5px] leading-snug text-[#566b7b]">prices verified &amp; published</div>
                </div>
              </div>
              <div className="mt-5 rounded-2xl border border-[#0b2545]/10 bg-[#0b2545]/[0.035] px-4 py-3.5">
                <p className="text-[12.5px] leading-relaxed text-[#3c5060]">
                  A price is published only when it has a source, date, clinical scope review, finance validation and approval.
                  Until then every cell shows <b className="font-semibold text-[#152531]">Request a verified quote</b>.
                </p>
              </div>
              <p className="mt-4 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#5c7181]">
                {PRICE_DISCLAIMER}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* comparison module */}
      <section className="relative mx-auto max-w-[1240px] px-5 py-16 sm:px-8 sm:py-20">
        <PriceComparison />
      </section>

      {/* what a final quote separates */}
      <section id="quote" className="band-warm relative border-y border-[#152531]/[0.08] py-20 sm:py-24">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="max-w-[760px]">
            <div className="mono-label text-[#a5461f]">What a final quote separates</div>
            <h2 className="display-section mt-4 text-[#152531]">
              One total. <span className="italic text-[#a5461f]">No hidden layer.</span>
            </h2>
            <p className="lede mt-5 max-w-[660px]">
              A headline price is not a journey. The final quote itemises the hospital package, Nexura&apos;s fee, travel, visa,
              taxes and any disclosed partner commission. Figures in this prototype are a working model, labelled as such.
            </p>
          </div>

          <div className="mt-11 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEE_COMPONENTS.map((f) => (
              <div key={f.title} className="card card-hover flex flex-col p-5">
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-[#0b2545]/15 bg-[#0b2545]/[0.05] text-[#0b2545]">
                  <f.icon size={17} strokeWidth={1.8} aria-hidden />
                </span>
                <h3 className="mt-4 text-[14px] font-bold text-[#152531]">{f.title}</h3>
                <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#0e6b66]">{f.type}</div>
                <p className="mt-2.5 text-[12.5px] leading-[1.7] text-[#4c6070]">{f.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border border-[#0b2545]/12 bg-[#f7fbfd]/80 px-5 py-4">
            <span className="mono-label text-[#0b2545]">Price types</span>
            {TYPE_ORDER.map((t) => (
              <span key={t} className="text-[12.5px] text-[#3c5060]">
                <b className="font-semibold text-[#152531]">{t.replace("_", " ")}</b> — {PRICE_TYPE_LABEL[t]}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* rules */}
      <section id="rules" className="relative mx-auto max-w-[1240px] scroll-mt-24 px-5 py-20 sm:px-8 sm:py-24">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-[680px]">
            <div className="mono-label text-[#0e6b66]">Pricing rules</div>
            <h2 className="display-section mt-4 text-[#152531]">
              What we will <span className="italic text-[#a5461f]">never</span> do with a number.
            </h2>
          </div>
          <p className="max-w-[380px] text-[13px] leading-[1.7] text-[#4c6070]">
            These rules govern every public price, quote and comparison — from how scope is matched to how a missing value is
            displayed.
          </p>
        </div>
        <ol className="mt-11 grid gap-x-8 gap-y-0 md:grid-cols-2">
          {PRICE_RULES.map((r, i) => (
            <li key={r.title} className="flex gap-4 border-t border-[#152531]/[0.09] py-4">
              <span className="mt-0.5 w-7 shrink-0 font-mono text-[10.5px] font-medium tracking-[0.1em] text-[#0e6b66]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="text-[13.5px] font-semibold text-[#152531]">{r.title}</h3>
                <p className="mt-1 text-[12.5px] leading-[1.7] text-[#4c6070]">{r.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* approval workflow */}
      <section id="workflow" className="band-warm relative border-y border-[#152531]/[0.08] py-20 sm:py-24">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="max-w-[720px]">
            <div className="mono-label text-[#0b5d7a]">Approval workflow</div>
            <h2 className="display-section mt-4 text-[#152531]">
              How a price earns its place.
            </h2>
            <p className="lede mt-5 max-w-[600px]">
              Eight controls sit between a raw tariff and a public number. No one approves their own price, and an expired
              source removes the row from publication.
            </p>
          </div>

          <ol className="mt-11 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PRICE_APPROVAL_STEPS.map((s) => (
              <li key={s.step} className="card p-5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[30px] leading-none text-[#b9502b]">{s.step}</span>
                  <span className="mono-label text-[9.5px] text-[#5c7181]">{s.owner}</span>
                </div>
                <h3 className="mt-3 text-[14px] font-semibold text-[#152531]">{s.title}</h3>
                <p className="mt-1.5 text-[12px] leading-[1.68] text-[#4c6070]">{s.detail}</p>
              </li>
            ))}
          </ol>

          <div className="mt-8 flex items-start gap-2.5 rounded-2xl border border-[#8a5a00]/25 bg-[#8a5a00]/[0.06] px-4 py-3.5">
            <BadgeCheck size={15} className="mt-0.5 shrink-0 text-[#8a5a00]" aria-hidden />
            <p className="text-[12px] leading-relaxed text-[#5f4a17]">
              <b className="font-semibold">Exception:</b> when scope comparison fails, the row is withheld until it is fixed.
              When in doubt, we do not publish a number.
            </p>
          </div>
        </div>
      </section>

      {/* verification register */}
      <section id="verification" className="relative mx-auto max-w-[1240px] scroll-mt-24 px-5 py-20 sm:px-8 sm:py-24">
        <div className="grid gap-10 lg:grid-cols-[0.86fr_1.14fr]">
          <div>
            <div className="mono-label text-[#0e6b66]">Verification register</div>
            <h2 className="display-section mt-4 text-[#152531]">
              Sources on the record.
            </h2>
            <p className="lede mt-5">
              Every source that will support a published price is logged with an owner, date and scope. Until a source is
              captured and approved here, the corresponding cells stay in the request state.
            </p>
            <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-[#0b2545]/12 bg-[#f7fbfd]/80 px-4 py-3.5">
              <ClipboardCheck size={15} className="mt-0.5 shrink-0 text-[#0b5d7a]" aria-hidden />
              <p className="text-[11.5px] leading-relaxed text-[#4c6070]">
                <b className="font-semibold text-[#152531]">Register fields:</b>{" "}
                <span className="font-mono text-[10.5px] text-[#526a7d]">{SOURCE_REGISTER_FIELDS.join(" · ")}</span>
              </p>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="hidden grid-cols-[104px_1.25fr_1fr_128px] gap-3 border-b border-[#152531]/10 bg-[#e9f2f7] px-5 py-3 md:grid">
              {["Source ID", "Source & scope", "Next step", "Status"].map((h) => (
                <span key={h} className="mono-label !text-[9.5px] text-[#4c6070]">{h}</span>
              ))}
            </div>
            <ul>
              {VERIFICATION_REGISTER.map((s) => (
                <li key={s.id} className="grid gap-2 border-b border-[#152531]/[0.07] px-5 py-4 last:border-b-0 md:grid-cols-[104px_1.25fr_1fr_128px] md:gap-3">
                  <span className="font-mono text-[11px] text-[#0b2545]">{s.id}</span>
                  <span>
                    <span className="block text-[13px] font-semibold text-[#152531]">{s.source}</span>
                    <span className="mt-0.5 block text-[11.5px] leading-relaxed text-[#5c7181]">{s.scope} · {s.kind} · {s.country}</span>
                  </span>
                  <span className="text-[12px] leading-relaxed text-[#4c6070]">{s.nextStep}</span>
                  <span>
                    <span className="status-chip status-pending">Pending capture</span>
                    <span className="mt-1 block text-[10.5px] text-[#5c7181]">Accessed: not yet</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="band-deep relative overflow-hidden">
        <div className="relative z-10 mx-auto max-w-[1240px] px-5 py-20 text-center sm:px-8 sm:py-24">
          <div className="mono-label text-[#e3a67c]">Get a verified quote</div>
          <h2 className="font-display mx-auto mt-5 max-w-[820px] text-[42px] leading-[0.98] tracking-[-0.022em] text-[#f6fbfe] sm:text-[60px]">
            Start with your reports. <span className="text-gradient-cream italic">Get a clear next step.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-[560px] text-[14.5px] leading-[1.72] text-[#c7d8e3]">
            Tell us the procedure and where you are travelling from. A coordinator confirms availability, scope and the next
            clinical step — then a verified, itemised quote.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link href="/book" className="btn-cream btn-lg">
              Plan my care <ArrowRight size={17} aria-hidden />
            </Link>
            <Link href="/care" className="btn-ghost-cream btn-lg">
              Explore care pathways
            </Link>
          </div>
          <p className="mx-auto mt-7 max-w-[720px] text-[11.5px] leading-relaxed text-[#9fb6c7]">
            {PRICE_DISCLAIMER} · Prototype only: synthetic data, no real payments. Prices shown in a final quote are confirmed
            from clinical records. Nexura does not provide emergency care or medical advice.
          </p>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
