import { ChevronDown, ShieldAlert } from "lucide-react";

const FAQS: { q: string; a: string }[] = [
  {
    q: "What is Nexura — and what is it not?",
    a: "Nexura is a care-coordination platform: one secure care file for the patient, coordinator, hospital and clinicians. It is not a hospital, clinic, insurer or travel agency. Licensed hospitals, surgeons and clinicians provide care; Nexura organises the file, quote, travel, recovery and follow-up around it.",
  },
  {
    q: "How are prices shown?",
    a: "Indicative prices — final quote after clinical review. Only verified, sourced and dated prices are published; anything missing reads “Request a verified quote” — never zero and never an estimate. A final quote is itemised: hospital scope, Nexura coordination fee, travel, visa, taxes and any disclosed hospital commission shown separately.",
  },
  {
    q: "Does Nexura use AI to diagnose or prescribe?",
    a: "No. Nexura does not diagnose, prescribe, triage or make automated clinical decisions. Clinical decisions rest with registered clinicians and the treating hospital. Any future administrative AI is human-reviewed and separately approved.",
  },
  {
    q: "Who signs the fit-to-fly decision?",
    a: "A credentialed clinician with the right scope signs the fit-to-fly decision. Licensed clinical observations are recorded separately from patient-reported diary entries, and an unsigned case never shows “cleared to fly”.",
  },
  {
    q: "Is complication cover included?",
    a: "Only where a licensed insurer or TPA underwrites it, with eligibility, limits, exclusions and claims steps published. Nexura never describes unauthorised protection as insurance.",
  },
  {
    q: "What happens in an emergency?",
    a: "Nexura is not an emergency service and does not replace local emergency care. If you think you are having a medical emergency, contact your local emergency services immediately. Red-flag symptoms in the portal surface emergency guidance first and alert the on-call clinician.",
  },
  {
    q: "Who can see my records?",
    a: "Only the people whose role requires it, for the purpose you consented to: you, your assigned coordinator, treating clinicians, and a hospital or partner only where access is explicitly shared and scoped. Every access and change is logged. Consent is versioned and can be withdrawn; you can request a copy of your record or erasure.",
  },
  {
    q: "How do you decide to add a new specialty or country?",
    a: "One pathway at a time, after demand, partner quality, clinical readiness, patient experience and unit-economics gates pass. Chronic care starts with one validated condition; child development and mental health start with one verified multidisciplinary partner.",
  },
  {
    q: "Is this a live medical service?",
    a: "No. This is an investor-facing prototype. Every case, document and payment shown is synthetic; no real payment is taken and no clinical advice is given.",
  },
];

export default function Faq() {
  return (
    <div className="faq-list">
      {FAQS.map((item, i) => (
        <details key={item.q} className="faq-item">
          <summary>
            <span className="font-mono text-[10.5px] font-medium tracking-[0.16em] text-[#a5461f]">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="faq-q">{item.q}</span>
            <ChevronDown size={16} aria-hidden className="faq-chevron" />
          </summary>
          <div className="faq-a">{item.a}</div>
        </details>
      ))}
      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#aa4136]/20 bg-[#aa4136]/[0.05] px-4 py-3.5">
        <ShieldAlert size={16} className="mt-0.5 shrink-0 text-[#aa4136]" aria-hidden />
        <p className="text-[12px] leading-relaxed text-[#6d3b35]">
          <b className="font-semibold text-[#8c3229]">Medical emergency?</b> Nexura coordinates planned care only. If you
          think you are having a medical emergency, contact your local emergency services immediately — do not wait for a
          reply in the portal.
        </p>
      </div>
    </div>
  );
}
