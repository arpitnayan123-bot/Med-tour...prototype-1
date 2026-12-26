/**
 * Public disease / procedure price-comparison catalogue (brief section N).
 *
 * Governance rule: a published price is a *verified* number with a source, date,
 * scope and approval. Until a verifier captures one, every cell is an explicit
 * "Request a verified quote" state — never zero, never an estimate, never a
 * competitor's advertised "from" figure republished as a Nexura price.
 *
 * When real prices are added, the cell shape already carries what the approval
 * workflow needs: amount, currency, price type, date, source, verification,
 * comparability and inclusions/exclusions. `tests/price-comparison.test.ts`
 * guards the invariants.
 */

export const PRICE_DISCLAIMER = "Indicative prices — final quote after clinical review.";
export const REQUEST_QUOTE_LABEL = "Request a verified quote";
export const PRICE_DATA_REVIEWED = "26 December 2026";

export type PriceCountryCode = "UK" | "TR" | "IN";

export type PriceCountry = {
  code: PriceCountryCode;
  name: string;
  shortName: string;
  currency: string;
  currencySymbol: string;
  role: string;
  verificationStatus: "pending";
};

export const PRICE_COUNTRIES: PriceCountry[] = [
  {
    code: "UK",
    name: "United Kingdom",
    shortName: "UK",
    currency: "GBP",
    currencySymbol: "£",
    role: "Reference market — private treatment tariffs",
    verificationStatus: "pending",
  },
  {
    code: "TR",
    name: "Turkey",
    shortName: "Turkey",
    currency: "TRY",
    currencySymbol: "₺",
    role: "Reference market — international patient packages",
    verificationStatus: "pending",
  },
  {
    code: "IN",
    name: "India",
    shortName: "India",
    currency: "INR",
    currencySymbol: "₹",
    role: "Destination market — pilot corridor in Bengaluru & Chennai",
    verificationStatus: "pending",
  },
];

export const PRICE_COUNTRY_CODES: PriceCountryCode[] = ["UK", "TR", "IN"];

export type PriceType = "starting_from" | "indicative" | "package" | "final_quote";

/** Words patients see on every price so a "from" figure is never read as a total. */
export const PRICE_TYPE_LABEL: Record<PriceType, string> = {
  starting_from: "Starting from — not a total",
  indicative: "Indicative estimate",
  package: "Package price — scope as listed",
  final_quote: "Final quote after clinical review",
};

export type PriceCell = {
  country: PriceCountryCode;
  /** null until a verified, sourced, approved amount exists. Never store 0 as a placeholder. */
  amount: number | null;
  priceType: PriceType;
  verification: "verified" | "unverified";
  likeForLike: "yes" | "no" | "unverified";
  sourceId: string | null;
  priceDate: string | null;
  note: string;
};

export function parseAmountInput(input: string): number | null {
  // Accept only a plain positive amount with optional currency symbol, commas or spaces.
  // Reject negative signs, letters, multiple decimal points and zero/empty input.
  const clean = input.trim().replace(/[£$₹₺,\s]/g, "");
  if (!/^\d+(\.\d+)?$/.test(clean)) return null;
  const n = Number(clean);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

/**
 * The only way an amount becomes a public string. Zero, negative, NaN and
 * missing values all collapse to the request state instead of printing a
 * misleading price.
 */
export function formatVerifiedAmount(
  amount: number | null | undefined,
  currency: string,
): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount) || amount <= 0) {
    return REQUEST_QUOTE_LABEL;
  }
  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return REQUEST_QUOTE_LABEL;
  }
}

export function isVerifiedPrice(cell: PriceCell): boolean {
  return cell.verification === "verified" && cell.amount !== null && cell.amount > 0;
}

export type ConditionStatus = "pilot" | "next" | "later" | "future";

export const CONDITION_STATUS_LABEL: Record<ConditionStatus, string> = {
  pilot: "Pilot candidate",
  next: "Next after gate",
  later: "Later phase",
  future: "Future module",
};

