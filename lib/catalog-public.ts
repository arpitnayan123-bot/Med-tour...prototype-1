export type TravelTier = "essential" | "comfort";

export type VisaRule = {
  required: boolean;
  type: string;
  validity: string;
  entries: string;
  eligible: string;
  processing: string;
  codes: string;
  note: string;
  documents: string[];
};

export type Corridor = {
  id: string;
  name: string;
  short: string;
  countries: string[];
  cities: { code: string; name: string }[];
  typicalQuoteUsd: number;
  travelBase: Record<TravelTier, number>;
  visaFeeUsd: number;
  fxCapPct: number;
  languages: string[];
  accent: string;
  summary: string;
  dataPoint: string;
  visa: VisaRule;
};

export type Procedure = {
  id: string;
  category: "Cardiac" | "Orthopaedic";
  name: string;
  shortName: string;
  hospitalStay: string;
  recovery: string;
  summary: string;
  icon: string;
};


export const STAGES = [
  { id: "enquiry", label: "Enquiry", patientLabel: "Request received", hint: "We have your request and a coordinator is reviewing it." },
  { id: "quote_shared", label: "Quote shared", patientLabel: "Care plan & quote", hint: "Review your itemised quote and request a verified quote." },
  { id: "docs_review", label: "Documents", patientLabel: "Medical review", hint: "Upload reports so the hospital can confirm the clinical plan." },
  { id: "visa_travel", label: "Visa & travel", patientLabel: "Visa & travel", hint: "Visa filing, flights, stay and airport pickup are coordinated." },
  { id: "admission", label: "Admission", patientLabel: "Admission", hint: "You arrive, meet your care team and are admitted." },
  { id: "discharge", label: "Discharge", patientLabel: "Discharge", hint: "Discharge summary, medicines and fit-to-fly clearance." },
  { id: "follow_up", label: "Follow-up", patientLabel: "Follow-up", hint: "Tele-follow-up and recovery check-ins after you fly home." },
] as const;

export type StageId = (typeof STAGES)[number]["id"];

