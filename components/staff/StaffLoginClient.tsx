"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import { Wordmark } from "@/components/SiteNav";

const DEMO = [
  { role: "Admin", email: "admin@nexura.health", desc: "Everything, including audit export and erasure" },
  { role: "Coordinator", email: "ops@nexura.health", desc: "Cases, documents, notes, refund requests" },
  { role: "Finance", email: "finance@nexura.health", desc: "Ledger, refund approvals, audit log" },
  { role: "Other tenant", email: "partner@demo-clinic.health", desc: "Sees only its own case — proves isolation" },
];
const DEMO_PASSWORD = "NexuraDemo#2026";

/**
 * Staff sign-in form. Demo accounts and one-click fill are rendered ONLY when the server
 * reports demo mode (local dev/test or an explicitly flagged preview deployment).
 */
export default function StaffLoginClient({ demoMode }: { demoMode: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState(demoMode ? "ops@nexura.health" : "");
  const [password, setPassword] = useState(demoMode ? DEMO_PASSWORD : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const j = await res.json();
      if (!res.ok || !j.ok) {
        setError(j?.error?.message ?? "Sign-in failed");
        setBusy(false);
        return;
      }
      router.push("/staff");
      router.refresh();
    } catch {
      setError("Network error. Is the server running?");
      setBusy(false);
    }
  }

  return (
    <main className="bg-grid relative flex min-h-screen flex-col">
      <div className="hero-glow pointer-events-none absolute inset-0 opacity-60" />
      <header className="relative z-10 mx-auto flex w-full max-w-[1120px] items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/"><Wordmark /></Link>
        <Link href="/" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#3c5060] hover:text-[#152531]">
          <ArrowLeft size={14} /> Back to site
        </Link>
      </header>
      <div className="relative z-10 mx-auto grid w-full max-w-[1120px] flex-1 items-center gap-10 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[0.95fr_1.05fr]">
        <div>
          <div className="mono-label text-[#a5461f]">Staff console · pilot operations</div>
          <h1 className="font-display mt-4 text-[48px] leading-[1.0] text-[#152531] sm:text-[62px]">
            Run the corridor <span className="italic text-[#a5461f]">from one screen.</span>
          </h1>
          <p className="mt-5 max-w-[440px] text-[15px] leading-relaxed text-[#3c5060]">
            One workspace for coordinators, finance and admins: the case pipeline, document checks, the permanent ledger and
            refund approvals, and an audit trail that cannot be edited.
          </p>
          <div className="mt-7 space-y-3">
            {[
              ["Each organisation sees only its own cases", "Every view is scoped to your organisation. Another hospital's case reads as “not found”."],
              ["Roles that fit the job", "Coordinators cannot approve refunds; finance cannot verify clinical documents."],
              ["Complete history", "Sign-ins, views, edits, exports and erasures are all recorded."],
            ].map(([t, d]) => (
              <div key={t} className="flex items-start gap-3">
                <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#b9502b]" />
                <div className="text-[13.5px] leading-relaxed text-[#3c5060]"><b className="text-[#152531]">{t}.</b> {d}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-strong rounded-[28px] p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-semibold text-[#152531]">Sign in to the console</h2>
            <span className="chip"><LockKeyhole size={12} className="text-[#a5461f]" /> hashed passwords · signed sessions</span>
          </div>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="mono-label text-[#4c6070]">Work email</label>
              <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field mt-2" autoComplete="username" required />
            </div>
            <div>
              <label htmlFor="password" className="mono-label text-[#4c6070]">Password</label>
              <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="field mt-2" autoComplete="current-password" required />
            </div>
            {error && <div className="rounded-xl border border-[#aa4136]/30 bg-[#aa4136]/10 px-4 py-3 text-[13px] text-[#8c3229]">{error}</div>}
            <button type="submit" disabled={busy} className="btn-primary w-full !py-3.5">
              {busy ? <><Loader2 size={16} className="animate-spin" /> Signing in…</> : <>Enter the console <ArrowRight size={16} /></>}
            </button>
          </form>

          {demoMode && (
            <div className="mt-7 border-t border-[#152531]/8 pt-5">
              <div className="mono-label text-[#5b7080]">Demo accounts · password <span className="text-[#1b2c38]">{DEMO_PASSWORD}</span></div>
              <div className="mt-3 grid gap-2">
                {DEMO.map((d) => (
                  <button
                    key={d.email}
                    type="button"
                    onClick={() => { setEmail(d.email); setPassword(DEMO_PASSWORD); setError(null); }}
                    className={`choice-glass flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left ${
                      email === d.email ? "is-active" : ""
                    }`}
                  >
                    <span className="w-[86px] shrink-0 text-[12px] font-semibold text-[#152531]">{d.role}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-mono text-[11px] text-[#a5461f]">{d.email}</span>
                      <span className="block truncate text-[11px] text-[#5b7080]">{d.desc}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <p className="relative z-10 pb-6 text-center text-[11.5px] text-[#687d8d]">
        {demoMode
          ? "Prototype environment · synthetic data · not connected to real patients, hospitals or payment rails"
          : "Authorised staff only · sign-in attempts are recorded"}
      </p>
    </main>
  );
}
