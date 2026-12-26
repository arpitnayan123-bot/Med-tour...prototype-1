import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Globe2,
  HeartPulse,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import CarePathwayExplorer from "@/components/CarePathwayExplorer";
import {
  CARE_PRINCIPLES,
  EXCEPTION_PATHS,
  EXPANSION_GATES,
} from "@/lib/care-pathways";

export const metadata: Metadata = {
  title: "Care pathways — recovery, chronic care & child development · Nexura",
  description:
    "One care file from first question to home follow-up. Surgical travel, partner-first recovery and clinician-signed fit-to-fly, plus gated chronic-care and child-development modules.",
};

const CARE_SETTINGS = [
  {
    icon: Globe2,
    title: "Online where clinically appropriate",
    body: "Enquiry, records, second review, quote, consent, visa filing and follow-up are designed to work remotely. No one should travel for a signature or a PDF.",
  },
  {
    icon: MapPin,
    title: "In-country where hands-on care adds value",
    body: "Examination, surgery, hands-on physiotherapy and any clinical observation that needs a licensed professional present happen where the care is delivered.",
  },
  {
    icon: Stethoscope,
    title: "Travel only when it is the right clinical choice",
    body: "The first question is what care is appropriate — not how to sell a flight. If remote or local care is the safer option, that is the plan.",
  },
];