export const CONDITION_STATUS_NOTE: Record<ConditionStatus, string> = {
  pilot: "Partner, clinician and protocol verification in progress. Online booking opens only after sign-off.",
  next: "Enters build only after the knee pathway passes its demand, recovery and unit-economics gates.",
  later: "Planned for a later phase; scope and partner verification have not started.",
  future: "Gated module — opens only through a verified partner, approved scope and evidence.",
};

export type PriceCondition = {
  id: string;
  name: string;
  shortName: string;
  specialty: string;
  status: ConditionStatus;
  summary: string;
  /** What two prices must share before they may be shown as comparable. */
  scopeRequirements: string[];
  candidateIncludes: string[];
  candidateExcludes: string[];
  scopeNote?: string;
  cells: Record<PriceCountryCode, PriceCell>;
};

const UNVERIFIED_NOTE = "No verified public price yet. Request a quote and we will confirm scope, source and date.";

function requestCells(): Record<PriceCountryCode, PriceCell> {
  const cell = (country: PriceCountryCode): PriceCell => ({
    country,
    amount: null,
    priceType: "final_quote",
    verification: "unverified",
    likeForLike: "unverified",
    sourceId: null,
    priceDate: null,
    note: UNVERIFIED_NOTE,
  });
  return { UK: cell("UK"), TR: cell("TR"), IN: cell("IN") };
}

type ConditionSeed = Omit<PriceCondition, "cells">;

