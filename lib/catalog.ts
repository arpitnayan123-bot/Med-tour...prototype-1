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

export type Offering = {
  id: string;
  procedureId: string;
  priceUsd: number;
  surgeon: string;
  includes: string[];
};

export type Hospital = {
  id: string;
  name: string;
  shortName: string;
  city: string;
  established: number;
  beds: number;
  accreditation: string;
  languages: string[];
  rating: number;
  highlight: string;
  offerings: Offering[];
};

export const STAGES = [
  { id: "enquiry", label: "Enquiry", patientLabel: "Request received", hint: "We have your request and a coordinator is reviewing it." },
  { id: "quote_shared", label: "Quote shared", patientLabel: "Care plan & quote", hint: "Your itemised quote is ready to review and reserve." },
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
    summary: "The pilot corridor. English clinical pathway, fast-growing demand and a clear cost advantage against local tertiary care.",
    dataPoint: "Somalia alone sent 11,506 medical travellers to India in 2025; Africa held 20.51% regional share in 2026.",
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
    accent: "#a0661a",
    summary: "High-acuity, family-funded demand with a strong preference for cardiac and joint replacement packages.",
    dataPoint: "Iraq is the largest non-Bangladesh source: 30,989 arrivals in 2025. Regional demand softened 25–30% in early 2026.",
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
    accent: "#7c7a4a",
    summary: "Sponsor- and agency-funded cardiac and orthopaedic demand, with strong value sensitivity and Russian-language support needs.",
    dataPoint: "Uzbekistan sent 13,699 and Turkmenistan 10,231 medical travellers to India in 2025.",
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
    accent: "#5f7a4a",
    summary: "Large, price-sensitive volume corridor. Best used as a cash-flow bridge and a proof of operational throughput, not the whole thesis.",
    dataPoint: "Bangladesh fell 32.6% in 2025 to 325,127 arrivals but remains India's largest single source market.",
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
    summary: "Price-sensitive corridor with established regional private hospitals; best for selected high-value cardiac and ortho packages.",
    dataPoint: "Asia-Pacific holds 10.81% regional medical share; Indonesia and Myanmar combine volume with shorter flight times to Chennai.",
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
    summary: "Domestic and NRI patients who want a second opinion or a planned procedure at a transparent package price.",
    dataPoint: "Cash-flow bridge: lower quote value, but it proves the rails before international volume arrives.",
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

export const HOSPITALS: Hospital[] = [
  {
    id: "vaidya-cardiac",
    name: "Vaidya Institute of Cardiac Sciences",
    shortName: "Vaidya Cardiac",
    city: "Bengaluru",
    established: 2004,
    beds: 180,
    accreditation: "NABH accredited (demo profile)",
    languages: ["English", "Swahili", "Hindi"],
    rating: 4.9,
    highlight: "Dedicated 24-bed cardiac ICU; 48-hour second-opinion turnaround; international patient desk with Swahili support.",
    offerings: [
      { id: "vaidya-cabg", procedureId: "cabg", priceUsd: 5400, surgeon: "Dr. A. Kulkarni, MCh (CVTS)", includes: ["Surgeon & anaesthesia", "ICU and ward stay", "Standard consumables", "Discharge summary"] },
      { id: "vaidya-valve", procedureId: "valve", priceUsd: 6800, surgeon: "Dr. M. Nair, MCh (CVTS)", includes: ["Surgeon & anaesthesia", "ICU and ward stay", "Mechanical valve (standard)", "Discharge summary"] },
    ],
  },
  {
    id: "kaveri-ortho",
    name: "Kaveri Orthopaedic Centre",
    shortName: "Kaveri Ortho",
    city: "Chennai",
    established: 2009,
    beds: 120,
    accreditation: "NABH accredited (demo profile)",
    languages: ["English", "Swahili", "Tamil"],
    rating: 4.8,
    highlight: "Joint replacement only; twice-daily physiotherapy; group rates with two hotels within 500 m of the hospital.",
    offerings: [
      { id: "kaveri-knee", procedureId: "knee", priceUsd: 4200, surgeon: "Dr. S. Iyer, MS (Ortho)", includes: ["Surgeon & anaesthesia", "Ward stay", "Standard implant", "Physiotherapy starter pack"] },
      { id: "kaveri-hip", procedureId: "hip", priceUsd: 4800, surgeon: "Dr. R. Menon, MS (Ortho)", includes: ["Surgeon & anaesthesia", "Ward stay", "Standard implant", "Physiotherapy starter pack"] },
    ],
  },
  {
    id: "sanjeevani-multi",
    name: "Sanjeevani Multispeciality",
    shortName: "Sanjeevani",
    city: "Bengaluru",
    established: 2012,
    beds: 240,
    accreditation: "NABH accredited (demo profile)",
    languages: ["English", "Arabic", "Hindi"],
    rating: 4.7,
    highlight: "Combined cardiac and orthopaedic campus; one family suite per international patient; Arabic-speaking patient desk.",
    offerings: [
      { id: "sanjeevani-cabg", procedureId: "cabg", priceUsd: 5700, surgeon: "Dr. P. Desai, MCh (CVTS)", includes: ["Surgeon & anaesthesia", "ICU and ward stay", "Standard consumables", "Discharge summary"] },
      { id: "sanjeevani-valve", procedureId: "valve", priceUsd: 7100, surgeon: "Dr. P. Desai, MCh (CVTS)", includes: ["Surgeon & anaesthesia", "ICU and ward stay", "Mechanical valve (standard)", "Discharge summary"] },
      { id: "sanjeevani-knee", procedureId: "knee", priceUsd: 4400, surgeon: "Dr. N. Rao, MS (Ortho)", includes: ["Surgeon & anaesthesia", "Ward stay", "Standard implant", "Physiotherapy starter pack"] },
      { id: "sanjeevani-hip", procedureId: "hip", priceUsd: 5000, surgeon: "Dr. N. Rao, MS (Ortho)", includes: ["Surgeon & anaesthesia", "Ward stay", "Standard implant", "Physiotherapy starter pack"] },
    ],
  },
  {
    id: "chennai-heart",
    name: "Chennai Heart & Lung Institute",
    shortName: "Chennai Heart",
    city: "Chennai",
    established: 1998,
    beds: 210,
    accreditation: "NABH accredited (demo profile)",
    languages: ["English", "Russian", "Tamil"],
    rating: 4.9,
    highlight: "High-volume cardiac surgery programme; Russian-speaking coordinators; dedicated step-down unit for international families.",
    offerings: [
      { id: "chennai-cabg", procedureId: "cabg", priceUsd: 5900, surgeon: "Dr. V. Raghavan, MCh (CVTS)", includes: ["Surgeon & anaesthesia", "ICU and ward stay", "Standard consumables", "Discharge summary"] },
      { id: "chennai-valve", procedureId: "valve", priceUsd: 7300, surgeon: "Dr. V. Raghavan, MCh (CVTS)", includes: ["Surgeon & anaesthesia", "ICU and ward stay", "Mechanical valve (standard)", "Discharge summary"] },
    ],
  },
];

export const TRAVEL_TIERS: Record<TravelTier, { name: string; blurb: string }> = {
  essential: {
    name: "Essential",
    blurb: "Return economy flights, airport transfers, 7 nights near the hospital, and a local SIM + coordinator line.",
  },
  comfort: {
    name: "Comfort",
    blurb: "Flexible return flights, private airport transfers, 10 nights in a partner hotel, a family suite upgrade and a companion visa file.",
  },
};

export const DEFAULT_DOCUMENTS = [
  { name: "Passport bio page", category: "Identity", required: true },
  { name: "Recent medical reports & imaging", category: "Clinical", required: true },
  { name: "Hospital package letter", category: "Clinical", required: true },
  { name: "Visa application & photograph", category: "Travel", required: true },
  { name: "Travel & stay confirmation", category: "Travel", required: true },
  { name: "Signed consent & privacy notice", category: "Consent", required: true },
  { name: "Travel insurance", category: "Protection", required: false },
];

export function getCorridor(id: string) {
  return CORRIDORS.find((c) => c.id === id);
}

export function getProcedure(id: string) {
  return PROCEDURES.find((p) => p.id === id);
}

export function getHospital(id: string) {
  return HOSPITALS.find((h) => h.id === id);
}

export function getOffering(hospitalId: string, procedureId: string) {
  const h = getHospital(hospitalId);
  return h?.offerings.find((o) => o.procedureId === procedureId);
}

export function hospitalsForProcedure(procedureId: string) {
  return HOSPITALS.filter((h) => h.offerings.some((o) => o.procedureId === procedureId));
}
