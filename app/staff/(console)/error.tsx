"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

/** Error boundary inside the staff console shell (nav stays usable). */
export default function ConsoleError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.warn("Console error boundary caught:", error.digest ?? "no-digest");
  }, [error]);

  return (
    <div className="card flex flex-col items-center px-6 py-16 text-center" role="alert">
      <span className="grid h-12 w-12 place-items-center rounded-full border border-[#aa4136]/30 bg-[#aa4136]/10 text-[#8c3229]">
        <AlertTriangle size={20} />
      </span>
      <h2 className="mt-4 text-[17px] font-semibold text-[#2b211a]">This workspace could not be loaded.</h2>
      <p className="mt-2 max-w-[420px] text-[13px] leading-relaxed text-[#6f5d4c]">
        Nothing was changed. Retry the request; if the problem persists, check the server log with the digest below.
      </p>
      {error.digest && <p className="mt-2 font-mono text-[10.5px] text-[#8d7a65]">digest {error.digest}</p>}
      <button type="button" onClick={reset} className="btn-primary mt-6 !py-2.5 !text-[12.5px]"><RotateCcw size={13} /> Retry</button>
    </div>
  );
}
