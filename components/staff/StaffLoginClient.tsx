"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Loader2, LockKeyhole } from "lucide-react";
import { Wordmark } from "@/components/SiteNav";

/** Staff and care-partner sign-in. No credentials or account details are shown publicly. */
export default function StaffLoginClient() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
      setError("Network error. Please try again.");
      setBusy(false);
    }
  }

  return (
    <main className="bg-grid relative flex min-h-screen flex-col">
      <div className="hero-glow pointer-events-none absolute inset-0 opacity-60" />
      <header className="relative z-10 mx-auto flex w-full max-w-[1120px] items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" aria-label="Nexura home"><Wordmark /></Link>
        <Link href="/" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#3c5060] hover:text-[#152531]">
          <ArrowLeft size={14} /> Back to site
        </Link>
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-[460px] flex-1 flex-col justify-center px-5 pb-16 pt-6 sm:px-8">
        <div className="glass-strong rounded-[28px] p-6 sm:p-8">
          <span className="grid h-11 w-11 place-items-center rounded-2xl border border-[#b9502b]/30 bg-[#b9502b]/10 text-[#a5461f]">
            <LockKeyhole size={19} aria-hidden />
          </span>
          <h1 className="font-display mt-5 text-[40px] leading-[1.03] text-[#152531]">Staff sign in.</h1>
          <p className="mt-2 text-[12.5px] leading-relaxed text-[#4c6070]">
            Authorised staff and care partners only. Sign-in attempts are recorded.
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="mono-label text-[#4c6070]">Work email</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field mt-2"
                autoComplete="username"
                required
              />
            </div>
            <div>
              <label htmlFor="password" className="mono-label text-[#4c6070]">Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field mt-2"
                autoComplete="current-password"
                required
              />
            </div>
            {error && (
              <div className="rounded-xl border border-[#aa4136]/30 bg-[#aa4136]/10 px-4 py-3 text-[13px] text-[#8c3229]" role="alert">
                {error}
              </div>
            )}
            <button type="submit" disabled={busy} className="btn-primary w-full !py-3.5">
              {busy ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Signing in…
                </>
              ) : (
                <>
                  Sign in <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        </div>
        <p className="mt-5 text-center text-[11.5px] leading-relaxed text-[#687d8d]">
          Authorised use only. Activity on staff and partner accounts may be recorded.
        </p>
      </div>
    </main>
  );
}
