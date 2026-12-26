/**
 * Care-pathway content (brief sections C, D and K): surgical travel, recovery
 * and fit-to-fly, chronic care and child development / mental health.
 *
 * Status labels are deliberately explicit. Nothing here is a claim that a
 * clinical service is live: the prototype displays the pathway design and what
 * must be true before each module opens.
 */

export type PathwayStatus = "pilot_build" | "gated";

export const PATHWAY_STATUS_LABEL: Record<PathwayStatus, string> = {
  pilot_build: "Pilot build · verification in progress",
  gated: "Gated module · opens only after gates pass",
};

export type PathwayStep = {
  title: string;
  owner: string;
  detail: string;
};

export type CarePathway = {
  id: string;
  name: string;
  kicker: string;
  status: PathwayStatus;
  statusLabel: string;
  summary: string;
  onlineFirst: string;
  inCountry: string;
  gate: string;
  steps: PathwayStep[];
};

export const CARE_PATHWAYS: CarePathway[] = [
  {
    id: "surgical",
    name: "Planned surgery & recovery",
    kicker: "Pilot pathway",
    status: "pilot_build",
    statusLabel: "Pilot build · partner and protocol verification in progress",
    summary:
      "From first enquiry to home follow-up inside one care file. The pilot corridor is East Africa → Bengaluru / Chennai, starting with one surgical pathway and a small set of hospital partners.",
    onlineFirst:
      "Enquiry, records and review, quote, consent, visa file and most follow-up are designed to work digitally.",
    inCountry:
      "Examination, surgery, hands-on recovery care and any in-person review that cannot be done safely remotely.",
    gate:
      "Opens only after signed partner agreements, clinical protocol approval and a supervised pilot with zero unresolved critical safety events.",
    steps: [
      { title: "Enquiry received", owner: "Patient · coordinator", detail: "Contact verified, consent to contact recorded, red-flag screening question asked and the case file opened." },
      { title: "Documents", owner: "Coordinator · authorised verifier", detail: "Checklist issued. Patient sees Pending / Verified / Rejected with a reason. Completeness checks never auto-verify clinical content." },
      { title: "Local review", owner: "Home-country physician", detail: "A structured summary and any fitness concerns are recorded before travel." },
      { title: "Specialist plan", owner: "Treating specialist · coordinator", detail: "Proposed procedure, hospital stay, diagnostics and exclusions confirmed by the treating team." },
      { title: "Three options", owner: "Coordinator · finance · clinician", detail: "Value, clinical and premium options with total cost, scope, inclusions, exclusions and an expiry date." },
      { title: "Consent", owner: "Patient or guardian · clinician", detail: "Understanding confirmed. Scope, risks, fees and data use recorded in a new consent version." },
      { title: "Visa file", owner: "Coordinator · patient", detail: "Documents tracked against dated corridor rules. Nexura prepares the file; no visa outcome is guaranteed." },
      { title: "Travel plan", owner: "Coordinator · patient", detail: "Itinerary, companion support, accessibility needs, transfer and stay confirmed." },
      { title: "Admission & treatment", owner: "Hospital partner · surgeon", detail: "Partner-confirmed dates and discharge summary only — Nexura never invents clinical details." },
      { title: "Recovery milestones", owner: "Recovery partner · clinician · coordinator", detail: "Mobility, physiotherapy, nutrition, accessibility and observations tracked against a plan with a named owner." },
      { title: "Fit-to-fly", owner: "Licensed, privileged clinician", detail: "The fit-to-fly decision is signed by a credentialed clinician and attached to the discharge and travel plan." },
      { title: "Home follow-up", owner: "Home clinician · coordinator", detail: "Remote reviews and a shared summary to the patient’s own doctor with consent." },
      { title: "Outcome review", owner: "Clinician · outcomes lead", detail: "Validated measures with dates and missing-data reasons. Only audited aggregates are ever published." },
    ],
  },
  {
    id: "recovery",
    name: "Recovery & fit-to-fly",
    kicker: "Pilot build",
    status: "pilot_build",
    statusLabel: "Pilot build · partner-first recovery, no building lease",
    summary:
      "Recovery is planned, not improvised: a named recovery partner, structured milestones and clear escalation. Partner facilities come first; Nexura does not lease a recovery building before demand is proven.",
    onlineFirst:
      "The recovery plan, diary, appointment schedule and follow-up reviews.",
    inCountry:
      "Hands-on physiotherapy, clinical observations and any care that needs a licensed professional present.",
    gate:
      "Opens only with a named recovery partner, credential verification, approved observation scope and an escalation protocol.",
    steps: [
      { title: "Partner-first recovery tiers", owner: "Operations · clinical lead", detail: "Verified recovery partners — facility or hotel-based stay with recorded accessibility and companion policy — before any Nexura-leased premises." },
      { title: "Licensed clinical observations", owner: "Licensed recovery clinicians", detail: "Observations recorded by licensed clinicians, alongside patient-reported diary entries, each labelled by source." },
      { title: "Physiotherapy, nutrition & accessibility", owner: "Recovery partner · coordinator", detail: "Each need has an owner, schedule and completion status. Equipment, companion and accessibility needs live in the same plan." },
      { title: "Early-warning escalation", owner: "On-call clinician", detail: "Out-of-range observations trigger a human check. Red-flag symptoms show emergency guidance first — never a wait-for-reply message." },
      { title: "Fit-to-fly sign-off", owner: "Credentialed clinician", detail: "Only a credentialed, privileged clinician can sign. An unsigned case never shows “cleared to fly”." },
      { title: "Complication support", owner: "Clinician · licensed insurer / TPA", detail: "Complications are managed by licensed clinicians. Cover is described as insurance only where underwritten by a licensed insurer or TPA, with eligibility, limits, exclusions and claims steps published." },
    ],
  },
  {
    id: "chronic",
    name: "Chronic care",
    kicker: "Future module",
    status: "gated",
    statusLabel: "Gated · starts with one validated condition",
    summary:
      "Online-first follow-up for one validated condition, with clear review dates and escalation. Added only after the surgical pilot passes its demand, recovery, safety and unit-economics gates.",
    onlineFirst:
      "Assessment, scheduled virtual reviews, home monitoring where appropriate and plan updates.",
    inCountry:
      "Hands-on examination, diagnostics or urgent care when a clinician decides remote care is not enough.",
    gate:
      "Opens only with one validated condition, an approved clinical protocol, positive contribution margin on completed cases and no safety gate breach.",
    steps: [
      { title: "Assessment & baseline", owner: "Verified clinician · coordinator", detail: "One condition, history, current medicines, baseline measures and accessibility needs recorded." },
      { title: "Care plan", owner: "Clinician", detail: "Goals, review dates, monitoring and red flags in one versioned plan the patient can read." },
      { title: "Virtual reviews", owner: "Clinician · coordinator", detail: "Scheduled tele-consultations; every change creates a new plan version with a reason." },
      { title: "Home monitoring where appropriate", owner: "Patient · clinician", detail: "Readings are labelled patient-reported. Threshold breaches route to a human clinician — never an automated decision." },
      { title: "Medication review", owner: "Authorised prescriber", detail: "Only the prescriber changes medication. Nexura never generates a prescription." },
      { title: "Escalation", owner: "Clinician · local care contact", detail: "Urgent issues are directed to local urgent care or emergency services and logged." },
      { title: "Outcome review", owner: "Clinician", detail: "Compare baseline with follow-up using clinician-selected measures and record missing data." },
      { title: "Subscription clarity", owner: "Finance · product", detail: "One published duration, what monitoring and reviews are included, and what happens on pause or cancel." },
    ],
  },
  {
    id: "child",
    name: "Child development & mental health",
    kicker: "Future module",
    status: "gated",
    statusLabel: "Gated · starts with one verified multidisciplinary partner",
    summary:
      "A verified multidisciplinary partner, guardian consent plus age-appropriate child assent, and school collaboration only with specific consent. Extra safeguarding and data protection apply from the first contact.",
    onlineFirst:
      "Assessment interviews, parent coaching, therapy sessions where clinically appropriate and progress reviews.",
    inCountry:
      "In-person multidisciplinary assessment or therapy when the clinical team decides remote care is not appropriate.",
    gate:
      "Opens only with a verified multidisciplinary partner, approved safeguarding policy, child-data privacy assessment and a consent/assent audit.",
    steps: [
      { title: "Verified partner directory", owner: "Partner clinical director", detail: "Only verified professionals are listed, with credentials, scope, language, age range, verification date and re-verification date." },
      { title: "Guardian consent + child assent", owner: "Guardian · child (age-appropriate) · clinician", detail: "Two separate records, explained in a way suited to the child’s age." },
      { title: "Multidisciplinary assessment", owner: "Verified partner clinicians", detail: "Assessed within licensed scope; no single unqualified professional diagnosis." },
      { title: "Individual goals", owner: "Family · clinician", detail: "Goals and measures are chosen with the family before intervention begins." },
      { title: "Intervention plan", owner: "Partner clinicians · guardian", detail: "Therapy plan, responsibilities, frequency, cost and review date." },
      { title: "Parent coaching", owner: "Partner clinicians", detail: "Practical support for caregivers at home." },
      { title: "School collaboration", owner: "Partner · guardian", detail: "Only with specific consent. Every sharing event records recipient, content and date; consent can be withdrawn." },
      { title: "Safeguarding & crisis escalation", owner: "Safeguarding lead", detail: "A named safeguarding lead, restricted access and an after-hours route. Emergency guidance is always visible." },
      { title: "Progress review", owner: "Clinician · family", detail: "Clinician-selected measures with dates and missing-data reasons. No cure or causal claims." },
    ],
  },
];

