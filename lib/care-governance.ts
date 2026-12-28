/**
 * Internal care rollout governance. Kept out of public /care pages and
 * client bundles; the patient-facing pathway content lives in
 * lib/care-pathways.ts.
 */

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