const CONDITION_SEEDS: ConditionSeed[] = [
  {
    id: "knee-replacement",
    name: "Primary total knee replacement (one knee)",
    shortName: "Knee replacement",
    specialty: "Orthopaedics",
    status: "pilot",
    summary:
      "One knee, primary replacement. The candidate pilot pathway for the East Africa → Bengaluru / Chennai corridor.",
    scopeRequirements: [
      "Same laterality (one knee) and primary vs revision surgery",
      "Implant class and bearing surface",
      "Hospital stay, ICU use and number of physiotherapy sessions",
      "Tax basis and what follow-up is included",
    ],
    candidateIncludes: [
      "Surgeon and anaesthesia fees",
      "Inpatient stay and standard implant",
      "Listed diagnostics and discharge summary",
      "Physiotherapy starter sessions",
    ],
    candidateExcludes: [
      "Flights, visa and accommodation (quoted separately in a full plan)",
      "Treatment of unrelated conditions",
      "Extended stay or implant upgrade outside the confirmed plan",
    ],
    scopeNote: "Pilot pathway subject to hospital, surgeon and clinical protocol verification.",
  },
  {
    id: "hip-replacement",
    name: "Primary total hip replacement (one hip)",
    shortName: "Hip replacement",
    specialty: "Orthopaedics",
    status: "next",
    summary: "One hip, primary replacement. Opens after the knee pathway passes its gates.",
    scopeRequirements: [
      "Same laterality (one hip) and primary vs revision surgery",
      "Implant class, bearing surface and fixation method",
      "Hospital stay and physiotherapy sessions",
      "Tax basis and what follow-up is included",
    ],
    candidateIncludes: [
      "Surgeon and anaesthesia fees",
      "Inpatient stay and standard implant",
      "Listed diagnostics and discharge summary",
      "Physiotherapy starter sessions",
    ],
    candidateExcludes: [
      "Flights, visa and accommodation",
      "Treatment of unrelated conditions",
      "Extended stay or implant upgrade outside the confirmed plan",
    ],
  },
  {
    id: "cabg",
    name: "CABG / heart bypass surgery",
    shortName: "CABG",
    specialty: "Cardiac surgery",
    status: "later",
    summary: "Coronary artery bypass grafting. Acuity and recovery needs are higher than the orthopaedic pilot.",
    scopeRequirements: [
      "Number of grafts and technique (on-pump vs off-pump)",
      "ICU and ward stay",
      "Consumables and post-operative follow-up",
      "Tax basis and exclusions",
    ],
    candidateIncludes: [
      "Surgeon and anaesthesia fees",
      "ICU and ward stay",
      "Standard consumables and discharge summary",
      "Planned post-discharge review",
    ],
    candidateExcludes: [
      "Flights, visa and accommodation",
      "Treatment of unrelated conditions",
      "Complications or extended ICU stay outside the confirmed scope",
    ],
  },
  {
    id: "angioplasty",
    name: "Coronary angioplasty / PCI",
    shortName: "Angioplasty",
    specialty: "Cardiology",
    status: "later",
    summary: "Percutaneous coronary intervention. Stent type and count change the scope materially.",
    scopeRequirements: [
      "Number and type of stents",
      "Hospital stay and monitoring",
      "Medication and follow-up included",
      "Tax basis and exclusions",
    ],
    candidateIncludes: [
      "Interventional cardiologist and catheter lab fees",
      "Standard stent(s) as listed",
      "Ward stay and discharge summary",
      "One planned follow-up review",
    ],
    candidateExcludes: [
      "Flights, visa and accommodation",
      "Additional stents or procedures outside the confirmed plan",
      "Treatment of unrelated conditions",
    ],
  },
  {
    id: "breast-cancer-surgery",
    name: "Breast cancer surgery",
    shortName: "Breast cancer surgery",
    specialty: "Oncology",
    status: "future",
    summary: "Surgical treatment scope varies by cancer stage and reconstructive plan.",
    scopeRequirements: [
      "Procedure type (breast-conserving vs mastectomy)",
      "Reconstruction and lymph-node procedure",
      "Diagnostics, hospital stay and follow-up",
      "Tax basis and exclusions",
    ],
    candidateIncludes: [
      "Surgeon and anaesthesia fees",
      "Inpatient stay and listed diagnostics",
      "Discharge summary and planned surgical review",
    ],
    candidateExcludes: [
      "Oncology consultations, chemotherapy or radiotherapy unless scoped",
      "Reconstruction unless separately scoped",
      "Flights, visa and accommodation",
    ],
    scopeNote: "A price never indicates cancer stage, eligibility or expected outcome.",
  },
  {
    id: "kidney-transplant",
    name: "Kidney transplant",
    shortName: "Kidney transplant",
    specialty: "Transplant",
    status: "future",
    summary: "Complex, legally regulated care. Price never implies eligibility or a matched donor.",
    scopeRequirements: [
      "Donor workup and legal documentation",
      "Hospital stay including ICU where needed",
      "Immunosuppression and follow-up period",
      "Tax basis and exclusions",
    ],
    candidateIncludes: [
      "Recipient surgery and anaesthesia",
      "Inpatient stay and listed diagnostics",
      "Initial immunosuppression as listed",
      "Planned post-transplant reviews",
    ],
    candidateExcludes: [
      "Donor workup and donor costs unless separately scoped",
      "Complications or readmission outside the confirmed scope",
      "Flights, visa and accommodation",
    ],
    scopeNote: "Eligibility, donor matching and legal requirements are decided by the treating team and regulators — not by price.",
  },
  {
    id: "ivf",
    name: "IVF / fertility care",
    shortName: "IVF",
    specialty: "Fertility",
    status: "future",
    summary: "Fertility packages vary by number of cycles, medication protocol and legal eligibility.",
    scopeRequirements: [
      "Number of cycles and whether frozen embryo transfer is included",
      "Medication protocol and monitoring",
      "Retrieval, laboratory and transfer fees",
      "Tax basis and exclusions",
    ],
    candidateIncludes: [
      "One treatment cycle as scoped",
      "Monitoring and listed medication",
      "Retrieval, laboratory and transfer",
    ],
    candidateExcludes: [
      "Additional cycles or medication beyond the protocol",
      "Genetic testing unless scoped",
      "Flights, visa and accommodation",
    ],
    scopeNote: "Legal eligibility and clinical suitability are assessed individually; price is not a promise of success.",
  },
  {
    id: "dental-implants",
    name: "Dental implants",
    shortName: "Dental implants",
    specialty: "Dental",
    status: "future",
    summary: "Scope must state the number of implants, crowns/abutments, material and imaging.",
    scopeRequirements: [
      "Number of implants and crowns / abutments",
      "Implant material and brand",
      "Imaging and number of visits",
      "Tax basis and exclusions",
    ],
    candidateIncludes: [
      "Implants, abutments and crowns as scoped",
      "Pre-treatment imaging and listed planning",
      "Planned review visits",
    ],
    candidateExcludes: [
      "Bone grafting or sinus lift unless scoped",
      "Additional implants or crowns",
      "Flights, visa and accommodation",
    ],
  },
  {
    id: "dental-veneers",
    name: "Dental veneers",
    shortName: "Dental veneers",
    specialty: "Dental",
    status: "future",
    summary: "Scope must state the number of veneers and material.",
    scopeRequirements: [
      "Number of veneers",
      "Material (porcelain vs composite)",
      "Imaging and number of visits",
      "Tax basis and exclusions",
    ],
    candidateIncludes: [
      "Veneers as scoped and listed imaging",
      "Planned review visit",
    ],
    candidateExcludes: [
      "Additional veneers or material upgrade",
      "Gum treatment or unrelated dental work",
      "Flights, visa and accommodation",
    ],
  },
  {
    id: "rhinoplasty",
    name: "Rhinoplasty",
    shortName: "Rhinoplasty",
    specialty: "Plastic surgery",
    status: "future",
    summary: "Scope varies by technique, functional breathing correction and hospital stay.",
    scopeRequirements: [
      "Technique and whether functional breathing correction is included",
      "Anaesthesia, hospital stay and follow-up",
      "Imaging and consumables",
      "Tax basis and exclusions",
    ],
    candidateIncludes: [
      "Surgeon and anaesthesia fees",
      "Hospital stay as listed",
      "Planned surgical review",
    ],
    candidateExcludes: [
      "Revision surgery",
      "Treatment of unrelated conditions",
      "Flights, visa and accommodation",
    ],
  },
  {
    id: "autism-support",
    name: "Autism assessment & support",
    shortName: "Autism assessment/support",
    specialty: "Child development & mental health",
    status: "future",
    summary: "Assessment, individual sessions and a full programme are separate products with separate scopes.",
    scopeRequirements: [
      "Assessment: who assesses, how many hours and what report is delivered",
      "Sessions: discipline, number of sessions and who delivers them",
      "Programme: duration, parent coaching and review points",
      "Tax basis and exclusions",
    ],
    candidateIncludes: [
      "Multidisciplinary assessment (scoped separately)",
      "Individual sessions (scoped per session)",
      "Parent coaching and progress review (programme)",
    ],
    candidateExcludes: [
      "School collaboration or written reports unless specifically scoped",
      "Crisis or urgent care outside planned sessions",
      "Flights, visa and accommodation",
    ],
    scopeNote: "Delivered only through a verified multidisciplinary partner, with guardian consent and age-appropriate child assent.",
  },
  {
    id: "adhd-support",
    name: "ADHD assessment & support",
    shortName: "ADHD assessment/support",
    specialty: "Child development & mental health",
    status: "future",
    summary: "Assessment, sessions and a full programme are priced separately.",
    scopeRequirements: [
      "Assessment: assessor discipline, duration and report",
      "Sessions: frequency, discipline and delivery mode",
      "Programme: duration, parent coaching and review points",
      "Tax basis and exclusions",
    ],
    candidateIncludes: [
      "Multidisciplinary assessment (scoped separately)",
      "Individual sessions (scoped per session)",
      "Parent coaching and progress review (programme)",
    ],
    candidateExcludes: [
      "School collaboration or written reports unless specifically scoped",
      "Medication costs unless scoped",
      "Crisis or urgent care outside planned sessions",
    ],
    scopeNote: "Delivered only through a verified multidisciplinary partner, with guardian consent and age-appropriate child assent.",
  },
  {
    id: "learning-disability",
    name: "Learning-disability assessment & support",
    shortName: "Learning-disability assessment",
    specialty: "Child development & mental health",
    status: "future",
    summary: "Assessment, sessions and a full programme are priced separately.",
    scopeRequirements: [
      "Assessment: assessor disciplines, duration and report",
      "Sessions: frequency, discipline and delivery mode",
      "Programme: duration, parent coaching and school liaison if consented",
      "Tax basis and exclusions",
    ],
    candidateIncludes: [
      "Multidisciplinary assessment (scoped separately)",
      "Individual sessions (scoped per session)",
      "Parent coaching and progress review (programme)",
    ],
    candidateExcludes: [
      "School collaboration or written reports unless specifically scoped",
      "Crisis or urgent care outside planned sessions",
      "Flights, visa and accommodation",
    ],
    scopeNote: "Delivered only through a verified multidisciplinary partner, with guardian consent and age-appropriate child assent.",
  },
];

