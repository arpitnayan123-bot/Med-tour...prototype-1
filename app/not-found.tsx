import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <main className="bg-grid relative grid min-h-screen place-items-center px-5">
      <div className="hero-glow pointer-events-none absolute inset-0 opacity-60" />
      <div className="glass-strong relative w-full max-w-[520px] rounded-[28px] p-8 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-[#b9502b]/30 bg-[#b9502b]/10 text-[#a5461f]">
          <FileQuestion size={21} />
        </span>
        <h1 className="font-display mt-5 text-[40px] leading-none text-[#2b211a]">This page isn't in the file.</h1>
        <p className="mx-auto mt-3 max-w-[380px] text-[14px] leading-relaxed text-[#5a493b]">
          The link may have expired, or the care request reference and private token don't match. For your privacy we don't reveal
          which one. Check your confirmation message, or start a new care plan.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link href="/case" className="btn-primary">Try another reference</Link>
          <Link href="/" className="btn-ghost"><ArrowLeft size={14} /> Home</Link>
        </div>
      </div>
    </main>
  );
}
