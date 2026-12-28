/**
 * Internal pricing governance data. This module is staff-only: public pages
 * must not import it, and the source register / approval workflow stays out
 * of patient-facing bundles and responses.
 */

/** Internal verification register: what is still missing, by market. */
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

/** Register columns the internal module stores. */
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
