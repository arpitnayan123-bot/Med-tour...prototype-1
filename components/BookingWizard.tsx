"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Building2,
  Check,
  Clock3,
  HeartPulse,
  Loader2,
  Plane,
  ShieldCheck,
  Users,
} from "lucide-react";
import { CORRIDORS, DEFAULT_HOSPITAL_BY_PROCEDURE, PROCEDURES, getCorridor, getProcedure, type TravelTier } from "@/lib/catalog-public";
import { PRICE_DISCLAIMER } from "@/lib/price-comparison";

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

const STEPS = ["Care need", "Indicative quote", "Your details"] as const;

const ICONS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  heart: HeartPulse,
  activity: HeartPulse,
  bone: BedDouble,
  move: BedDouble,
};

type PublicQuote = {
  tariffUsd: number;
  platformFeeUsd: number;
  travelTotalUsd: number;
  visaUsd: number;
  totalUsd: number;
  inclusions: string[];
};

export default function BookingWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryProcedure = searchParams.get("procedure");
  const initialProcedure = queryProcedure && getProcedure(queryProcedure) ? queryProcedure : "cabg";
  const [step, setStep] = useState(0);

  const [corridorId, setCorridorId] = useState("east-africa");
  const [procedureId, setProcedureId] = useState(initialProcedure);
  const [travelTier, setTravelTier] = useState<TravelTier>("essential");
  const [companions, setCompanions] = useState(1);
  const [departureCity, setDepartureCity] = useState("Nairobi, Kenya");

  const corridor = getCorridor(corridorId)!;
  const procedure = getProcedure(procedureId)!;
  const hospitalId = DEFAULT_HOSPITAL_BY_PROCEDURE[procedureId] ?? "partner-cardiac";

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
  const [quote, setQuote] = useState<PublicQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const quoteInput = useMemo(
    () => ({ corridorId, procedureId, hospitalId, travelTier, companions, departureCity: departureCity || corridor.cities[0]?.name }),
    [corridorId, procedureId, hospitalId, travelTier, companions, departureCity, corridor.cities],
  );

  // The estimate always comes from the server; no provider or pricing data ships in the page.
  useEffect(() => {
    if (step !== 1) return;
    let cancelled = false;
    setQuoteLoading(true);
    setQuoteError(null);
    fetch("/api/quote", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(quoteInput),
    })
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return;
        if (j.ok) setQuote(j.data as PublicQuote);
        else {
          setQuote(null);
          setQuoteError(j?.error?.message ?? "We could not prepare an estimate for these choices. Please try again.");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQuote(null);
          setQuoteError("We could not prepare an estimate. Please try again.");
        }
      })
      .finally(() => {
        if (!cancelled) setQuoteLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [step, quoteInput]);

  useEffect(() => {
    const p = searchParams.get("procedure");
    if (!p || !getProcedure(p)) return;
    setProcedureId(p);
  }, [searchParams]);

  const patientLines = useMemo(() => {
    if (!quote) return [];
    return [
      {
        key: "hospital",
        label: `${procedure.shortName} hospital charges`,
        detail: "Hospital package as scoped; the final quote confirms inclusions, exclusions and taxes",
        amountUsd: quote.tariffUsd,
      },
      {
        key: "platform",
        label: "Nexura care coordination",
        detail: "Itemised quote, document checks, visa file and your named coordinator",
        amountUsd: quote.platformFeeUsd,
      },
      {
        key: "travel",
        label: `Travel & stay — ${travelTier === "comfort" ? "Comfort" : "Essential"}${companions ? ` · +${companions} companion${companions > 1 ? "s" : ""}` : ""}`,
        detail: "Flights, airport transfers, stay near the hospital and local SIM",
        amountUsd: quote.travelTotalUsd,
      },
      {
        key: "visa",
        label: corridor.visa.required ? "Visa & document filing" : "Identity & document verification",
        detail: corridor.visa.required ? `${corridor.visa.type} · ${corridor.visa.validity}` : "Domestic / NRI document check",
        amountUsd: quote.visaUsd,
      },
    ];
  }, [quote, procedure.shortName, travelTier, companions, corridor.visa]);

  const patientTotal = patientLines.reduce((sum, line) => sum + line.amountUsd, 0);

  function chooseProcedure(id: string) {
    setProcedureId(id);
  }

  function chooseCorridor(id: string) {
    setCorridorId(id);
    const c = getCorridor(id)!;
    setDepartureCity(c.cities[0]?.name ?? "");
  }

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

  const verified = !!quote && !quoteLoading && !quoteError;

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
                className={`pill-glass flex items-center gap-2 px-3 py-1.5 text-[12px] font-semibold ${
                  i === step ? "is-active" : i < step ? "is-done" : "opacity-70"
                }`}
              >
                <span className={`grid h-5 w-5 place-items-center rounded-full font-mono text-[10px] ${i <= step ? "bg-[#9c3f1d] text-[#f9fcfe]" : "bg-[#152531]/10"}`}>
                  {i < step ? <Check size={11} strokeWidth={3} /> : i + 1}
                </span>
                {s}
              </button>
              {i < STEPS.length - 1 && <div className={`h-px flex-1 ${i < step ? "bg-[#b9502b]/50" : "bg-[#152531]/10"}`} />}
            </div>
          ))}
        </div>

        {step === 0 && (
          <div className="animate-fade-up space-y-7">
            {/* corridor */}
            <section>
              <div className="flex items-baseline justify-between">
                <h2 className="text-[15px] font-semibold text-[#152531]">Where are you travelling from?</h2>
                <span className="mono-label text-[#5c7181]">01 · Origin</span>
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {CORRIDORS.map((c) => {
                  const on = c.id === corridorId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => chooseCorridor(c.id)}
                      className={`choice-glass flex items-center gap-3 rounded-2xl px-4 py-3.5 text-left ${
                        on ? "is-active" : ""
                      }`}
                    >
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c.accent }} />
                      <span className="flex-1">
                        <span className="block text-[14px] font-semibold text-[#152531]">{c.name}</span>
                        <span className="mt-0.5 block truncate text-[11.5px] text-[#5b7080]">{c.countries.join(" · ")}</span>
                      </span>
                      {on && <Check size={15} className="text-[#a5461f]" />}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3.5 grid gap-3 sm:grid-cols-[1fr_180px]">
                <div>
                  <label htmlFor="departure" className="mono-label text-[#5b7080]">Departure city</label>
                  <input id="departure" list="cities" className="field mt-2" value={departureCity} onChange={(e) => setDepartureCity(e.target.value)} placeholder="Start typing a city" />
                  <datalist id="cities">
                    {corridor.cities.map((c) => (
                      <option key={c.code} value={c.name} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <span className="mono-label text-[#5b7080]">Visa route</span>
                  <div className="mt-2 flex h-[42px] items-center gap-2 rounded-xl border border-[#152531]/10 bg-[#152531]/[0.03] px-3 text-[12.5px] text-[#3c5060]">
                    <ShieldCheck size={14} className="text-[#b9502b]" /> {corridor.visa.required ? corridor.visa.type : "Domestic / NRI"}
                  </div>
                </div>
              </div>
            </section>

            {/* procedure */}
            <section>
              <div className="flex items-baseline justify-between">
                <h2 className="text-[15px] font-semibold text-[#152531]">What care are you looking for?</h2>
                <span className="mono-label text-[#5c7181]">02 · Care need</span>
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
                      className={`choice-glass rounded-2xl p-4 text-left ${
                        on ? "is-active" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`grid h-9 w-9 place-items-center rounded-xl ${on ? "bg-[#b9502b] text-[#f9fcfe]" : "bg-[#152531]/[0.06] text-[#a5461f]"}`}>
                          <Icon size={17} />
                        </span>
                        <span className="mono-label text-[#5b7080]">{p.category}</span>
                      </div>
                      <div className="mt-3 text-[14px] font-semibold text-[#152531]">{p.name}</div>
                      <div className="mt-1 text-[12px] text-[#4c6070]">{p.hospitalStay} · {p.recovery}</div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* matching note — provider names stay out of the public prototype flow */}
            <section className="rounded-2xl border border-[#152531]/10 bg-[#f7fbfd]/80 px-4 py-3.5">
              <div className="flex items-start gap-2.5">
                <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#0e6b66]" aria-hidden />
                <p className="text-[12.5px] leading-relaxed text-[#3c5060]">
                  <b className="font-semibold text-[#152531]">Hospital and treating clinician are matched after review.</b>{" "}
                  A coordinator confirms availability against your reports. Verified provider details, credentials and the
                  final itemised quote follow before anything is paid.
                </p>
              </div>
            </section>

            {/* travel */}
            <section>
              <div className="flex items-baseline justify-between">
                <h2 className="text-[15px] font-semibold text-[#152531]">Travel, stay and companions</h2>
                <span className="mono-label text-[#5c7181]">03 · Travel</span>
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {(["essential", "comfort"] as TravelTier[]).map((t) => {
                  const on = t === travelTier;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTravelTier(t)}
                      className={`choice-glass rounded-2xl p-4 text-left ${
                        on ? "is-active" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 text-[14px] font-semibold capitalize text-[#152531]">
                          <Plane size={15} className="text-[#a5461f]" /> {t === "essential" ? "Essential" : "Comfort"}
                        </span>
                        {on && <Check size={15} className="text-[#a5461f]" aria-hidden />}
                      </div>
                      <p className="mt-2 text-[12px] leading-relaxed text-[#4c6070]">
                        {t === "essential"
                          ? "Return economy flights, airport transfers, 7 nights near the hospital, local SIM and coordinator line."
                          : "Flexible return flights, private transfers, 10 nights in a partner hotel, family suite upgrade and companion visa file."}
                      </p>
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#152531]/8 bg-[#152531]/[0.02] px-4 py-3.5">
                <div className="flex items-center gap-2.5 text-[13.5px] text-[#3c5060]">
                  <Users size={16} className="text-[#a5461f]" />
                  Travelling companions <span className="text-[12px] text-[#5b7080]">(max 2)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {[0, 1, 2].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setCompanions(n)}
                      className={`pill-glass h-9 w-12 font-mono text-[12.5px] ${
                        companions === n ? "is-solid" : ""
                      }`}
                    >
                      {n === 0 ? "Solo" : `+${n}`}
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-3 text-[11.5px] leading-relaxed text-[#5c7181]">
                Travel and stay are planned after the clinical team confirms your procedure and length of stay. Companion
                needs and accessibility requirements are recorded in your care file.
              </p>
            </section>

            <div className="flex justify-end">
              <button type="button" onClick={() => setStep(1)} className="btn-primary !px-6 !py-3.5">
                See my itemised quote <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {step === 1 && !quote && (
          <div className="glass-strong animate-fade-up rounded-[26px] p-6 sm:p-7">
            <div className="flex items-start gap-3">
              {quoteError ? (
                <>
                  <ShieldCheck size={18} className="mt-0.5 shrink-0 text-[#aa4136]" aria-hidden />
                  <div>
                    <div className="text-[14px] font-semibold text-[#152531]">Estimate unavailable</div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[#4c6070]">{quoteError}</p>
                  </div>
                </>
              ) : (
                <>
                  <Loader2 size={18} className="mt-0.5 shrink-0 animate-spin text-[#a5461f]" aria-hidden />
                  <div>
                    <div className="text-[14px] font-semibold text-[#152531]">Preparing your indicative estimate…</div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[#4c6070]">
                      We are checking current hospital, coordination, travel and visa figures for your choices.
                    </p>
                  </div>
                </>
              )}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={() => setStep(0)} className="btn-ghost !px-4 !py-2.5">
                <ArrowLeft size={15} /> Edit care need
              </button>
              {quoteError && (
                <button
                  type="button"
                  onClick={() => {
                    setQuoteError(null);
                    setQuoteLoading(true);
                    fetch("/api/quote", {
                      method: "POST",
                      headers: { "content-type": "application/json" },
                      body: JSON.stringify(quoteInput),
                    })
                      .then((r) => r.json())
                      .then((j) => {
                        if (j.ok) setQuote(j.data as PublicQuote);
                        else setQuoteError(j?.error?.message ?? "We could not prepare an estimate for these choices. Please try again.");
                      })
                      .catch(() => setQuoteError("We could not prepare an estimate. Please try again."))
                      .finally(() => setQuoteLoading(false));
                  }}
                  disabled={quoteLoading}
                  className="btn-primary !px-5 !py-2.5"
                >
                  Try again <ArrowRight size={15} />
                </button>
              )}
            </div>
          </div>
        )}

        {step === 1 && quote && (
          <div className="animate-fade-up space-y-6">
            <div className="glass-strong rounded-[26px] p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="mono-label text-[#a5461f]">Indicative care quote</div>
                  <h2 className="font-display mt-2 text-[32px] leading-none text-[#152531]">
                    {procedure.shortName} · Indicative estimate
                  </h2>
                  <p className="mt-2 text-[13px] text-[#4c6070]">
                    {corridor.name} corridor · {departureCity || corridor.cities[0]?.name} → treatment city confirmed after review · {travelTier} travel ·{" "}
                    {companions === 0 ? "travelling solo" : `${companions} companion${companions > 1 ? "s" : ""}`}
                  </p>
                  <p className="mt-1.5 text-[11.5px] font-medium leading-relaxed text-[#8a5a00]">
                    {PRICE_DISCLAIMER}
                  </p>
                </div>
                <span className="chip !border-[#b9502b]/30 !text-[#a5461f]">
                  <Clock3 size={12} /> Indicative estimate
                </span>
              </div>

              <div className="mt-6">
                {patientLines.map((l) => (
                  <div key={l.key} className="flex items-start justify-between gap-5 border-t border-[#152531]/8 py-3.5">
                    <div>
                      <div className="text-[13.5px] font-medium text-[#152531]">{l.label}</div>
                      <div className="mt-0.5 text-[11.5px] leading-relaxed text-[#5b7080]">{l.detail}</div>
                    </div>
                    <div className="whitespace-nowrap font-mono text-[13px] text-[#152531]">{usd(l.amountUsd)}</div>
                  </div>
                ))}
                <div className="flex items-start justify-between gap-5 border-t border-[#152531]/8 py-3.5">
                  <div>
                    <div className="text-[13.5px] font-medium text-[#152531]">Taxes & other applicable charges</div>
                    <div className="mt-0.5 text-[11.5px] leading-relaxed text-[#5b7080]">Listed on your final quote after clinical review</div>
                  </div>
                  <div className="whitespace-nowrap font-mono text-[12px] text-[#5b7080]">In final quote</div>
                </div>
              </div>

              <div className="flex flex-wrap items-end justify-between gap-4 border-t border-[#b9502b]/40 pt-5">
                <div>
                  <div className="mono-label text-[#4c6070]">Indicative total</div>
                  <div className="mt-1.5 inline-flex items-center gap-2 rounded-full border border-[#b9502b]/25 bg-[#b9502b]/[0.07] px-3 py-1.5 text-[12px] text-[#3c5060]">
                    <ShieldCheck size={13} className="text-[#a5461f]" />
                    No payment today · request a verified quote
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display text-[52px] leading-none text-[#152531]">{usd(patientTotal)}</div>
                  <div className="mt-1 font-mono text-[11px] text-[#a5461f]">Final quote after clinical review</div>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#152531]/8 bg-[#152531]/[0.02] p-4">
                <div className="text-[13px] font-semibold text-[#152531]">What's included</div>
                <ul className="mt-2.5 space-y-1.5">
                  {quote.inclusions.map((i) => (
                    <li key={i} className="flex items-start gap-2 text-[12.5px] text-[#3c5060]">
                      <Check size={13} className="mt-0.5 shrink-0 text-[#b9502b]" /> {i}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-[#152531]/8 bg-[#152531]/[0.02] p-4">
                <div className="text-[13px] font-semibold text-[#152531]">What happens next</div>
                <ol className="mt-2.5 space-y-1.5 text-[12.5px] leading-relaxed text-[#3c5060]">
                  <li><b className="text-[#1b2c38]">1.</b> A named coordinator calls you within one working day.</li>
                  <li><b className="text-[#1b2c38]">2.</b> Upload reports for a hospital second opinion.</li>
                  <li><b className="text-[#1b2c38]">3.</b> Confirm dates; we prepare your visa file and travel.</li>
                  <li><b className="text-[#1b2c38]">4.</b> If you proceed, your coordinator explains the final verified quote and payment options through a licensed payment partner — never to Nexura.</li>
                </ol>
              </div>
            </div>

            <div className="rounded-2xl border border-[#96580f]/25 bg-[#96580f]/[0.06] px-4 py-3.5 text-[12.5px] leading-relaxed text-[#6b4a1c]">
              <b className="text-[#96580f]">Indicative estimate only.</b> This planning figure is not a medical offer and no
              payment is taken today. After a clinician reviews your records, the hospital confirms the procedure, stay and
              inclusions. Your final itemised quote sets out hospital charges, the Nexura coordination fee, travel and stay,
              visa and document filing, taxes and any other applicable charges.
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
                    <Loader2 size={16} className="animate-spin" /> Checking estimate…
                  </>
                ) : (
                  <>
                    Continue to my details <ArrowRight size={16} />
                  </>
                )}
              </button>
            </div>
            <p className="text-right font-mono text-[11px] text-[#5c7181]">
              {quoteLoading ? "Refreshing your estimate…" : verified ? "✓ Indicative estimate checked" : "Preparing your estimate…"}
            </p>
          </div>
        )}

        {step === 2 && quote && (
          <form onSubmit={submit} className="animate-fade-up space-y-5" noValidate>
            <div className="glass-strong rounded-[26px] p-6 sm:p-7">
              <div className="mono-label text-[#a5461f]">Almost there</div>
              <h2 className="font-display mt-2 text-[32px] leading-none text-[#152531]">Who is the patient?</h2>
              <p className="mt-2 text-[13px] text-[#4c6070]">We only ask for what the coordinator needs to open your care file. You can add reports after sending your request.</p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="name" className="mono-label text-[#4c6070]">Full name (as on passport)</label>
                  <input id="name" value={name} onChange={(e) => { setName(e.target.value); clearError("name"); }} className="field mt-2" placeholder="Full name as on passport" autoComplete="name" maxLength={120} aria-invalid={!!errors.name} />
                  {errors.name && <p className="mt-1.5 text-[12px] text-[#aa4136]">{errors.name}</p>}
                </div>
                <div>
                  <label htmlFor="email" className="mono-label text-[#4c6070]">Email</label>
                  <input id="email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); clearError("email"); }} className="field mt-2" placeholder="you@example.com" autoComplete="email" maxLength={180} aria-invalid={!!errors.email} />
                  {errors.email && <p className="mt-1.5 text-[12px] text-[#aa4136]">{errors.email}</p>}
                </div>
                <div>
                  <label htmlFor="phone" className="mono-label text-[#4c6070]">Phone / WhatsApp</label>
                  <input id="phone" value={phone} onChange={(e) => { setPhone(e.target.value); clearError("phone"); }} className="field mt-2" placeholder="+44 7700 900000" autoComplete="tel" maxLength={40} aria-invalid={!!errors.phone} />
                  {errors.phone && <p className="mt-1.5 text-[12px] text-[#aa4136]">{errors.phone}</p>}
                </div>
                <div>
                  <label htmlFor="nationality" className="mono-label text-[#4c6070]">Country of residence</label>
                  <input id="nationality" value={nationality} onChange={(e) => { setNationality(e.target.value); clearError("nationality"); }} className="field mt-2" placeholder={corridor.countries[0]} autoComplete="country-name" maxLength={80} aria-invalid={!!errors.nationality} />
                  {errors.nationality && <p className="mt-1.5 text-[12px] text-[#aa4136]">{errors.nationality}</p>}
                </div>
                <div>
                  <span className="mono-label text-[#4c6070]">Coordinator</span>
                  <div className="mt-2 flex min-h-[42px] items-center gap-2 rounded-xl border border-[#152531]/10 bg-[#152531]/[0.03] px-3 py-2 text-[12.5px] text-[#3c5060]">
                    A named coordinator is assigned when your request is received · {corridor.languages.join(" / ")} support
                  </div>
                </div>
              </div>

              <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-2xl border border-[#152531]/10 bg-[#152531]/[0.035] p-4">
                <input type="checkbox" checked={consent} onChange={(e) => { setConsent(e.target.checked); clearError("consent"); }} className="mt-0.5 h-4 w-4 accent-[#b9502b]" />
                <span className="text-[12.5px] leading-relaxed text-[#3c5060]">
                  <b className="text-[#152531]">Consent to care coordination.</b> I agree that Nexura may process my health
                  information to obtain a hospital opinion, prepare a quote and coordinate travel and visa support. I understand
                  Nexura is not a medical provider, does not give clinical advice, and does not hold my money — any payments, when
                  live, settle through a licensed payment partner. I can withdraw consent, request a copy of my record or ask for
                  erasure at any time.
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
                      Request a verified quote <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </div>
              <p className="mt-3 text-right font-mono text-[11px] text-[#5c7181]">
                Prototype only · no payment is taken · your request opens a private care file
              </p>
            </div>
          </form>
        )}
      </div>

      {/* ------------------------------------------------------------ sticky summary */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card overflow-hidden rounded-[26px]">
          <div className="border-b border-[#152531]/8 px-5 py-4">
            <div className="mono-label text-[#5b7080]">Care plan summary</div>
            <div className="mt-1 text-[15px] font-semibold text-[#152531]">{procedure.shortName} · indicative estimate</div>
            <div className="mt-0.5 text-[12px] text-[#4c6070]">{corridor.name} · treatment city confirmed after review</div>
          </div>
          <div className="space-y-3 px-5 py-4 text-[12.5px]">
            {[
              ["Corridor", corridor.name],
              ["Departure", departureCity || corridor.cities[0]?.name || "—"],
              ["Procedure", procedure.name],
              ["Treatment city", "Confirmed in your final quote"],
              ["Hospital partner", "Confirmed in your final quote"],
              ["Treating clinician", "Confirmed in your final quote"],
              ["Stay", procedure.hospitalStay],
              ["Travel", `${travelTier === "comfort" ? "Comfort" : "Essential"} · ${companions === 0 ? "solo" : `+${companions} companion${companions > 1 ? "s" : ""}`}`],
              ["Visa", corridor.visa.required ? `${corridor.visa.type} · ${corridor.visa.validity}` : "Not required"],
            ].map(([k, v]) => (
              <div key={k} className="flex items-start justify-between gap-4">
                <span className="text-[#5b7080]">{k}</span>
                <span className="max-w-[62%] text-right text-[#2a3d4b]">{v}</span>
              </div>
            ))}
          </div>
          {quote && (
            <div className="border-t border-[#152531]/8 bg-[#152531]/[0.045] px-5 py-4">
              <div className="flex items-end justify-between">
                <div>
                  <div className="mono-label text-[#5b7080]">Indicative estimate</div>
                  <div className="mt-0.5 text-[11px] text-[#4c6070]">No payment today · request a verified quote</div>
                </div>
                <div className="font-display text-[36px] leading-none text-[#152531]">{usd(patientTotal)}</div>
              </div>
              <div className="mt-3 space-y-1.5 border-t border-[#152531]/8 pt-3 text-[11.5px] text-[#4c6070]">
                <div className="flex justify-between"><span>Hospital charges</span><span className="font-mono text-[#3c5060]">{usd(quote.tariffUsd)}</span></div>
                <div className="flex justify-between"><span>Nexura coordination</span><span className="font-mono text-[#3c5060]">{usd(quote.platformFeeUsd)}</span></div>
                <div className="flex justify-between"><span>Travel &amp; stay</span><span className="font-mono text-[#3c5060]">{usd(quote.travelTotalUsd)}</span></div>
                <div className="flex justify-between"><span>Visa / document filing</span><span className="font-mono text-[#3c5060]">{usd(quote.visaUsd)}</span></div>
                <div className="flex justify-between"><span>Taxes &amp; applicable charges</span><span className="font-mono text-[#3c5060]">Final quote</span></div>
              </div>
            </div>
          )}
        </div>
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#152531]/8 bg-[#152531]/[0.02] px-4 py-3.5">
          <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#b9502b]" />
          <p className="text-[11.5px] leading-relaxed text-[#4c6070]">
            No real payment is taken in this prototype. When payments go live, they run through a licensed payment partner;
            Nexura never holds or pools patient funds.
          </p>
        </div>
      </aside>
    </div>
  );
}