export function getCarePathway(id: string): CarePathway | undefined {
  return CARE_PATHWAYS.find((p) => p.id === id);
}

/** Non-negotiables that apply to every pathway. */
export const CARE_PRINCIPLES: { title: string; detail: string }[] = [
  {
    title: "Care-first, online where appropriate",
    detail: "Digital where it is safe and useful; in-country where hands-on care adds value. Travel is never sold as a default.",
  },
  {
    title: "A coordinator is not a clinician",
    detail: "Coordinators handle logistics, documents and schedules. Clinical review, observations and decisions belong to licensed clinicians.",
  },
  {
    title: "Fit-to-fly is signed by a clinician",
    detail: "Licensed clinical observations are recorded as such; patient-reported diary entries are labelled separately. Only a credentialed clinician signs fit-to-fly.",
  },
  {
    title: "No AI diagnosis, prescription or automated decisions",
    detail: "Nexura does not diagnose, prescribe or make automated clinical decisions. Any future administrative AI is human-reviewed and separately approved.",
  },
  {
    title: "Complication cover only through a licensed insurer or TPA",
    detail: "We never describe unauthorised protection as insurance. Eligibility, limits, exclusions and claims steps are published when a licensed product exists.",
  },
  {
    title: "Partner-first before any building",
    detail: "Recovery starts with verified partner facilities. Nexura does not lease or operate a building until demand and partner economics are proven.",
  },
  {
    title: "One validated thing at a time",
    detail: "Chronic care begins with one validated condition; mental health and child development with one verified multidisciplinary partner.",
  },
  {
    title: "Guardians and children are protected",
    detail: "Guardian consent plus age-appropriate child assent, safeguarding leads and additional data protection apply to every child service.",
  },
  {
    title: "Evidence before claims",
    detail: "No fabricated outcomes, savings, accreditations or testimonials. Published outcomes need a numerator, denominator, dates and exclusions.",
  },
];

