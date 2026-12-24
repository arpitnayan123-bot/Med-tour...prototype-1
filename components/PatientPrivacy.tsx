"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, ShieldAlert, UserX } from "lucide-react";

/**
 * Data-subject rights from the patient portal. A request is recorded on the case timeline,
 * posted into the coordinator thread and audited; an admin then reviews and executes it.
 */
export default function PatientPrivacy({ refCode, token }: { refCode: string; token: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function request(kind: "erasure" | "consent_withdrawal", promptText: string) {
    if (!window.confirm(promptText)) return;
    setBusy(kind);
    setError(null);
    try {
      const res = await fetch(`/api/patient/${refCode}/privacy`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, request: kind }),
      });
      const j = await res.json();
      if (!res.ok || !j.ok) setError(j?.error?.message ?? "Request could not be submitted. Please try again.");
      else {
        setDone(kind);
        await router.refresh();
      }
    } catch {
      setError("Network error. Your request was not submitted.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => request("erasure", "Request erasure of your personal data? Your coordinator and the privacy admin are notified; financial records are retained under the case reference as required by law.")}
          disabled={busy !== null}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#aa4136]/35 bg-[#aa4136]/[0.08] px-3.5 py-2 text-[12px] font-semibold text-[#8c3229] transition-colors hover:bg-[#aa4136]/15 disabled:opacity-50"
        >
          {busy === "erasure" ? <Loader2 size={13} className="animate-spin" /> : <UserX size={13} />} Request erasure
        </button>
        <button
          type="button"
          onClick={() => request("consent_withdrawal", "Withdraw your consent for care coordination and data processing? Your coordinator will contact you about what this means for your care.")}
          disabled={busy !== null}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#a0661a]/35 bg-[#a0661a]/[0.08] px-3.5 py-2 text-[12px] font-semibold text-[#a0661a] transition-colors hover:bg-[#a0661a]/15 disabled:opacity-50"
        >
          {busy === "consent_withdrawal" ? <Loader2 size={13} className="animate-spin" /> : <ShieldAlert size={13} />} Withdraw consent
        </button>
      </div>
      {done && (
        <p className="mt-3 flex items-start gap-2 rounded-xl border border-[#b9502b]/25 bg-[#b9502b]/[0.07] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#2f6149]" role="status">
          <CheckCircle2 size={14} className="mt-0.5 shrink-0" />
          Request received and logged on your timeline. {done === "erasure" ? "The privacy admin will review it and process erasure — your coordinator may contact you to confirm identity first." : "Your coordinator will contact you to confirm the scope before anything changes."}
        </p>
      )}
      {error && <p className="mt-3 text-[12px] text-[#aa4136]" role="alert">{error}</p>}
    </div>
  );
}
