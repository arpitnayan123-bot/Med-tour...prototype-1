"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, KeyRound } from "lucide-react";

export default function CaseLookupClient() {
  const router = useRouter();
  const [refCode, setRefCode] = useState("");
  const [token, setToken] = useState("");

  function go(e: React.FormEvent) {
    e.preventDefault();
    const r = refCode.trim().toUpperCase();
    if (!r || !token.trim()) return;
    router.push(`/case/${encodeURIComponent(r)}?token=${encodeURIComponent(token.trim())}`);
  }

  return (
    <div className="relative mx-auto max-w-[560px] px-5 pb-24 pt-32 sm:px-8 sm:pt-40">
      <div className="glass-strong rounded-[28px] p-7 sm:p-9">
        <span className="grid h-11 w-11 place-items-center rounded-2xl border border-[#b9502b]/30 bg-[#b9502b]/10 text-[#a5461f]">
          <KeyRound size={19} />
        </span>
        <h1 className="font-display mt-5 text-[40px] leading-[1.03] text-[#152531]">Open your care file</h1>
        <p className="mt-3 text-[14px] leading-relaxed text-[#3c5060]">
          Enter the case reference from your confirmation and the private token from your link. Together they unlock only
          your file — nothing else.
        </p>
        <form onSubmit={go} className="mt-7 space-y-4">
          <div>
            <label htmlFor="ref" className="mono-label text-[#4c6070]">Case reference</label>
            <input id="ref" name="ref" required className="field mt-2 font-mono" placeholder="NX-2612-001" value={refCode} onChange={(e) => setRefCode(e.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false} />
          </div>
          <div>
            <label htmlFor="token" className="mono-label text-[#4c6070]">Private token</label>
            <input id="token" name="token" required className="field mt-2 font-mono !text-[12px]" placeholder="Paste the token from your link" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" spellCheck={false} />
          </div>
          <button type="submit" disabled={!refCode.trim() || !token.trim()} className="btn-primary w-full !py-3.5">
            Open my care file <ArrowRight size={16} />
          </button>
        </form>
        <div className="mt-6 border-t border-[#152531]/8 pt-5 text-[12.5px] leading-relaxed text-[#4c6070]">
          Starting a new enquiry? <Link href="/book" className="font-semibold text-[#a5461f] underline-offset-4 hover:underline">Plan my care</Link> and
          you'll get a private link automatically.
        </div>
      </div>
    </div>
  );
}
