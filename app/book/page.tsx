import type { Metadata } from "next";
import Link from "next/link";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import BookingWizard from "@/components/BookingWizard";

export const metadata: Metadata = {
  title: "Plan my care · Nexura OS",
  description: "Build an itemised, transparent care plan for treatment in India in under two minutes.",
};

export default function BookPage() {
  return (
    <main className="bg-grid relative min-h-screen">
      <div className="hero-glow pointer-events-none absolute inset-x-0 top-0 h-[560px] opacity-70" />
      <SiteNav />
      <div className="relative mx-auto max-w-[1180px] px-5 pb-10 pt-28 sm:px-8 sm:pt-36">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mono-label text-[#a5461f]">Patient booking · demo</div>
            <h1 className="font-display mt-3 text-[44px] leading-[1.02] text-[#2b211a] sm:text-[58px]">
              Plan your care, <span className="italic text-[#a5461f]">line by line.</span>
            </h1>
            <p className="mt-3 max-w-[560px] text-[14.5px] leading-relaxed text-[#5a493b]">
              Four questions, one transparent quote and a private link to follow every step. No account, no card, no pressure.
            </p>
          </div>
          <Link href="/case" className="text-[13px] font-semibold text-[#a5461f] underline-offset-4 hover:underline">
            Already have a case reference? →
          </Link>
        </div>
      </div>
      <div className="relative">
        <BookingWizard />
      </div>
      <SiteFooter />
    </main>
  );
}
