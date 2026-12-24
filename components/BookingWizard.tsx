"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Building2,
  Check,
  Clock3,
  HeartPulse,
  Loader2,
  LockKeyhole,
  Plane,
  ShieldCheck,
  Users,
} from "lucide-react";
import { CORRIDORS, HOSPITALS, PROCEDURES, getCorridor, getHospital, getOffering, getProcedure, hospitalsForProcedure, type TravelTier } from "@/lib/catalog";
import { computeQuote } from "@/lib/pricing";

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

const STEPS = ["Care need", "Your quote", "Your details"] as const;

const ICONS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  heart: HeartPulse,
  activity: HeartPulse,
  bone: BedDouble,
  move: BedDouble,
};

type ServerQuote = { totalUsd: number; verifiedAt: number };

export default function BookingWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);

  const [corridorId, setCorridorId] = useState("east-africa");
  const [procedureId, setProcedureId] = useState("cabg");
  const [hospitalId, setHospitalId] = useState("vaidya-cardiac");
  const [travelTier, setTravelTier] = useState<TravelTier>("essential");
  const [companions, setCompanions] = useState(1);
  const [departureCity, setDepartureCity] = useState("Nairobi, Kenya");

  const corridor = getCorridor(corridorId)!;
  const procedure = getProcedure(procedureId)!;
  const hospital = getHospital(hospitalId)!;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [nationality, setNationality] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function clearError(key: string) {
    setErrors((prev) => {
      if (!prev[key] && !prev.form) return prev;
      const next = { ...prev };
      delete next[key];
      delete next.form;
      return next;
    });
  }
  const [busy, setBusy] = useState(false);
  const idemKey = useRef<string | null>(null);
  const [serverQuote, setServerQuote] = useState<ServerQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);

  const quoteInput = useMemo(
    () => ({ corridorId, procedureId, hospitalId, travelTier, companions, departureCity: departureCity || corridor.cities[0]?.name }),
    [corridorId, procedureId, hospitalId, travelTier, companions, departureCity, corridor.cities],
  );

  // Client preview — always re-verified against the quote API before continuing.
  const quote = useMemo(() => {
    try {
      return computeQuote(quoteInput);
    } catch {
      return null;
    }
  }, [quoteInput]);

  useEffect(() => {
    if (step !== 1 || !quote) return;
    let cancelled = false;
    setQuoteLoading(true);
    setServerQuote(null);
    fetch("/api/quote", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(quoteInput),
    })
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return;
        if (j.ok) setServerQuote({ totalUsd: j.data.totalUsd, verifiedAt: Date.now() });
      })
      .catch(() => {})
      .finally(() => !cancelled && setQuoteLoading(false));
    return () => {
      cancelled = true;
    };
  }, [step, quote, quoteInput]);

  function chooseProcedure(id: string) {
    setProcedureId(id);
    const cur = getHospital(hospitalId);
    if (!cur?.offerings.some((o) => o.procedureId === id)) {
      const next = hospitalsForProcedure(id)[0];
      if (next) setHospitalId(next.id);
    }
  }

  function chooseCorridor(id: string) {
    setCorridorId(id);
    const c = getCorridor(id)!;
    setDepartureCity(c.cities[0]?.name ?? "");
  }

  const selectableHospitals = hospitalsForProcedure(procedureId);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Please enter the patient's full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs.email = "Enter a valid email address.";
    if (phone.trim().length < 6) errs.phone = "Enter a phone number with country code.";
    if (nationality.trim().length < 2) errs.nationality = "Enter the country of residence.";
    if (!consent) errs.consent = "Please accept the consent notice to continue.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    // One key per submission attempt: retries after a timeout or double-click replay the same
    // case instead of creating a duplicate. It is reused only while the same form is on screen.
    if (!idemKey.current) {
      idemKey.current = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `k-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    }
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "content-type": "application/json", "Idempotency-Key": idemKey.current },
        body: JSON.stringify({
          patient: { name: name.trim(), email: email.trim(), phone: phone.trim(), nationality: nationality.trim(), consent: true },
          quoteInput,
        }),
      });
      const j = await res.json();
      if (!res.ok || !j.ok) {
        setErrors({ form: j?.error?.message ?? "Something went wrong. Please try again." });
        setBusy(false);
        return;
      }
      idemKey.current = null;
      router.push(`/case/${j.data.ref}?token=${j.data.token}&new=1`);
    } catch {
      setErrors({ form: "Network error. Please try again." });
      setBusy(false);
    }
  }

  const verified = serverQuote && quote && Math.abs(serverQuote.totalUsd - quote.totalUsd) < 0.01;

  return (
    <div className="mx-auto grid max-w-[1180px] gap-8 px-5 pb-24 sm:px-8 lg:grid-cols-[1.12fr_0.88fr]">
      {/* ------------------------------------------------------------ main column */}
      <div>
        {/* stepper */}
        <div className="mb-7 flex items-center gap-2">
          {STEPS.map((s, i) => (
            <div key={s} className="flex flex-1 items-center gap-2">
              <button
                type="button"
                onClick={() => i < step && setStep(i)}
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                  i === step
                    ? "border-[#b9502b]/50 bg-[#b9502b]/12 text-[#a5461f]"
                    : i < step
                    ? "border-[#3a2c22]/10 bg-[#3a2c22]/[0.04] text-[#5a493b]"
                    : "border-[#3a2c22]/8 text-[#8d7a65]"
                }`}
              >
                <span className={`grid h-5 w-5 place-items-center rounded-full font-mono text-[10px] ${i <= step ? "bg-[#b9502b] text-[#fdf8ee]" : "bg-[#3a2c22]/10"}`}>
                  {i < step ? <Check size={11} strokeWidth={3} /> : i + 1}
                </span>
                {s}
              </button>
              {i < STEPS.length - 1 && <div className={`h-px flex-1 ${i < step ? "bg-[#b9502b]/50" : "bg-[#3a2c22]/10"}`} />}
            </div>
          ))}
        </div>

        {step === 0 && (
          <div className="animate-fade-up space-y-7">
            {/* corridor */}
            <section>
              <div className="flex items-baseline justify-between">
                <h2 className="text-[15px] font-semibold text-[#2b211a]">Where are you travelling from?</h2>
                <span className="mono-label text-[#8d7a65]">Step 1 of 5</span>
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {CORRIDORS.map((c) => {
                  const on = c.id === corridorId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => chooseCorridor(c.id)}
                      className={`flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition-all ${
                        on ? "border-[#b9502b]/55 bg-[#b9502b]/[0.08]" : "border-[#3a2c22]/8 bg-[#3a2c22]/[0.02] hover:border-[#3a2c22]/20"
                      }`}
                    >
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c.accent }} />
                      <span className="flex-1">
                        <span className="block text-[14px] font-semibold text-[#2b211a]">{c.name}</span>
                        <span className="mt-0.5 block truncate text-[11.5px] text-[#7f6c58]">{c.countries.join(" · ")}</span>
                      </span>
                      {on && <Check size={15} className="text-[#a5461f]" />}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3.5 grid gap-3 sm:grid-cols-[1fr_180px]">
                <div>
                  <label htmlFor="departure" className="mono-label text-[#7f6c58]">Departure city</label>
                  <input id="departure" list="cities" className="field mt-2" value={departureCity} onChange={(e) => setDepartureCity(e.target.value)} placeholder="Start typing a city" />
                  <datalist id="cities">
                    {corridor.cities.map((c) => (
                      <option key={c.code} value={c.name} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <span className="mono-label text-[#7f6c58]">Visa route</span>
                  <div className="mt-2 flex h-[42px] items-center gap-2 rounded-xl border border-[#3a2c22]/10 bg-[#3a2c22]/[0.03] px-3 text-[12.5px] text-[#5a493b]">
                    <ShieldCheck size={14} className="text-[#b9502b]" /> {corridor.visa.required ? corridor.visa.type : "Domestic / NRI"}
                  </div>
                </div>
              </div>
            </section>

            {/* procedure */}
            <section>
              <div className="flex items-baseline justify-between">
                <h2 className="text-[15px] font-semibold text-[#2b211a]">What care are you looking for?</h2>
                <span className="mono-label text-[#8d7a65]">Step 2 of 5</span>
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {PROCEDURES.map((p) => {
                  const on = p.id === procedureId;
                  const Icon = ICONS[p.icon] ?? HeartPulse;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => chooseProcedure(p.id)}
                      className={`rounded-2xl border p-4 text-left transition-all ${
                        on ? "border-[#b9502b]/55 bg-[#b9502b]/[0.08]" : "border-[#3a2c22]/8 bg-[#3a2c22]/[0.02] hover:border-[#3a2c22]/20"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`grid h-9 w-9 place-items-center rounded-xl ${on ? "bg-[#b9502b] text-[#fdf8ee]" : "bg-[#3a2c22]/[0.06] text-[#a5461f]"}`}>
                          <Icon size={17} />
                        </span>
                        <span className="mono-label text-[#7f6c58]">{p.category}</span>
                      </div>
                      <div className="mt-3 text-[14px] font-semibold text-[#2b211a]">{p.name}</div>
                      <div className="mt-1 text-[12px] text-[#6f5d4c]">{p.hospitalStay} · {p.recovery}</div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* hospital */}
            <section>
              <div className="flex items-baseline justify-between">
                <h2 className="text-[15px] font-semibold text-[#2b211a]">Choose your hospital</h2>
                <span className="mono-label text-[#8d7a65]">Step 3 of 5</span>
              </div>
              <div className="mt-3 space-y-2.5">
                {selectableHospitals.map((h) => {
                  const on = h.id === hospitalId;
                  const offering = getOffering(h.id, procedureId);
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setHospitalId(h.id)}
                      className={`flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition-all ${
                        on ? "border-[#b9502b]/55 bg-[#b9502b]/[0.08]" : "border-[#3a2c22]/8 bg-[#3a2c22]/[0.02] hover:border-[#3a2c22]/20"
                      }`}
                    >
                      <span className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl ${on ? "bg-[#b9502b] text-[#fdf8ee]" : "bg-[#3a2c22]/[0.06] text-[#a5461f]"}`}>
                        <Building2 size={18} />
                      </span>
                      <span className="flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-[14.5px] font-semibold text-[#2b211a]">{h.name}</span>
                          <span className="chip !py-0.5 !text-[10.5px]">{h.city}</span>
                          <span className="chip !py-0.5 !text-[10.5px]">★ {h.rating}</span>
                        </span>
                        <span className="mt-1 block text-[12px] leading-relaxed text-[#6f5d4c]">
                          {h.highlight}
                        </span>
                        <span className="mt-2 block text-[12px] text-[#5e4c3d]">
                          {offering?.surgeon} · <span className="text-[#a5461f]">{h.languages.join(", ")}</span>
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block font-mono text-[15px] font-medium text-[#2b211a]">{usd(offering?.priceUsd ?? 0)}</span>
                        <span className="mt-0.5 block text-[10.5px] text-[#7f6c58]">hospital tariff</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* travel */}
            <section>
              <div className="flex items-baseline justify-between">
                <h2 className="text-[15px] font-semibold text-[#2b211a]">Travel, stay and companions</h2>
                <span className="mono-label text-[#8d7a65]">Step 4 of 5</span>
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {(["essential", "comfort"] as TravelTier[]).map((t) => {
                  const on = t === travelTier;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTravelTier(t)}
                      className={`rounded-2xl border p-4 text-left transition-all ${
                        on ? "border-[#b9502b]/55 bg-[#b9502b]/[0.08]" : "border-[#3a2c22]/8 bg-[#3a2c22]/[0.02] hover:border-[#3a2c22]/20"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 text-[14px] font-semibold capitalize text-[#2b211a]">
                          <Plane size={15} className="text-[#a5461f]" /> {t}
                        </span>
                        <span className="font-mono text-[12.5px] text-[#33281f]">from {usd(corridor.travelBase[t])}</span>
                      </div>
                      <p className="mt-2 text-[12px] leading-relaxed text-[#6f5d4c]">
                        {t === "essential"
                          ? "Return economy flights, airport transfers, 7 nights near the hospital, local SIM and coordinator line."
                          : "Flexible return flights, private transfers, 10 nights in a partner hotel, family suite upgrade and companion visa file."}
                      </p>
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#3a2c22]/8 bg-[#3a2c22]/[0.02] px-4 py-3.5">
                <div className="flex items-center gap-2.5 text-[13.5px] text-[#5a493b]">
                  <Users size={16} className="text-[#a5461f]" />
                  Travelling companions <span className="text-[12px] text-[#7f6c58]">(max 2)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {[0, 1, 2].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setCompanions(n)}
                      className={`h-9 w-12 rounded-full border font-mono text-[12.5px] transition-colors ${
                        companions === n ? "border-[#b9502b] bg-[#b9502b] text-[#fdf8ee]" : "border-[#3a2c22]/12 text-[#5e4c3d] hover:border-[#3a2c22]/30"
                      }`}
                    >
                      {n === 0 ? "Solo" : `+${n}`}
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-3 text-[11.5px] leading-relaxed text-[#8d7a65]">
                Companion travel is estimated at 72% of the primary traveller's fare. Long-haul lodging can be adjusted with your
                coordinator after the clinical plan is confirmed.
              </p>
            </section>

            <div className="flex justify-end">
              <button type="button" onClick={() => setStep(1)} className="btn-primary !px-6 !py-3.5">
                See my itemised quote <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {step === 1 && quote && (
          <div className="animate-fade-up space-y-6">
            <div className="glass-strong rounded-[26px] p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="mono-label text-[#a5461f]">Your itemised care plan</div>
                  <h2 className="font-display mt-2 text-[32px] leading-none text-[#2b211a]">
                    {procedure.shortName} · {hospital.shortName}
                  </h2>
                  <p className="mt-2 text-[13px] text-[#6f5d4c]">
                    {corridor.name} corridor · {departureCity || corridor.cities[0]?.name} → {hospital.city} · {travelTier} travel ·{" "}
                    {companions === 0 ? "travelling solo" : `${companions} companion${companions > 1 ? "s" : ""}`}
                  </p>
                </div>
                <span className="chip !border-[#b9502b]/30 !text-[#a5461f]">
                  <Clock3 size={12} /> Valid for 7 days
                </span>
              </div>

              <div className="mt-6">
                {quote.lines.map((l) => (
                  <div key={l.key} className={`flex items-start justify-between gap-5 border-t border-[#3a2c22]/8 py-3.5 ${l.kind === "info" ? "opacity-60" : ""}`}>
                    <div>
                      <div className="text-[13.5px] font-medium text-[#2b211a]">{l.label}</div>
                      <div className="mt-0.5 text-[11.5px] leading-relaxed text-[#7f6c58]">{l.detail}</div>
                    </div>
                    <div className="whitespace-nowrap font-mono text-[13px] text-[#2b211a]">{l.kind === "info" ? "included" : usd(l.amountUsd)}</div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-end justify-between gap-4 border-t border-[#b9502b]/40 pt-5">
                <div>
                  <div className="mono-label text-[#6f5d4c]">Total, all-in</div>
                  <div className="mt-1.5 inline-flex items-center gap-2 rounded-full border border-[#b9502b]/25 bg-[#b9502b]/[0.07] px-3 py-1.5 text-[12px] text-[#5a493b]">
                    <LockKeyhole size={13} className="text-[#a5461f]" />
                    Reserve today {usd(quote.dueNowUsd)} · refundable hold · demo
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display text-[52px] leading-none text-[#2b211a]">{usd(quote.totalUsd)}</div>
                  <div className="mt-1 font-mono text-[11px] text-[#a5461f]">≈ INR {(quote.totalUsd * 88).toLocaleString("en-IN", { maximumFractionDigits: 0 })} at demo rate</div>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#3a2c22]/8 bg-[#3a2c22]/[0.02] p-4">
                <div className="text-[13px] font-semibold text-[#2b211a]">What's included</div>
                <ul className="mt-2.5 space-y-1.5">
                  {quote.inclusions.map((i) => (
                    <li key={i} className="flex items-start gap-2 text-[12.5px] text-[#5a493b]">
                      <Check size={13} className="mt-0.5 shrink-0 text-[#b9502b]" /> {i}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-[#3a2c22]/8 bg-[#3a2c22]/[0.02] p-4">
                <div className="text-[13px] font-semibold text-[#2b211a]">What happens next</div>
                <ol className="mt-2.5 space-y-1.5 text-[12.5px] leading-relaxed text-[#5a493b]">
                  <li><b className="text-[#33281f]">1.</b> A named coordinator calls you within one working day.</li>
                  <li><b className="text-[#33281f]">2.</b> Upload reports for a hospital second opinion.</li>
                  <li><b className="text-[#33281f]">3.</b> Confirm dates; we prepare your visa file and travel.</li>
                  <li><b className="text-[#33281f]">4.</b> Pay the hospital package through a licensed payment partner — never to Nexura.</li>
                </ol>
              </div>
            </div>

            <div className="rounded-2xl border border-[#a0661a]/25 bg-[#a0661a]/[0.06] px-4 py-3.5 text-[12.5px] leading-relaxed text-[#6d4b20]">
              <b className="text-[#a0661a]">Price protection.</b> The currency reserve is capped at {quote.fxCapPct}% of the total and
              any unused part is refunded after final settlement. The quote covers the hospital package only as listed by the hospital; if
              the surgeon recommends a different implant or a longer stay after reviewing your reports, the revision is issued as a
              new quote version before you pay. This is a planning estimate, not a medical offer.
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={() => setStep(0)} className="btn-ghost">
                <ArrowLeft size={15} /> Edit care need
              </button>
              <button
                type="button"
                disabled={!verified || quoteLoading}
                onClick={() => setStep(2)}
                className="btn-primary !px-6 !py-3.5"
              >
                {quoteLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Verifying price…
                  </>
                ) : (
                  <>
                    Continue to my details <ArrowRight size={16} />
                  </>
                )}
              </button>
            </div>
            <p className="text-right font-mono text-[11px] text-[#8d7a65]">
              {verified ? `✓ Price verified by the quote API (${usd(serverQuote!.totalUsd)})` : quoteLoading ? "Recomputing on the server…" : "Waiting for server verification…"}
            </p>
          </div>
        )}

        {step === 2 && quote && (
          <form onSubmit={submit} className="animate-fade-up space-y-5" noValidate>
            <div className="glass-strong rounded-[26px] p-6 sm:p-7">
              <div className="mono-label text-[#a5461f]">Almost there</div>
              <h2 className="font-display mt-2 text-[32px] leading-none text-[#2b211a]">Who is the patient?</h2>
              <p className="mt-2 text-[13px] text-[#6f5d4c]">We only ask for what the coordinator needs to open your case file. You can add reports after booking.</p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="name" className="mono-label text-[#6f5d4c]">Full name (as on passport)</label>
                  <input id="name" value={name} onChange={(e) => { setName(e.target.value); clearError("name"); }} className="field mt-2" placeholder="Amina Wanjiku" autoComplete="name" maxLength={120} aria-invalid={!!errors.name} />
                  {errors.name && <p className="mt-1.5 text-[12px] text-[#aa4136]">{errors.name}</p>}
                </div>
                <div>
                  <label htmlFor="email" className="mono-label text-[#6f5d4c]">Email</label>
                  <input id="email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); clearError("email"); }} className="field mt-2" placeholder="you@example.com" autoComplete="email" maxLength={180} aria-invalid={!!errors.email} />
                  {errors.email && <p className="mt-1.5 text-[12px] text-[#aa4136]">{errors.email}</p>}
                </div>
                <div>
                  <label htmlFor="phone" className="mono-label text-[#6f5d4c]">Phone / WhatsApp</label>
                  <input id="phone" value={phone} onChange={(e) => { setPhone(e.target.value); clearError("phone"); }} className="field mt-2" placeholder="+254 700 000 000" autoComplete="tel" maxLength={40} aria-invalid={!!errors.phone} />
                  {errors.phone && <p className="mt-1.5 text-[12px] text-[#aa4136]">{errors.phone}</p>}
                </div>
                <div>
                  <label htmlFor="nationality" className="mono-label text-[#6f5d4c]">Country of residence</label>
                  <input id="nationality" value={nationality} onChange={(e) => { setNationality(e.target.value); clearError("nationality"); }} className="field mt-2" placeholder={corridor.countries[0]} autoComplete="country-name" maxLength={80} aria-invalid={!!errors.nationality} />
                  {errors.nationality && <p className="mt-1.5 text-[12px] text-[#aa4136]">{errors.nationality}</p>}
                </div>
                <div>
                  <span className="mono-label text-[#6f5d4c]">Assigned coordinator</span>
                  <div className="mt-2 flex h-[42px] items-center gap-2 rounded-xl border border-[#3a2c22]/10 bg-[#3a2c22]/[0.03] px-3 text-[13px] text-[#5a493b]">
                    Priya Nair · {corridor.languages.join(" / ")}
                  </div>
                </div>
              </div>

              <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-2xl border border-[#3a2c22]/10 bg-[#3a2c22]/[0.035] p-4">
                <input type="checkbox" checked={consent} onChange={(e) => { setConsent(e.target.checked); clearError("consent"); }} className="mt-0.5 h-4 w-4 accent-[#b9502b]" />
                <span className="text-[12.5px] leading-relaxed text-[#5a493b]">
                  <b className="text-[#2b211a]">Consent to care coordination (v2.0-demo).</b> I agree that Nexura may process my health
                  information to obtain a hospital opinion, prepare a quote and coordinate travel and visa support. I understand
                  Nexura is not a medical provider, does not give clinical advice, and does not hold my money — payments settle
                  through a licensed payment partner. I can withdraw consent, request a copy of my record or ask for erasure at
                  any time.
                </span>
              </label>
              {errors.consent && <p className="mt-1.5 text-[12px] text-[#aa4136]">{errors.consent}</p>}

              {errors.form && (
                <div className="mt-4 rounded-xl border border-[#aa4136]/30 bg-[#aa4136]/10 px-4 py-3 text-[13px] text-[#8c3229]">{errors.form}</div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <button type="button" onClick={() => setStep(1)} className="btn-ghost">
                  <ArrowLeft size={15} /> Back to quote
                </button>
                <button type="submit" disabled={busy} className="btn-primary !px-6 !py-3.5">
                  {busy ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Creating your care file…
                    </>
                  ) : (
                    <>
                      Reserve my care plan · {usd(quote.dueNowUsd)} <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </div>
              <p className="mt-3 text-right font-mono text-[11px] text-[#8d7a65]">
                Demo only · no card is charged · the hold is simulated through a licensed payment partner
              </p>
            </div>
          </form>
        )}
      </div>

      {/* ------------------------------------------------------------ sticky summary */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card overflow-hidden rounded-[26px]">
          <div className="border-b border-[#3a2c22]/8 px-5 py-4">
            <div className="mono-label text-[#7f6c58]">Care plan summary</div>
            <div className="mt-1 text-[15px] font-semibold text-[#2b211a]">{procedure.shortName} · {hospital.shortName}</div>
            <div className="mt-0.5 text-[12px] text-[#6f5d4c]">{corridor.name} → {hospital.city}</div>
          </div>
          <div className="space-y-3 px-5 py-4 text-[12.5px]">
            {[
              ["Corridor", corridor.name],
              ["Departure", departureCity || corridor.cities[0]?.name || "—"],
              ["Procedure", procedure.name],
              ["Hospital", `${hospital.name}, ${hospital.city}`],
              ["Surgeon", getOffering(hospitalId, procedureId)?.surgeon ?? "—"],
              ["Stay", procedure.hospitalStay],
              ["Travel", `${travelTier === "comfort" ? "Comfort" : "Essential"} · ${companions === 0 ? "solo" : `+${companions} companion${companions > 1 ? "s" : ""}`}`],
              ["Visa", corridor.visa.required ? `${corridor.visa.type} · ${corridor.visa.validity}` : "Not required"],
            ].map(([k, v]) => (
              <div key={k} className="flex items-start justify-between gap-4">
                <span className="text-[#7f6c58]">{k}</span>
                <span className="max-w-[62%] text-right text-[#46372b]">{v}</span>
              </div>
            ))}
          </div>
          {quote && (
            <div className="border-t border-[#3a2c22]/8 bg-[#3a2c22]/[0.045] px-5 py-4">
              <div className="flex items-end justify-between">
                <div>
                  <div className="mono-label text-[#7f6c58]">All-in estimate</div>
                  <div className="mt-0.5 text-[11px] text-[#6f5d4c]">Reserve today {usd(quote.dueNowUsd)} (refundable)</div>
                </div>
                <div className="font-display text-[36px] leading-none text-[#2b211a]">{usd(quote.totalUsd)}</div>
              </div>
              <div className="mt-3 space-y-1.5 border-t border-[#3a2c22]/8 pt-3 text-[11.5px] text-[#6f5d4c]">
                <div className="flex justify-between"><span>Hospital tariff</span><span className="font-mono text-[#5a493b]">{usd(quote.tariffUsd)}</span></div>
                <div className="flex justify-between"><span>Nexura fee (10%)</span><span className="font-mono text-[#5a493b]">{usd(quote.platformFeeUsd)}</span></div>
                <div className="flex justify-between"><span>Travel + 6% handling</span><span className="font-mono text-[#5a493b]">{usd(quote.travelTotalUsd)}</span></div>
                <div className="flex justify-between"><span>Visa / document filing</span><span className="font-mono text-[#5a493b]">{usd(quote.visaUsd)}</span></div>
                <div className="flex justify-between"><span>Currency reserve (cap {quote.fxCapPct}%)</span><span className="font-mono text-[#5a493b]">{usd(quote.fxReserveUsd)}</span></div>
              </div>
            </div>
          )}
        </div>
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#3a2c22]/8 bg-[#3a2c22]/[0.02] px-4 py-3.5">
          <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#b9502b]" />
          <p className="text-[11.5px] leading-relaxed text-[#6f5d4c]">
            No real payment is taken in this prototype. In production, holds and settlements run through a licensed payment
            partner with split settlement; Nexura never holds or pools patient funds.
          </p>
        </div>
      </aside>
    </div>
  );
}