export const CORRIDORS: Corridor[] = [
  {
    id: "east-africa",
    name: "East Africa",
    short: "Nairobi · Dar es Salaam · Addis",
    countries: ["Kenya", "Tanzania", "Somalia", "Ethiopia"],
    cities: [
      { code: "NBO", name: "Nairobi, Kenya" },
      { code: "DAR", name: "Dar es Salaam, Tanzania" },
      { code: "ADD", name: "Addis Ababa, Ethiopia" },
      { code: "MGQ", name: "Mogadishu, Somalia" },
    ],
    typicalQuoteUsd: 7500,
    travelBase: { essential: 980, comfort: 1680 },
    visaFeeUsd: 120,
    fxCapPct: 1.5,
    languages: ["English", "Swahili"],
    accent: "#b9502b",
    summary: "The first planned corridor, with English and Swahili-speaking coordinators, direct flights and a clear cost advantage against local tertiary care.",
    dataPoint: "English and Swahili-speaking coordinators support your file from first enquiry to follow-up.",
    visa: {
      required: true,
      type: "e-Medical visa",
      validity: "1 year from grant",
      entries: "Multiple entry",
      eligible: "171 countries eligible; India's rationalised visa tree",
      processing: "3–5 working days (indicative)",
      codes: "M-1 to M-4",
      note: "Apply through the Indian e-visa portal. Nexura prepares your document file and checks the rule pack before filing — we do not issue visas or guarantee approval.",
      documents: ["Passport bio page (6+ months validity)", "Hospital appointment / package letter", "Recent medical reports", "Digital photograph"],
    },
  },
  {
    id: "gulf",
    name: "Gulf",
    short: "Dubai · Muscat · Baghdad",
    countries: ["Iraq", "Oman", "UAE expatriates"],
    cities: [
      { code: "DXB", name: "Dubai, UAE" },
      { code: "MCT", name: "Muscat, Oman" },
      { code: "BGW", name: "Baghdad, Iraq" },
    ],
    typicalQuoteUsd: 9000,
    travelBase: { essential: 760, comfort: 1320 },
    visaFeeUsd: 150,
    fxCapPct: 1.5,
    languages: ["English", "Arabic"],
    accent: "#96580f",
    summary: "Arabic and English-speaking coordinators support cardiac and joint replacement enquiries, with direct flights to Bengaluru and Chennai.",
    dataPoint: "Arabic-speaking coordinators support your visa file, hospital stay and follow-up.",
    visa: {
      required: true,
      type: "e-Medical visa",
      validity: "1 year from grant",
      entries: "Multiple entry",
      eligible: "171 countries eligible",
      processing: "3–5 working days (indicative)",
      codes: "M-1 to M-4",
      note: "Arabic-speaking coordinators support the file. Carry your hospital appointment letter and medical reports for immigration.",
      documents: ["Passport bio page (6+ months validity)", "Hospital appointment / package letter", "Recent medical reports", "Digital photograph"],
    },
  },
  {
    id: "cis",
    name: "CIS",
    short: "Tashkent · Almaty · Ashgabat",
    countries: ["Uzbekistan", "Kazakhstan", "Turkmenistan"],
    cities: [
      { code: "TAS", name: "Tashkent, Uzbekistan" },
      { code: "ALA", name: "Almaty, Kazakhstan" },
      { code: "ASB", name: "Ashgabat, Turkmenistan" },
    ],
    typicalQuoteUsd: 6500,
    travelBase: { essential: 880, comfort: 1480 },
    visaFeeUsd: 130,
    fxCapPct: 1.5,
    languages: ["English", "Russian"],
    accent: "#3f7a68",
    summary: "Russian and English-speaking coordinators support cardiac and orthopaedic enquiries, including employer or sponsor payment letters.",
    dataPoint: "Russian-language coordinators translate your clinical summary and stay documents.",
    visa: {
      required: true,
      type: "e-Medical visa",
      validity: "1 year from grant",
      entries: "Multiple entry",
      eligible: "171 countries eligible",
      processing: "3–5 working days (indicative)",
      codes: "M-1 to M-4",
      note: "Russian-language coordinators translate the clinical summary and stay documents for you. Keep sponsor letters ready if an employer or agency is paying.",
      documents: ["Passport bio page (6+ months validity)", "Hospital appointment / package letter", "Recent medical reports", "Digital photograph"],
    },
  },
  {
    id: "south-asia",
    name: "South Asia",
    short: "Dhaka · Kathmandu · Colombo",
    countries: ["Bangladesh", "Nepal", "Sri Lanka"],
    cities: [
      { code: "DAC", name: "Dhaka, Bangladesh" },
      { code: "KTM", name: "Kathmandu, Nepal" },
      { code: "CMB", name: "Colombo, Sri Lanka" },
    ],
    typicalQuoteUsd: 3200,
    travelBase: { essential: 380, comfort: 720 },
    visaFeeUsd: 80,
    fxCapPct: 1.5,
    languages: ["English", "Bengali", "Hindi"],
    accent: "#3b7a66",
    summary: "Frequent short flights to Bengaluru and Chennai, with Bengali, Hindi and English-speaking coordinators.",
    dataPoint: "We verify your hospital package letter before visa filing.",
    visa: {
      required: true,
      type: "e-Medical visa",
      validity: "1 year from grant",
      entries: "Multiple entry",
      eligible: "171 countries eligible",
      processing: "3–5 working days (indicative)",
      codes: "M-1 to M-4",
      note: "Bangladesh has a high-frequency land and air corridor; we verify the hospital package letter before visa filing.",
      documents: ["Passport bio page (6+ months validity)", "Hospital appointment / package letter", "Recent medical reports", "Digital photograph"],
    },
  },
  {
    id: "southeast-asia",
    name: "Southeast Asia",
    short: "Jakarta · Yangon",
    countries: ["Indonesia", "Myanmar"],
    cities: [
      { code: "CGK", name: "Jakarta, Indonesia" },
      { code: "RGN", name: "Yangon, Myanmar" },
    ],
    typicalQuoteUsd: 4800,
    travelBase: { essential: 760, comfort: 1280 },
    visaFeeUsd: 100,
    fxCapPct: 1.5,
    languages: ["English", "Bahasa"],
    accent: "#a97a3a",
    summary: "Direct and connecting flights to Chennai and Bengaluru, with Bahasa and English-speaking coordinators.",
    dataPoint: "Shorter flight times and Bahasa-speaking coordinators support your file.",
    visa: {
      required: true,
      type: "e-Medical visa",
      validity: "1 year from grant",
      entries: "Multiple entry",
      eligible: "171 countries eligible",
      processing: "3–5 working days (indicative)",
      codes: "M-1 to M-4",
      note: "Bahasa-speaking coordinators support the visa file and the discharge summary translation.",
      documents: ["Passport bio page (6+ months validity)", "Hospital appointment / package letter", "Recent medical reports", "Digital photograph"],
    },
  },
  {
    id: "india-domestic",
    name: "India & NRI bridge",
    short: "Delhi · Mumbai · Bengaluru",
    countries: ["India", "NRI / OCI"],
    cities: [
      { code: "DEL", name: "Delhi, India" },
      { code: "BOM", name: "Mumbai, India" },
      { code: "BLR", name: "Bengaluru, India" },
    ],
    typicalQuoteUsd: 1800,
    travelBase: { essential: 210, comfort: 420 },
    visaFeeUsd: 0,
    fxCapPct: 0,
    languages: ["English", "Hindi"],
    accent: "#aa4136",
    summary: "For Indian residents, OCI and NRI patients who want a second opinion or a planned procedure at a transparent package price.",
    dataPoint: "Carry a government photo ID and your hospital appointment letter to admission.",
    visa: {
      required: false,
      type: "No visa required",
      validity: "Government photo ID",
      entries: "Domestic travel",
      eligible: "Indian residents, OCI and NRI patients",
      processing: "Same-day verification",
      codes: "Not applicable",
      note: "Carry a government photo ID and your hospital appointment letter. NRI patients should confirm their insurance network before booking.",
      documents: ["Government photo ID", "Hospital appointment / package letter", "Recent medical reports", "Insurance card (recommended)"],
    },
  },
];

