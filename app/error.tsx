"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, RotateCcw } from "lucide-react";

/** Route-level error boundary: shows a calm, non-revealing message and a retry action. */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Server errors are logged by Next.js; keep the client console free of stack traces with PHI.
    console.warn("Route error boundary caught:", error.digest ?? "no-digest");
  }, [error]);

  return (
    <main className="bg-grid relative grid min-h-screen place-items-center px-5">
      <div className="hero-glow pointer-events-none absolute inset-0 opacity-60" />
      <div className="glass-strong relative w-full max-w-[520px] rounded-[28px] p-8 text-center" role="alert">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-[#aa4136]/30 bg-[#aa4136]/10 text-[#8c3229]">
          <AlertTriangle size={21} />
        </span>
        <h1 className="font-display mt-5 text-[38px] leading-none text-[#152531]">Something went wrong on our side.</h1>
        <p className="mx-auto mt-3 max-w-[400px] text-[14px] leading-relaxed text-[#3c5060]">
          No action was taken on your care file. Try again — if it keeps happening, message your coordinator from your private care link.
        </p>
        {error.digest && <p className="mt-2 font-mono text-[10.5px] text-[#5c7181]">reference {error.digest}</p>}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={reset} className="btn-primary"><RotateCcw size={14} /> Try again</button>
          <Link href="/" className="btn-ghost"><ArrowLeft size={14} /> Home</Link>
        </div>
      </div>
    </main>
  );
}
