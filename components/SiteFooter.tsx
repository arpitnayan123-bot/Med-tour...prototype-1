import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Wordmark } from "./SiteNav";

export default function SiteFooter() {
  return (
    <footer className="band-deep relative text-[#e4eef5]">
      <div className="mx-auto max-w-[1240px] px-5 pb-12 pt-16 sm:px-8 sm:pt-20">
        <div className="grid gap-12 border-b border-[#d9e7f1]/10 pb-12 md:grid-cols-[1.35fr_1fr_1fr_1fr]">
          <div>
            <Wordmark onDark />
            <p className="mt-5 max-w-xs text-[13.5px] leading-relaxed text-[#b6cad9]">
              Care coordination infrastructure for international patients travelling to India. Built from the 466-page
              Nexura OS v2.0 architecture; this site is an investor-facing prototype.
            </p>
            <div className="stamp mt-6 !border-[#e8a273]/40 !bg-[#d9e7f1]/[0.04] !text-[#e8b48d]">
              Prototype · demo data only · not a medical provider
            </div>
          </div>

          <div>
            <div className="mono-label text-[#e3a67c]">Patients</div>
            <ul className="mt-5 space-y-3 text-[13.5px] text-[#c9d9e3]">
              <li><Link className="transition-colors hover:text-[#f6fbfe]" href="/book">Plan my care</Link></li>
              <li><Link className="transition-colors hover:text-[#f6fbfe]" href="/case">Track a care request</Link></li>
              <li><a className="transition-colors hover:text-[#f6fbfe]" href="/#corridors">Corridors &amp; visas</a></li>
              <li><a className="transition-colors hover:text-[#f6fbfe]" href="/#pricing">Pricing transparency</a></li>
            </ul>
          </div>

          <div>
            <div className="mono-label text-[#e3a67c]">Operations</div>
            <ul className="mt-5 space-y-3 text-[13.5px] text-[#c9d9e3]">
              <li><Link className="transition-colors hover:text-[#f6fbfe]" href="/staff/login">Staff console</Link></li>
              <li><Link className="transition-colors hover:text-[#f6fbfe]" href="/#platform">Five working parts</Link></li>
              <li><Link className="transition-colors hover:text-[#f6fbfe]" href="/#trust">Security controls</Link></li>
              <li><Link className="transition-colors hover:text-[#f6fbfe]" href="/#evidence">Architecture &amp; evidence</Link></li>
            </ul>
          </div>

          <div>
            <div className="mono-label text-[#e3a67c]">Governance</div>
            <ul className="mt-5 space-y-3 text-[13.5px] text-[#a9bcc9]">
              <li>Privacy notice &amp; consent</li>
              <li>Grievance officer (demo)</li>
              <li>Refund policy</li>
              <li>AI use policy</li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-[12px] text-[#96aab9]">© 2026 Nexura Health (prototype). All figures are illustrative unless labelled.</p>
          <Link href="/staff/login" className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#e8b48d] underline-offset-4 hover:underline">
            Open the staff console <ArrowUpRight size={13} />
          </Link>
        </div>
        <p className="mt-3 font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#9fb3c1]">
          status: PROPOSED · NOT APPROVED · NOT IMPLEMENTED — investor demo
        </p>
        <p className="mt-6 max-w-4xl text-[11.5px] leading-relaxed text-[#8ea3b2]">
          Nexura does not provide medical advice, diagnosis or treatment, does not issue visas, and does not hold or pool patient funds.
          Clinical decisions rest with registered medical practitioners and the treating hospital. Payments in production route through a
          licensed payment partner with split settlement. All patient records shown here are synthetic.
        </p>
      </div>
    </footer>
  );
}
