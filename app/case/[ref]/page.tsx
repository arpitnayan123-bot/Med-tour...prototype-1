import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Check,
  CircleDollarSign,
  Clock3,
  CreditCard,
  FileText,
  Headphones,
  MapPin,
  MessageCircle,
  Plane,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { patientCase } from "@/lib/db";
import { STAGES, getProcedure } from "@/lib/catalog";
import PatientDocs from "@/components/PatientDocs";
import CaseThread, { type ThreadMessage } from "@/components/CaseThread";
import PatientPrivacy from "@/components/PatientPrivacy";

const usd = (n: number) => `$${Math.round(Number(n)).toLocaleString("en-US")}`;

const REFUND_LABEL: Record<string, string> = {
  requested: "Request received",
  finance_review: "In finance review",
  approved: "Approved",
  psp_submitted: "Sent to payment partner",
  settled: "Refunded",
  failed: "Payment failed — our team will contact you",
};

function fmt(iso: string) {
  try {
    return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
  } catch {
    return iso;
  }
}

export const dynamic = "force-dynamic";

export default async function CasePage({
  params,
  searchParams,
}: {
  params: Promise<{ ref: string }>;
  searchParams: Promise<{ token?: string; new?: string }>;
}) {
  const { ref } = await params;
  const sp = await searchParams;
  const token = sp.token || "";
  const view = token.length >= 16 ? patientCase(ref.toUpperCase(), token) : null;
  if (!view) notFound();

  const c = view.case;
  const stageIndex = STAGES.findIndex((s) => s.id === c.stage);
  const procedure = getProcedure(c.procedureId);
  const nextStage = STAGES[stageIndex + 1];
  const pendingDocs = view.documents.filter((d) => d.status === "pending" || d.status === "rejected").length;
  const reviewDocs = view.documents.filter((d) => d.status === "uploaded").length;
  const hold = view.payments.find((p: any) => p.kind === "reservation_hold");
  const balance = view.payments.find((p: any) => p.kind === "package_balance");
  const activeRefund = view.refunds[0];

  return (
    <main className="bg-grid relative min-h-screen pb-20">
      <div className="hero-glow pointer-events-none absolute inset-x-0 top-0 h-[460px] opacity-60" />

      {/* top bar */}
      <header className="relative border-b border-[#3a2c22]/8 bg-[#f4eddf]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[64px] max-w-[1180px] items-center justify-between px-5 sm:px-8">
          <Link href="/" className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#5a493b] hover:text-[#2b211a]">
            <ArrowLeft size={15} /> Nexura
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 font-mono text-[11px] text-[#7f6c58] sm:flex">
              <ShieldCheck size={13} className="text-[#b9502b]" /> private link · do not share
            </span>
            <span className="rounded-full border border-[#3a2c22]/12 bg-[#3a2c22]/[0.04] px-3 py-1 font-mono text-[11.5px] text-[#33281f]">{c.ref}</span>
          </div>
        </div>
      </header>

      <div className="relative mx-auto max-w-[1180px] px-5 pt-8 sm:px-8">
        {sp.new === "1" && (
          <div className="animate-fade-up mb-6 flex flex-wrap items-center gap-4 rounded-2xl border border-[#b9502b]/35 bg-[#b9502b]/[0.09] px-5 py-4">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#b9502b] text-[#fdf8ee]">
              <Check size={16} strokeWidth={2.6} />
            </span>
            <div className="flex-1">
              <div className="text-[14px] font-semibold text-[#2b211a]">Your care file is open.</div>
              <div className="text-[12.5px] text-[#7a4f33]">
                Save this private link — it is the only way back in. Your coordinator Priya will call within one working day.
              </div>
            </div>
          </div>
        )}

        {/* summary */}
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <div className="mono-label text-[#a5461f]">Care file · opened {fmt(c.createdAt)}</div>
            <h1 className="font-display mt-2 text-[42px] leading-[1.02] text-[#2b211a] sm:text-[54px]">
              {c.patientName.split(" ")[0]}'s <span className="italic text-[#a5461f]">{procedure?.shortName ?? c.procedureName}</span> journey
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[#5a493b]">
              <span className="inline-flex items-center gap-1.5"><Stethoscope size={14} className="text-[#a5461f]" /> {c.procedureName}</span>
              <span className="inline-flex items-center gap-1.5"><MapPin size={14} className="text-[#a5461f]" /> {c.hospitalName}, {c.hospitalCity}</span>
              <span className="inline-flex items-center gap-1.5"><Plane size={14} className="text-[#a5461f]" /> {c.departureCity || c.corridor} → {c.hospitalCity}</span>
            </div>
          </div>
          <div className="rounded-2xl border border-[#3a2c22]/10 bg-[#3a2c22]/[0.03] px-5 py-3.5">
            <div className="mono-label text-[#7f6c58]">Assigned coordinator</div>
            <div className="mt-1 flex items-center gap-2 text-[14px] font-semibold text-[#2b211a]">
              <Headphones size={15} className="text-[#a5461f]" /> {c.coordinator}
            </div>
            <div className="mt-0.5 text-[11.5px] text-[#6f5d4c]">Replies in English & Swahili · 24/7 line in production</div>
          </div>
        </div>

        {/* stage rail */}
        <div className="scrollbar-thin mt-8 overflow-x-auto pb-2">
          <div className="flex min-w-[820px] items-center gap-1.5">
            {STAGES.map((s, i) => {
              const done = i < stageIndex;
              const current = i === stageIndex;
              return (
                <div key={s.id} className="flex flex-1 items-center gap-1.5">
                  <div
                    className={`flex flex-1 items-center gap-2 rounded-xl border px-3 py-2.5 ${
                      current
                        ? "border-[#b9502b]/60 bg-[#b9502b]/[0.12]"
                        : done
                        ? "border-[#b9502b]/20 bg-[#b9502b]/[0.04]"
                        : "border-[#3a2c22]/8 bg-[#3a2c22]/[0.015]"
                    }`}
                  >
                    <span
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded-full font-mono text-[10px] ${
                        current ? "bg-[#b9502b] text-[#fdf8ee]" : done ? "bg-[#b9502b]/25 text-[#a5461f]" : "bg-[#3a2c22]/8 text-[#8d7a65]"
                      }`}
                    >
                      {done ? <Check size={11} strokeWidth={3} /> : i + 1}
                    </span>
                    <span className={`whitespace-nowrap text-[12px] font-semibold ${current ? "text-[#2b211a]" : done ? "text-[#7a5a3e]" : "text-[#8d7a65]"}`}>{s.patientLabel}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-7 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          {/* ------------------------------------------------ left column */}
          <div className="space-y-6">
            {/* next step */}
            <section className="glass-strong rounded-[26px] p-6">
              <div className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-[#a0661a]/30 bg-[#a0661a]/10 text-[#a0661a]">
                  <Clock3 size={19} />
                </span>
                <div className="flex-1">
                  <div className="mono-label text-[#a0661a]">What happens now</div>
                  <h2 className="mt-1.5 text-[18px] font-semibold text-[#2b211a]">
                    {nextStage ? STAGES[stageIndex].hint : "Your journey is complete — stay in touch with your care team."}
                  </h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {pendingDocs > 0 && (
                      <span className="chip !border-[#aa4136]/30 !text-[#8c3229]">{pendingDocs} document{pendingDocs > 1 ? "s" : ""} to upload</span>
                    )}
                    {reviewDocs > 0 && (
                      <span className="chip !border-[#a0661a]/30 !text-[#a0661a]">{reviewDocs} in review by your coordinator</span>
                    )}
                    {pendingDocs === 0 && reviewDocs === 0 && (
                      <span className="chip !border-[#b9502b]/30 !text-[#a5461f]">Documents complete</span>
                    )}
                    {nextStage && <span className="chip">Next: {nextStage.patientLabel}</span>}
                  </div>
                </div>
              </div>
            </section>

            {/* documents */}
            <section className="glass-strong rounded-[26px] p-6">
              <PatientDocs
                refCode={c.ref}
                token={token}
                docs={view.documents.map((d: any) => ({
                  id: Number(d.id), name: String(d.name), category: String(d.category), status: String(d.status), required: Number(d.required),
                  uploaded_at: d.uploaded_at ? String(d.uploaded_at) : null, verified_at: d.verified_at ? String(d.verified_at) : null, verified_by: d.verified_by ? String(d.verified_by) : null,
                  rejection_reason: d.rejection_reason ? String(d.rejection_reason) : null,
                }))}
              />
            </section>

            {/* messages */}
            <section className="glass-strong rounded-[26px] p-6" id="messages">
              <CaseThread
                messages={(view.messages as any[]).map((m): ThreadMessage => ({
                  id: Number(m.id), sender_role: String(m.sender_role), sender_name: String(m.sender_name), body: String(m.body), created_at: String(m.created_at),
                }))}
                sendUrl={`/api/patient/${c.ref}/messages`}
                extraBody={{ token }}
                canSend
                coordinator={c.coordinator}
                note="Ask about documents, visa filing, travel or appointments…"
              />
              <p className="mt-3 text-[11px] leading-relaxed text-[#8d7a65]">
                Your coordinator replies personally. Nexura does not use automated or AI clinical advice — treatment decisions are made by
                your named surgeon and care team.
              </p>
            </section>

            {/* payments */}
            <section className="glass-strong rounded-[26px] p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-semibold text-[#2b211a]">Payments & protection</h2>
                <span className="chip"><CreditCard size={12} /> Licensed payment partner · demo</span>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#3a2c22]/8 bg-[#3a2c22]/[0.02] p-4">
                  <div className="flex items-center justify-between">
                    <span className="mono-label text-[#7f6c58]">Reservation hold</span>
                    {hold && <span className="rounded-full border border-[#b9502b]/30 bg-[#b9502b]/10 px-2 py-0.5 font-mono text-[10px] text-[#a5461f]">{String(hold.status).replace("_demo", " (demo)")}</span>}
                  </div>
                  <div className="mt-2 font-display text-[32px] leading-none text-[#2b211a]">{usd(Number(hold?.amount_usd ?? 0))}</div>
                  <div className="mt-1.5 text-[12px] text-[#6f5d4c]">Refundable · held by the licensed payment partner, not by Nexura · {hold?.reference}</div>
                </div>
                <div className="rounded-2xl border border-[#3a2c22]/8 bg-[#3a2c22]/[0.02] p-4">
                  <div className="flex items-center justify-between">
                    <span className="mono-label text-[#7f6c58]">Package balance</span>
                    <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${balance ? "border-[#b9502b]/30 bg-[#b9502b]/10 text-[#a5461f]" : "border-[#3a2c22]/12 text-[#6f5d4c]"}`}>
                      {balance ? String(balance.status).replace("_demo", " (demo)") : "Due before admission"}
                    </span>
                  </div>
                  <div className="mt-2 font-display text-[32px] leading-none text-[#2b211a]">{usd(Number(balance?.amount_usd ?? Number(c.totalUsd) - Number(hold?.amount_usd ?? 0)))}</div>
                  <div className="mt-1.5 text-[12px] text-[#6f5d4c]">Paid directly to the hospital through the licensed partner; Nexura's fee is itemised separately</div>
                </div>
              </div>
              {activeRefund && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#a0661a]/25 bg-[#a0661a]/[0.06] px-4 py-3">
                  <span className="text-[12.5px] text-[#6d4b20]">Refund of {usd(Number(activeRefund.amount_usd))} — {activeRefund.reason}</span>
                  <span className="font-mono text-[11px] text-[#a0661a]">
                    {REFUND_LABEL[String(activeRefund.status)] ?? String(activeRefund.status).replace(/_/g, " ")}
                  </span>
                </div>
              )}
              <p className="mt-4 text-[11.5px] leading-relaxed text-[#8d7a65]">
                Refund policy: every request goes through finance review, approval, payment from the licensed partner and
                settlement. Each step is recorded permanently and shown here. Any unused currency reserve is returned after the
                final hospital bill.
              </p>
            </section>

            {/* timeline */}
            <section className="glass-strong rounded-[26px] p-6">
              <h2 className="text-[16px] font-semibold text-[#2b211a]">Timeline</h2>
              <ol className="mt-5 space-y-0">
                {(view.events as any[]).map((e, i, arr) => (
                  <li key={e.id} className="relative flex gap-4 pb-5 last:pb-0">
                    {i < arr.length - 1 && <span className="absolute left-[5px] top-3.5 h-full w-px bg-[#3a2c22]/10" />}
                    <span className={`relative mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full border-2 ${i === 0 ? "border-[#b9502b] bg-[#b9502b]" : "border-[#3a2c22]/25 bg-[#f4eddf]"}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <span className="text-[13.5px] font-semibold text-[#2b211a]">{e.title}</span>
                        <span className="font-mono text-[10.5px] text-[#8d7a65]">{fmt(e.created_at)}</span>
                      </div>
                      {e.detail && <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#6f5d4c]">{e.detail}</p>}
                      <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#9b8872]">{e.actor}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          {/* ------------------------------------------------ right column */}
          <div className="space-y-6">
            {/* quote */}
            <section className="glass-strong rounded-[26px] p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-semibold text-[#2b211a]">Your quote</h2>
                <span className="chip"><BadgeCheck size={12} className="text-[#b9502b]" /> itemised · 10% fee</span>
              </div>
              <div className="mt-4 space-y-2.5 text-[13px]">
                {[
                  ["Hospital package", usd(c.tariffUsd), "Published tariff, named surgeon included"],
                  ["Nexura coordination (10%)", usd(c.platformFeeUsd), "Quote, documents, visa file, coordinator"],
                  ["Travel & stay + 6% handling", usd(c.travelUsd), `${c.travelTier === "comfort" ? "Comfort" : "Essential"} tier · ${c.companions === 0 ? "solo" : `${c.companions} companion${c.companions > 1 ? "s" : ""}`}`],
                  [c.fxCapPct > 0 ? "Visa & document filing" : "Identity verification", usd(c.visaUsd), c.fxCapPct > 0 ? `${view.visa?.type} · ${view.visa?.validity}` : "Domestic / NRI check"],
                  [`Currency protection reserve`, usd(c.fxUsd), `Capped at ${c.fxCapPct}% · unused is refunded`],
                ].map(([k, v, d]) => (
                  <div key={k} className="border-b border-[#3a2c22]/6 pb-2.5 last:border-0">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#46372b]">{k}</span>
                      <span className="font-mono text-[#2b211a]">{v}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#8d7a65]">{d}</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-end justify-between border-t border-[#b9502b]/40 pt-4">
                <div>
                  <div className="mono-label text-[#6f5d4c]">Total, all-in</div>
                  <div className="mt-1 text-[11px] text-[#7f6c58]">Hospital commission {usd(c.commissionUsd)} already included — not added</div>
                </div>
                <div className="font-display text-[40px] leading-none text-[#2b211a]">{usd(c.totalUsd)}</div>
              </div>
            </section>

            {/* visa checklist */}
            {view.visa && (
              <section className="glass-strong rounded-[26px] p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-[16px] font-semibold text-[#2b211a]">Visa & entry file</h2>
                  <span className="chip"><CalendarDays size={12} /> visa rules · Nov 2026</span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {[
                    ["Route", view.visa.type],
                    ["Validity", view.visa.validity],
                    ["Entries", view.visa.entries],
                    ["Codes", view.visa.codes],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-xl border border-[#3a2c22]/8 bg-[#3a2c22]/[0.02] px-3 py-2.5">
                      <div className="mono-label !text-[9.5px] text-[#8d7a65]">{k}</div>
                      <div className="mt-1 text-[12.5px] font-medium text-[#33281f]">{v}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 text-[12px] font-semibold text-[#5e4c3d]">Carry these to the visa centre</div>
                <ul className="mt-2 space-y-1.5">
                  {view.visa.documents.map((d: string) => (
                    <li key={d} className="flex items-start gap-2 text-[12.5px] text-[#5a493b]">
                      <Check size={13} className="mt-0.5 shrink-0 text-[#b9502b]" /> {d}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 rounded-xl border border-[#3a2c22]/8 bg-[#3a2c22]/[0.045] px-3.5 py-3 text-[11.5px] leading-relaxed text-[#6f5d4c]">{view.visa.note}</p>
              </section>
            )}

            {/* consent */}
            <section className="glass-strong rounded-[26px] p-6">
              <h2 className="text-[16px] font-semibold text-[#2b211a]">Consent & your data</h2>
              {(view as any).consents?.map((con: any) => (
                <div key={con.id} className="mt-4 rounded-2xl border border-[#3a2c22]/8 bg-[#3a2c22]/[0.02] p-4">
                  <div className="flex items-center justify-between">
                    <span className="mono-label text-[#a5461f]">Consent {con.version}</span>
                    <span className="font-mono text-[10.5px] text-[#7f6c58]">{fmt(con.granted_at)}</span>
                  </div>
                  <ul className="mt-2.5 space-y-1.5">
                    {String(con.purposes).split(";").map((p: string) => (
                      <li key={p} className="flex items-start gap-2 text-[12.5px] text-[#5a493b]">
                        <Check size={13} className="mt-0.5 shrink-0 text-[#b9502b]" /> {p.trim()}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <PatientPrivacy refCode={c.ref} token={token} />
              <p className="mt-3 text-[11.5px] leading-relaxed text-[#7f6c58]">
                Request a copy of your record from your coordinator — we'll send a portable file with everything we hold. Erasure
                removes your name, contact details, notes and messages; financial records are kept under your anonymous case
                reference as required by law.
              </p>
            </section>

            <Link href="/book" className="btn-ghost w-full">
              <UserRound size={15} /> Start a plan for someone else
            </Link>
            <div className="flex items-center justify-center gap-2 text-[11px] text-[#9b8872]">
              <CircleDollarSign size={12} /> Demo data only · no real payment · no clinical advice
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