export default function CarePage() {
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
                  Care pathways · one corridor, one pathway, one care file
                </span>
              </div>
              <h1 className="hero-title mt-7 max-w-[680px] text-[#152531]">
                Care, <span className="text-gradient italic">continued.</span>
              </h1>
              <p className="lede mt-6 max-w-[590px]">
                One secure care file from first question to home follow-up — online where clinically appropriate, in-country
                where hands-on care adds value. Recovery is part of the treatment, not an afterthought.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/book" className="btn-primary btn-lg">
                  Plan my care <ArrowRight size={17} aria-hidden />
                </Link>
                <Link href="/pricing" className="btn-ghost btn-lg">
                  Compare indicative prices
                </Link>
              </div>
            </div>

            <div className="glass-strong rounded-[28px] p-6 sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <span className="mono-label text-[#0e6b66]">Pilot focus</span>
                <span className="status-chip status-pilot">Pilot build</span>
              </div>
              <dl className="mt-5 space-y-4">
                {[
                  ["Corridor", "East Africa → Bengaluru / Chennai"],
                  ["First pathway", "Primary total knee replacement (one knee) — candidate"],
                  ["Build order", "Surgical care → recovery & fit-to-fly → one chronic condition → one child development / mental-health partner"],
                  ["Expansion rule", "No new corridor or specialty until the previous gate passes with real evidence"],
                ].map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[104px_1fr] gap-4 border-t border-[#152531]/10 pt-3.5 first:border-t-0 first:pt-0">
                    <dt className="mono-label !text-[9.5px] text-[#5c7181]">{k}</dt>
                    <dd className="text-[12.5px] leading-[1.65] text-[#2a3d4b]">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-5 text-[11px] leading-relaxed text-[#5c7181]">
                This is the pathway design and governance model. It is not a claim that a clinical service is live.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* pathways */}
      <section id="pathways" className="relative mx-auto max-w-[1240px] px-5 py-20 sm:px-8 sm:py-24">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-[680px]">
            <div className="mono-label text-[#0e6b66]">Four pathways, one standard</div>
            <h2 className="display-section mt-4 text-[#152531]">
              Recovery is part of the <span className="italic text-[#a5461f]">treatment.</span>
            </h2>
          </div>
          <p className="max-w-[380px] text-[13px] leading-[1.7] text-[#4c6070]">
            Select a pathway to see its stages, who owns each one, where care happens online and in-country, and what must be
            true before it opens.
          </p>
        </div>
        <div className="mt-11">
          <CarePathwayExplorer />
        </div>
      </section>

      {/* care-first settings */}
      <section className="band-warm relative border-y border-[#152531]/[0.08] py-20 sm:py-24">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="max-w-[720px]">
            <div className="mono-label text-[#0b5d7a]">Care-first, by design</div>
            <h2 className="display-section mt-4 text-[#152531]">
              The right setting, not the <span className="italic text-[#a5461f]">default</span> setting.
            </h2>
            <p className="lede mt-5 max-w-[640px]">
              A care plan should not begin with a travel booking. It begins with the clinical question: what care is
              appropriate, where can it be delivered safely, and who is accountable for each step.
            </p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {CARE_SETTINGS.map((s) => (
              <div key={s.title} className="card card-hover p-6">
                <span className="grid h-11 w-11 place-items-center rounded-2xl border border-[#0e6b66]/20 bg-[#0e6b66]/[0.07] text-[#0e6b66]">
                  <s.icon size={18} strokeWidth={1.8} aria-hidden />
                </span>
                <h3 className="mt-5 text-[15px] font-bold text-[#152531]">{s.title}</h3>
                <p className="mt-2.5 text-[13px] leading-[1.7] text-[#4c6070]">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* principles / red lines */}
      <section className="relative mx-auto max-w-[1240px] px-5 py-20 sm:px-8 sm:py-24">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-[680px]">
            <div className="mono-label text-[#a5461f]">Non-negotiables</div>
            <h2 className="display-section mt-4 text-[#152531]">
              What we will <span className="italic text-[#a5461f]">never</span> do.
            </h2>
          </div>
          <p className="max-w-[380px] text-[13px] leading-[1.7] text-[#4c6070]">
            These are product rules, not slogans. They constrain what can be built, sold or claimed in every pathway.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CARE_PRINCIPLES.map((p, i) => (
            <div key={p.title} className="card flex gap-4 p-6">
              <span className="mt-0.5 shrink-0 font-mono text-[10.5px] font-medium tracking-[0.12em] text-[#0e6b66]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="text-[14px] font-semibold leading-snug text-[#152531]">{p.title}</h3>
                <p className="mt-2 text-[12.5px] leading-[1.7] text-[#4c6070]">{p.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* expansion gates */}
      <section className="band-warm relative border-y border-[#152531]/[0.08] py-20 sm:py-24">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="max-w-[760px]">
            <div className="mono-label text-[#0b5d7a]">Stop / expand gates</div>
            <h2 className="display-section mt-4 text-[#152531]">
              Evidence first. <span className="italic text-[#a5461f]">Then expansion.</span>
            </h2>
            <p className="lede mt-5 max-w-[660px]">
              One corridor and one surgical pathway with strong hospital partners comes first. A new corridor, specialty,
              chronic condition or mental-health partner opens only after the previous gate passes with real evidence. Numeric
              thresholds are set and ratified by Finance and clinical governance before each pilot opens.
            </p>
          </div>

          <div className="mt-10 grid gap-4 lg:grid-cols-5">
            {EXPANSION_GATES.map((g) => (
              <div key={g.gate} className="card flex flex-col p-5">
                <h3 className="font-display text-[26px] leading-none text-[#152531]">{g.gate}</h3>
                <dl className="mt-4 space-y-3.5 text-[12px] leading-[1.65]">
                  <div>
                    <dt className="flex items-center gap-1.5 font-semibold text-[#0e6b66]">
                      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#0e6b66]" /> Green — expand
                    </dt>
                    <dd className="mt-1 text-[#4c6070]">{g.green}</dd>
                  </div>
                  <div>
                    <dt className="flex items-center gap-1.5 font-semibold text-[#8a5a00]">
                      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#8a5a00]" /> Amber — fix first
                    </dt>
                    <dd className="mt-1 text-[#4c6070]">{g.amber}</dd>
                  </div>
                  <div>
                    <dt className="flex items-center gap-1.5 font-semibold text-[#b3261e]">
                      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#b3261e]" /> Red — pause / stop
                    </dt>
                    <dd className="mt-1 text-[#4c6070]">{g.red}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>

          <div className="mt-7 flex items-start gap-2.5 rounded-2xl border border-[#8a5a00]/25 bg-[#8a5a00]/[0.06] px-4 py-3.5">
            <ShieldAlert size={15} className="mt-0.5 shrink-0 text-[#8a5a00]" aria-hidden />
            <p className="text-[12px] leading-relaxed text-[#5f4a17]">
              <b className="font-semibold">Stop rule.</b> Any critical safety or privacy failure pauses rollout immediately.
              Persistent negative contribution margin without a credible path to positive stops the pathway.
            </p>
          </div>
        </div>
      </section>

      {/* exception paths */}
      <section className="relative mx-auto max-w-[1240px] px-5 py-20 sm:px-8 sm:py-24">
        <div className="grid gap-10 lg:grid-cols-[0.82fr_1.18fr]">
          <div>
            <div className="mono-label text-[#a5461f]">When things don’t go to plan</div>
            <h2 className="display-section mt-4 text-[#152531]">
              Exceptions are part of the <span className="italic text-[#a5461f]">plan.</span>
            </h2>
            <p className="lede mt-5">
              A care file is judged by what happens when something goes wrong. Each exception has a named owner, a
              time-stamped record and plain-language wording the patient can act on.
            </p>
            <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-[#0e6b66]/20 bg-[#0e6b66]/[0.05] px-4 py-3.5">
              <HeartPulse size={15} className="mt-0.5 shrink-0 text-[#0e6b66]" aria-hidden />
              <p className="text-[12px] leading-relaxed text-[#3c5060]">
                No urgent message is ever treated as resolved just because it was read. Red flags route to a human and to
                local emergency guidance first.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {EXCEPTION_PATHS.map((e) => (
              <div key={e.trigger} className="card p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-[14px] font-semibold text-[#152531]">{e.trigger}</h3>
                  <span className="mono-label !text-[9.5px] text-[#5c7181]">Named owner · logged</span>
                </div>
                <p className="mt-2 text-[12.5px] leading-[1.7] text-[#4c6070]">{e.action}</p>
                <p className="mt-3 flex items-start gap-2 rounded-xl border border-[#152531]/10 bg-[#152531]/[0.03] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#22343f]">
                  <ShieldCheck size={14} className="mt-0.5 shrink-0 text-[#0e6b66]" aria-hidden />
                  <span><b className="font-semibold">Patient sees:</b> {e.patientSees}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="band-deep relative overflow-hidden">
        <div className="relative z-10 mx-auto max-w-[1240px] px-5 py-20 text-center sm:px-8 sm:py-24">
          <div className="mono-label text-[#e3a67c]">Start a care plan</div>
          <h2 className="font-display mx-auto mt-5 max-w-[820px] text-[42px] leading-[0.98] tracking-[-0.022em] text-[#f6fbfe] sm:text-[60px]">
            One care file, <span className="text-gradient-cream italic">all the way through.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-[560px] text-[14.5px] leading-[1.72] text-[#c7d8e3]">
            Start with your reports. A named coordinator opens your file, confirms the next clinical step and explains what
            is included before anything is paid.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link href="/book" className="btn-cream btn-lg">
              Plan my care <ArrowRight size={17} aria-hidden />
            </Link>
            <Link href="/pricing" className="btn-ghost-cream btn-lg">
              See pricing transparency
            </Link>
          </div>
          <p className="mx-auto mt-7 max-w-[720px] text-[11.5px] leading-relaxed text-[#9fb6c7]">
            Prototype only: synthetic data, no real payments, no clinical advice. Nexura coordinates planned care and does not
            replace emergency services or your treating clinicians. In an emergency, contact local emergency services.
          </p>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