export type ExpansionGate = {
  gate: string;
  green: string;
  amber: string;
  red: string;
};

/** Qualitative stop / expand gates. Finance and clinical governance set the numbers before a pilot opens. */
export const EXPANSION_GATES: ExpansionGate[] = [
  {
    gate: "Demand",
    green: "Qualified enquiries and paid bookings hit the pre-agreed target for two consecutive months.",
    amber: "Volume below target but growing, or a strong validated niche with a signed corrective plan.",
    red: "No validated demand after the pre-agreed review window.",
  },
  {
    gate: "Partner quality",
    green: "Written agreement; licences, accreditation and clinician credentials verified and dated.",
    amber: "Minor documentation gaps with a dated remediation plan.",
    red: "Unresolved credential, quality or governance red flag.",
  },
  {
    gate: "Clinical readiness",
    green: "Named clinical owner, approved protocol, fit-to-fly, red-flag and safeguarding pathways live.",
    amber: "Non-critical protocol gaps with a mitigation plan.",
    red: "No supervised clinical pathway or escalation cover.",
  },
  {
    gate: "Patient experience",
    green: "Satisfaction target met and follow-up completion target met; complaints handled within policy.",
    amber: "One measure below target with a signed corrective plan.",
    red: "Serious unresolved patient-safety or consent incident.",
  },
  {
    gate: "Unit economics",
    green: "Positive contribution margin per completed case after all direct costs and recovery reserve.",
    amber: "Negative only inside a defined, board-approved learning window.",
    red: "Persistent negative margin without a credible path to positive.",
  },
];

export type ExceptionPath = {
  trigger: string;
  action: string;
  patientSees: string;
};

export const EXCEPTION_PATHS: ExceptionPath[] = [
  {
    trigger: "Missing or invalid document",
    action: "Coordinator requests the specific item; a verifier rejects with a reason.",
    patientSees: "“Document needs attention” with exactly what to fix.",
  },
  {
    trigger: "Clinician disagreement",
    action: "Clinical lead coordinates a second opinion; no forced consensus.",
    patientSees: "“Clinical review requires more time” with a next date.",
  },
  {
    trigger: "Abnormal symptoms or red flags",
    action: "Emergency guidance shown first; on-call clinician alerted and escalation logged.",
    patientSees: "“Urgent: contact local emergency care — we are calling you.”",
  },
  {
    trigger: "Complication",
    action: "Licensed clinician manages care; insurer/TPA notified per policy; recovery partner alerted.",
    patientSees: "“Complication support in progress” with a named contact.",
  },
  {
    trigger: "Refund request",
    action: "Finance starts maker-checker review; fee schedule and ledger referenced.",
    patientSees: "“Refund under review — decision by [date]” with the amount and reason.",
  },
  {
    trigger: "Safeguarding concern",
    action: "Restricted referral to the safeguarding lead; emergency services if immediate risk.",
    patientSees: "Minimal necessary wording; decisions are logged under restricted access.",
  },
  {
    trigger: "Consent withdrawal",
    action: "Future processing covered by that consent stops; legally required records are preserved.",
    patientSees: "“Withdrawal recorded — effect explained” with what is kept and why.",
  },
];