export const PRICE_CONDITIONS: PriceCondition[] = CONDITION_SEEDS.map((seed) => ({
  ...seed,
  cells: requestCells(),
}));

export const PRICE_SPECIALTIES: string[] = Array.from(
  new Set(PRICE_CONDITIONS.map((c) => c.specialty)),
);

export function getPriceCondition(id: string): PriceCondition | undefined {
  return PRICE_CONDITIONS.find((c) => c.id === id);
}

export type PricePublicationStats = {
  totalCells: number;
  publishedCells: number;
  pendingCells: number;
  procedures: number;
};

/** Live, computed count of cells with a verified amount vs cells awaiting one. */
export function pricePublicationStats(): PricePublicationStats {
  const cells = PRICE_CONDITIONS.flatMap((c) =>
    PRICE_COUNTRY_CODES.map((code) => c.cells[code]),
  );
  const publishedCells = cells.filter(isVerifiedPrice).length;
  return {
    totalCells: cells.length,
    publishedCells,
    pendingCells: cells.length - publishedCells,
    procedures: PRICE_CONDITIONS.length,
  };
}

/** Public-facing verification register: what is still missing, by market. */
export type VerificationSource = {
  id: string;
  source: string;
  scope: string;
  country: "UK" | "TR" | "IN" | "ALL";
  kind: string;
  status: "pending" | "verified" | "expired";
  accessed: string | null;
  nextStep: string;
};

