/**
 * Patient-facing care-pathway content: planned surgery and recovery, recovery
 * and fit-to-fly, chronic care, and child development / mental health.
 *
 * Status labels are deliberately explicit. Nothing here claims a clinical
 * service is live; each pathway explains the journey and what must be true
 * before it opens.
 */

export type PathwayStatus = "prototype" | "planned";

export const PATHWAY_STATUS_LABEL: Record<PathwayStatus, string> = {
  prototype: "Prototype · verification in progress",
  planned: "Planned pathway",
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
  beforeOpening: string;
  steps: PathwayStep[];
};

export const CARE_PATHWAYS: CarePathway[] = [
  {
    id: "surgical",
    name: "Planned surgery & recovery",
    kicker: "Surgical care",
    status: "prototype",
    statusLabel: "Prototype · partner and clinical protocol verification in progress",
    summary:
      "From first enquiry to home follow-up inside one care file. The first planned route is East Africa → Bengaluru / Chennai, starting with one surgical pathway and a small set of verified hospital partners.",
    onlineFirst:
      "Enquiry, records and review, quote, consent, visa file and most follow-up are designed to work digitally.",
    inCountry:
      "Examination, surgery, hands-on recovery care and any in-person review that cannot be done safely remotely.",
    beforeOpening:
      "Open only after signed partner agreements, clinical protocol agreement and a supervised first phase with no unresolved critical safety event.",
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
    kicker: "Recovery care",
    status: "prototype",
    statusLabel: "Prototype · recovery with verified partner facilities",
    summary:
      "Recovery is planned, not improvised: a verified recovery partner, structured milestones and clear escalation. Care is arranged with verified partner facilities — Nexura coordinates your plan and follow-up.",
    onlineFirst:
      "The recovery plan, diary, appointment schedule and follow-up reviews.",
    inCountry:
      "Hands-on physiotherapy, clinical observations and any care that needs a licensed professional present.",
    beforeOpening:
      "Open only with a named recovery partner, credential verification, agreed observation scope and an escalation protocol.",
    steps: [
      { title: "Recovery plan & partner", owner: "Coordinator · clinical lead", detail: "A verified recovery partner — facility or hotel-based stay with recorded accessibility and companion policy — and a clear plan with milestones." },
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
    kicker: "Long-term care",
    status: "planned",
    statusLabel: "Planned · starts with one validated condition",
    summary:
      "Online-first follow-up for one validated condition, with clear review dates and escalation. Planned after the surgical pathway is verified for safety and recovery quality.",
    onlineFirst:
      "Assessment, scheduled virtual reviews, home monitoring where appropriate and plan updates.",
    inCountry:
      "Hands-on examination, diagnostics or urgent care when a clinician decides remote care is not enough.",
    beforeOpening:
      "Open only with one validated condition, an agreed clinical protocol and no unresolved safety concern.",
    steps: [
      { title: "Assessment & baseline", owner: "Verified clinician · coordinator", detail: "One condition, history, current medicines, baseline measures and accessibility needs recorded." },
      { title: "Care plan", owner: "Clinician", detail: "Goals, review dates, monitoring and red flags in one versioned plan the patient can read." },
      { title: "Virtual reviews", owner: "Clinician · coordinator", detail: "Scheduled tele-consultations; every change creates a new plan version with a reason." },
      { title: "Home monitoring where appropriate", owner: "Patient · clinician", detail: "Readings are labelled patient-reported. Threshold breaches route to a human clinician — never an automated decision." },
      { title: "Medication review", owner: "Authorised prescriber", detail: "Only the prescriber changes medication. Nexura never generates a prescription." },
      { title: "Escalation", owner: "Clinician · local care contact", detail: "Urgent issues are directed to local urgent care or emergency services and logged." },
      { title: "Outcome review", owner: "Clinician", detail: "Compare baseline with follow-up using clinician-selected measures and record missing data." },
      { title: "Subscription clarity", owner: "Billing · coordinator", detail: "One published duration, what monitoring and reviews are included, and what happens on pause or cancel." },
    ],
  },
  {
    id: "child",
    name: "Child development & mental health",
    kicker: "Child & family care",
    status: "planned",
    statusLabel: "Planned · starts with one verified multidisciplinary partner",
    summary:
      "A verified multidisciplinary partner, guardian consent plus age-appropriate child assent, and school collaboration only with specific consent. Extra safeguarding and data protection apply from the first contact.",
    onlineFirst:
      "Assessment interviews, parent coaching, therapy sessions where clinically appropriate and progress reviews.",
    inCountry:
      "In-person multidisciplinary assessment or therapy when the clinical team decides remote care is not appropriate.",
    beforeOpening:
      "Open only with a verified multidisciplinary partner, an agreed safeguarding policy, a child-data privacy assessment and a consent/assent audit.",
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

/** Non-negotiables that apply to every pathway, in plain language. */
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
    detail: "Nexura does not diagnose, prescribe or make automated clinical decisions. Any future administrative AI is human-reviewed and separately agreed.",
  },
  {
    title: "Complication cover only through a licensed insurer or TPA",
    detail: "We never describe unauthorised protection as insurance. Eligibility, limits, exclusions and claims steps are published when a licensed product exists.",
  },
  {
    title: "Care delivered by licensed partners",
    detail: "Hospitals and licensed clinicians provide treatment. Nexura coordinates the care file, quote, documents, travel and follow-up — it does not operate clinics or deliver clinical care.",
  },
  {
    title: "One validated thing at a time",
    detail: "Chronic care begins with one validated condition; mental health and child development with one verified multidisciplinary partner so quality can be checked before expanding.",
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

export type ExceptionPath = {
  trigger: string;
  action: string;
  patientSees: string;
};

/** Plain-language explanations of what happens when something does not go to plan. */
export const EXCEPTION_PATHS: ExceptionPath[] = [
  {
    trigger: "Missing or invalid document",
    action: "Your coordinator asks for the specific item; a document reviewer explains what needs fixing.",
    patientSees: "“Document needs attention” with exactly what to fix.",
  },
  {
    trigger: "Clinician disagreement",
    action: "The clinical lead arranges a second opinion; no one is pushed into a decision.",
    patientSees: "“Clinical review requires more time” with a next date.",
  },
  {
    trigger: "Worsening symptoms or red flags",
    action: "Emergency guidance is shown first; a clinician is alerted and the escalation is recorded.",
    patientSees: "“Urgent: contact local emergency care — we are calling you.”",
  },
  {
    trigger: "Complication",
    action: "A licensed clinician manages your care; your insurer or TPA is notified where cover applies and your recovery partner is alerted.",
    patientSees: "“Complication support in progress” with a named contact.",
  },
  {
    trigger: "Refund request",
    action: "Your coordinator records the request against your itemised quote; you receive a decision with the amount, reason and expected date.",
    patientSees: "“Refund decision — [date]” with the amount and reason.",
  },
  {
    trigger: "Safeguarding concern",
    action: "A restricted referral goes to the safeguarding lead; emergency services are contacted if someone is at immediate risk.",
    patientSees: "Minimal necessary wording; decisions are kept under restricted access.",
  },
  {
    trigger: "Consent withdrawal",
    action: "Future processing covered by that consent stops; records the law requires us to keep are preserved.",
    patientSees: "“Withdrawal recorded — effect explained” with what is kept and why.",
  },
];
