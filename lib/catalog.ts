import type { TravelTier } from "./catalog-public";

export * from "./catalog-public";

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
  languages: string[];
  offerings: Offering[];
};

/** Internal hospital identifiers and quote inputs. Never render these as a live provider directory. */
export const HOSPITALS: Hospital[] = [
  {
    id: "vaidya-cardiac",
    name: "Cardiac partner hospital · Bengaluru",
    shortName: "Cardiac partner",
    city: "Bengaluru",
    languages: ["English", "Swahili", "Hindi"],
    offerings: [
      { id: "vaidya-cabg", procedureId: "cabg", priceUsd: 5400, surgeon: "Treating surgeon (confirmed after review)", includes: ["Surgeon & anaesthesia", "ICU and ward stay", "Standard consumables", "Discharge summary"] },
      { id: "vaidya-valve", procedureId: "valve", priceUsd: 6800, surgeon: "Treating surgeon (confirmed after review)", includes: ["Surgeon & anaesthesia", "ICU and ward stay", "Mechanical valve (standard)", "Discharge summary"] },
    ],
  },
  {
    id: "kaveri-ortho",
    name: "Orthopaedic partner hospital · Chennai",
    shortName: "Orthopaedic partner",
    city: "Chennai",
    languages: ["English", "Swahili", "Tamil"],
    offerings: [
      { id: "kaveri-knee", procedureId: "knee", priceUsd: 4200, surgeon: "Treating surgeon (confirmed after review)", includes: ["Surgeon & anaesthesia", "Ward stay", "Standard implant", "Physiotherapy starter pack"] },
      { id: "kaveri-hip", procedureId: "hip", priceUsd: 4800, surgeon: "Treating surgeon (confirmed after review)", includes: ["Surgeon & anaesthesia", "Ward stay", "Standard implant", "Physiotherapy starter pack"] },
    ],
  },
  {
    id: "sanjeevani-multi",
    name: "Multispeciality partner hospital · Bengaluru",
    shortName: "Multispeciality partner",
    city: "Bengaluru",
    languages: ["English", "Arabic", "Hindi"],
    offerings: [
      { id: "sanjeevani-cabg", procedureId: "cabg", priceUsd: 5700, surgeon: "Treating surgeon (confirmed after review)", includes: ["Surgeon & anaesthesia", "ICU and ward stay", "Standard consumables", "Discharge summary"] },
      { id: "sanjeevani-valve", procedureId: "valve", priceUsd: 7100, surgeon: "Treating surgeon (confirmed after review)", includes: ["Surgeon & anaesthesia", "ICU and ward stay", "Mechanical valve (standard)", "Discharge summary"] },
      { id: "sanjeevani-knee", procedureId: "knee", priceUsd: 4400, surgeon: "Treating surgeon (confirmed after review)", includes: ["Surgeon & anaesthesia", "Ward stay", "Standard implant", "Physiotherapy starter pack"] },
      { id: "sanjeevani-hip", procedureId: "hip", priceUsd: 5000, surgeon: "Treating surgeon (confirmed after review)", includes: ["Surgeon & anaesthesia", "Ward stay", "Standard implant", "Physiotherapy starter pack"] },
    ],
  },
  {
    id: "chennai-heart",
    name: "Cardiac partner hospital · Chennai",
    shortName: "Cardiac partner",
    city: "Chennai",
    languages: ["English", "Russian", "Tamil"],
    offerings: [
      { id: "chennai-cabg", procedureId: "cabg", priceUsd: 5900, surgeon: "Treating surgeon (confirmed after review)", includes: ["Surgeon & anaesthesia", "ICU and ward stay", "Standard consumables", "Discharge summary"] },
      { id: "chennai-valve", procedureId: "valve", priceUsd: 7300, surgeon: "Treating surgeon (confirmed after review)", includes: ["Surgeon & anaesthesia", "Ward stay", "Mechanical valve (standard)", "Discharge summary"] },
    ],
  },
];

const HOSPITAL_ALIASES: Record<string, string> = {
  "partner-cardiac": "vaidya-cardiac",
  "partner-ortho": "kaveri-ortho",
};

export function resolveHospitalId(id: string) {
  return HOSPITAL_ALIASES[id] ?? id;
}

export function getHospital(id: string) {
  const canonical = resolveHospitalId(id);
  return HOSPITALS.find((h) => h.id === canonical);
}

export function getOffering(hospitalId: string, procedureId: string) {
  const h = getHospital(hospitalId);
  return h?.offerings.find((o) => o.procedureId === procedureId);
}

export function hospitalsForProcedure(procedureId: string) {
  return HOSPITALS.filter((h) => h.offerings.some((o) => o.procedureId === procedureId));
}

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