export const VERIFICATION_REGISTER: VerificationSource[] = [
  {
    id: "REG-IN-01",
    source: "India partner tariff sheets — Bengaluru / Chennai",
    scope: "Pilot hospitals · knee replacement first",
    country: "IN",
    kind: "Provider tariff",
    status: "pending",
    accessed: null,
    nextStep: "Collect signed tariff, inclusion/exclusion scope and tax basis",
  },
  {
    id: "REG-UK-01",
    source: "UK private treatment tariffs",
    scope: "Reference market · same procedure and scope template",
    country: "UK",
    kind: "Published tariff",
    status: "pending",
    accessed: null,
    nextStep: "Capture source URL, date, currency and scope",
  },
  {
    id: "REG-TR-01",
    source: "Turkey international patient packages",
    scope: "Reference market · same procedure and scope template",
    country: "TR",
    kind: "Provider package",
    status: "pending",
    accessed: null,
    nextStep: "Capture source URL, date, currency and scope",
  },
  {
    id: "REG-MH-01",
    source: "Child development & mental-health partner programmes",
    scope: "Assessment, sessions and full programme split",
    country: "ALL",
    kind: "Partner programme",
    status: "pending",
    accessed: null,
    nextStep: "Verify multidisciplinary partner, credentials and scope",
  },
];

/** Register columns the internal module stores; shown publicly as the audit standard. */
export const SOURCE_REGISTER_FIELDS = [
  "source_id",
  "owner",
  "source_type",
  "url_or_document",
  "publisher",
  "date_published",
  "date_accessed",
  "currency",
  "geography",
  "scope",
  "verification_status",
  "verified_by",
  "next_review_date",
  "notes",
];