export const PROCEDURES: Procedure[] = [
  {
    id: "cabg",
    category: "Cardiac",
    name: "Coronary artery bypass (CABG)",
    shortName: "CABG",
    hospitalStay: "5–7 days in hospital",
    recovery: "4–6 weeks recovery",
    summary: "Bypass surgery for blocked coronary arteries, with ICU-led recovery and a 30-day tele-follow-up plan.",
    icon: "heart",
  },
  {
    id: "valve",
    category: "Cardiac",
    name: "Heart valve replacement",
    shortName: "Valve surgery",
    hospitalStay: "6–8 days in hospital",
    recovery: "6–8 weeks recovery",
    summary: "Surgical valve repair or replacement with pre-operative echo review and a named cardiac surgeon.",
    icon: "activity",
  },
  {
    id: "knee",
    category: "Orthopaedic",
    name: "Total knee replacement",
    shortName: "Knee replacement",
    hospitalStay: "3–5 days in hospital",
    recovery: "6–8 weeks physiotherapy",
    summary: "Single or bilateral knee replacement with a structured physiotherapy plan and fit-to-fly assessment.",
    icon: "bone",
  },
  {
    id: "hip",
    category: "Orthopaedic",
    name: "Total hip replacement",
    shortName: "Hip replacement",
    hospitalStay: "3–5 days in hospital",
    recovery: "6–10 weeks physiotherapy",
    summary: "Hip replacement for advanced arthritis or avascular necrosis, with implant options itemised in the package.",
    icon: "move",
  },
];

export function getCorridor(id: string) {
  return CORRIDORS.find((c) => c.id === id);
}

export function getProcedure(id: string) {
  return PROCEDURES.find((p) => p.id === id);
}

/**
 * Public booking flow only needs an opaque partner selection per procedure.
 * The server resolves these aliases to the configured hospital records.
 */
export const DEFAULT_HOSPITAL_BY_PROCEDURE: Record<string, string> = {
  cabg: "partner-cardiac",
  valve: "partner-cardiac",
  knee: "partner-ortho",
  hip: "partner-ortho",
};
