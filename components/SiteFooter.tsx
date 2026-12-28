import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Wordmark } from "./SiteNav";

const PATIENT_LINKS = [
  { href: "/", label: "Patients" },
  { href: "/care", label: "Care pathways" },
  { href: "/pricing", label: "Pricing" },
  { href: "/book", label: "Plan my care" },
  { href: "/case", label: "Track my care request" },
  { href: "/care#exceptions", label: "Support" },
  { href: "/privacy#privacy", label: "Privacy" },
  { href: "/privacy#terms", label: "Terms" },
  { href: "/privacy#refunds", label: "Refunds" },
  { href: "/privacy#contact", label: "Contact" },
];

export default function SiteFooter() {
  return (
    <footer className="band-deep relative text-[#e4eef5]">
      <div className="mx-auto max-w-[1240px] px-5 pb-12 pt-16 sm:px-8 sm:pt-20">
        <div className="grid gap-10 border-b border-[#d9e7f1]/10 pb-12 md:grid-cols-[1.2fr_1fr_0.9fr]">
          <div>
            <Wordmark onDark />
            <p className="mt-5 max-w-xs text-[13.5px] leading-relaxed text-[#b6cad9]">
              Care coordination for planned treatment abroad — one secure care file from first enquiry to home follow-up.
            </p>
            <div className="stamp mt-6 !border-[#e8a273]/40 !bg-[#d9e7f1]/[0.04] !text-[#e8b48d]">
              Prototype · illustrative data only · not a medical provider
            </div>
          </div>

          <div>
            <div className="mono-label text-[#e3a67c]">Patients &amp; families</div>
            <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-[13.5px] text-[#c9d9e3]">
              {PATIENT_LINKS.map((l) => (
                <li key={l.label}>
                  <Link className="transition-colors hover:text-[#f6fbfe]" href={l.href}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="mono-label text-[#e3a67c]">Access</div>
            <p className="mt-5 max-w-[240px] text-[13px] leading-relaxed text-[#b6cad9]">
              For authorised staff and care partners only.
            </p>
            <Link
              href="/staff/login"
              className="mt-4 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#e8b48d] underline-offset-4 hover:underline"
            >
              Staff or partner sign in <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>

        <div className="mt-8">
          <p className="text-[12px] text-[#96aab9]">
            © 2026 Nexura Health (prototype). Prototype cases and quotes are illustrative; market benchmarks are published
            guide prices, labelled by basis and checked date.
          </p>
        </div>

        <p className="mt-6 max-w-4xl text-[11.5px] leading-relaxed text-[#8ea3b2]">
          Nexura&apos;s own cases, documents, sample prices and payments shown in this prototype are illustrative, and no
          real payment is taken. Published market benchmarks on the home page are third-party guide prices, labelled by
          basis and checked date, and are not Nexura offers. Nexura coordinates planned care only. It does not provide
          medical advice, diagnosis or treatment, does not issue visas, and does not hold or pool patient funds. Clinical
          decisions rest with registered medical practitioners and the treating hospital. Payments, when live, route
          through a licensed payment partner. Complication cover is offered only where a licensed insurer or TPA
          underwrites it. Prices are indicative until a treating clinician and provider confirm a final quote from your
          records. If you think you are having a medical emergency, contact your local emergency services immediately —
          Nexura is not an emergency service.
        </p>
      </div>
    </footer>
  );
}