export const PRICE_RULES: { title: string; detail: string }[] = [
  {
    title: "Same procedure, same scope",
    detail:
      "Only compare prices for the same procedure, side, units, hospital stay, inclusion bundle and date window. A hospital tariff alone is never presented as the all-in journey.",
  },
  {
    title: "Never mix product types",
    detail:
      "A consultation is not a programme, a single session is not a full course, and implant or stent classes must match. If they do not, the cell reads “Not comparable”.",
  },
  {
    title: "Show currency and date",
    detail:
      "The original currency is always visible. A converted amount only appears with its conversion rate, rate date and rate source.",
  },
  {
    title: "Label the price type",
    detail:
      "Every amount is labelled: starting from, indicative, package, or final quote after clinical review. “From” prices never read as totals.",
  },
  {
    title: "Inclusions beside the price",
    detail:
      "What is included and excluded is shown next to every price — not hidden in a tooltip or a PDF.",
  },
  {
    title: "Missing means request, not zero",
    detail:
      "An unverified, expired or missing price displays “Request a verified quote”. It is never shown as zero, a dash or an estimate.",
  },
  {
    title: "Savings need verified comparability",
    detail:
      "No percentage difference or savings figure is calculated unless the cells share a verified like-for-like scope. Otherwise the row reads “Not comparable”.",
  },
  {
    title: "Total journey cost where possible",
    detail:
      "A full quote covers hospital, Nexura coordination fee, travel, stay, visa, recovery and follow-up. The Nexura fee and any hospital commission are shown separately.",
  },
  {
    title: "Never rank by price alone",
    detail:
      "Clinical suitability, scope, quality evidence and recovery support sit beside price. Price is not a proxy for outcome.",
  },
  {
    title: "Special modules keep their split",
    detail:
      "Mental health and child development split assessment, individual sessions and full programme. Chronic care shows subscription duration and what monitoring is included.",
  },
  {
    title: "Complex care never implies eligibility",
    detail:
      "For IVF, transplant and complex surgery, a price does not imply eligibility, donor availability or expected outcome.",
  },
  {
    title: "Indicative until confirmed",
    detail:
      "Every public amount stays indicative until the treating clinician and provider confirm it from the patient’s records.",
  },
  {
    title: "Calm presentation",
    detail:
      "No animated count-up savings and no urgency countdowns. Charts appear only when amounts are genuinely comparable; the table is the default.",
  },
  {
    title: "Owned, dated and reviewable",
    detail:
      "Every published price has an owner, source, date, verification status and review date. An expired source withdraws the row immediately.",
  },
  {
    title: "Public verification notice",
    detail:
      "“Indicative prices — final quote after clinical review.” appears wherever public prices are shown.",
  },
];

export const PRICE_APPROVAL_STEPS: { step: string; title: string; owner: string; detail: string }[] = [
  {
    step: "01",
    title: "Draft",
    owner: "Pricing owner",
    detail: "Procedure, scope template and candidate inclusion/exclusion lists are drafted.",
  },
  {
    step: "02",
    title: "Source captured",
    owner: "Pricing owner",
    detail: "URL or document, publisher, date, currency and geography are recorded in the source register.",
  },
  {
    step: "03",
    title: "Clinical scope review",
    owner: "Treating clinician",
    detail: "Procedure, laterality/units, inclusions, exclusions and comparability key are confirmed.",
  },
  {
    step: "04",
    title: "Finance validation",
    owner: "Finance",
    detail: "Currency, FX rate/date/source, taxes, Nexura fee, hospital commission and refund rules are checked.",
  },
  {
    step: "05",
    title: "Legal & privacy check",
    owner: "Legal / Privacy",
    detail: "Claims, disclaimers and third-party data use are reviewed before anything is published.",
  },
  {
    step: "06",
    title: "Time-boxed publication",
    owner: "Named approver",
    detail: "Price goes live with source, date and review date. Approval cannot be self-issued.",
  },
  {
    step: "07",
    title: "Scheduled re-review",
    owner: "Pricing owner",
    detail: "Target review within 90 days, and immediately whenever a provider changes its tariff.",
  },
  {
    step: "08",
    title: "Expiry → request state",
    owner: "System",
    detail: "An expired, withdrawn or challenged price disappears from publication and reads “Request a verified quote”.",
  },
];
