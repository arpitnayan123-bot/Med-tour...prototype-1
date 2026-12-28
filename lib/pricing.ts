import { getCorridor, getHospital, getProcedure, getOffering, type TravelTier, type VisaRule } from "./catalog";

export type QuoteInput = {
  corridorId: string;
  procedureId: string;
  hospitalId: string;
  travelTier: TravelTier;
  companions: number;
  departureCity?: string;
};

export type QuoteLine = {
  key: string;
  label: string;
  detail: string;
  amountUsd: number;
  kind: "charge" | "pass_through" | "info";
};

export type Quote = {
  input: QuoteInput;
  corridorName: string;
  procedureName: string;
  procedureShort: string;
  hospitalName: string;
  hospitalCity: string;
  surgeon: string;
  hospitalStay: string;
  recovery: string;
  tariffUsd: number;
  platformFeeUsd: number;
  travelCostUsd: number;
  travelHandlingUsd: number;
  travelTotalUsd: number;
  visaUsd: number;
  fxReserveUsd: number;
  fxCapPct: number;
  fxEffectivePct: number;
  totalUsd: number;
  dueNowUsd: number;
  commissionUsd: number;
  variableCostUsd: number;
  contributionUsd: number;
  lines: QuoteLine[];
  inclusions: string[];
  visa: VisaRule;
};

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function computeQuote(input: QuoteInput): Quote {
  const corridor = getCorridor(input.corridorId);
  const procedure = getProcedure(input.procedureId);
  const hospital = getHospital(input.hospitalId);
  if (!corridor) throw new Error("Unknown corridor");
  if (!procedure) throw new Error("Unknown procedure");
  if (!hospital) throw new Error("Unknown hospital");
  const offering = getOffering(input.hospitalId, input.procedureId);
  if (!offering) throw new Error("This hospital does not offer the selected procedure");

  const companions = Math.max(0, Math.min(2, Math.floor(input.companions || 0)));
  const tariff = offering.priceUsd;
  const platformFee = round2(tariff * 0.1);
  const travelBase = corridor.travelBase[input.travelTier] ?? corridor.travelBase.essential;
  const companionTravel = round2(travelBase * 0.72 * companions);
  const travelCost = round2(travelBase + companionTravel);
  const travelHandling = round2(travelCost * 0.06);
  const travelTotal = round2(travelCost + travelHandling);
  const visa = corridor.visa.required ? round2(corridor.visaFeeUsd * (1 + companions)) : 0;
  const subtotal = round2(tariff + platformFee + travelTotal + visa);
  const fxReserve = round2(subtotal * (corridor.fxCapPct / 100));
  const total = round2(subtotal + fxReserve);
  const commission = round2(tariff * 0.1);
  // Internal cost estimate used only for staff reporting.
  const variableCost = round2(total * 0.041);
  const contribution = round2(platformFee + commission + travelHandling + fxReserve - variableCost);
  const fxEffectivePct = total > 0 ? round2((fxReserve / total) * 100 * 100) / 100 : 0;

  const lines: QuoteLine[] = [
    { key: "hospital", label: `${procedure.shortName} package`, detail: `${hospital.name}, ${hospital.city} · ${offering.surgeon}`, amountUsd: tariff, kind: "charge" },
    { key: "platform", label: "Nexura care coordination", detail: "10% of hospital tariff · quote, documents, visa file, 24/7 coordinator", amountUsd: platformFee, kind: "charge" },
    { key: "travel", label: `Travel & stay — ${input.travelTier === "comfort" ? "Comfort" : "Essential"}${companions ? ` · +${companions} companion${companions > 1 ? "s" : ""}` : ""}`, detail: "Flights, airport transfers, hotel near hospital, local SIM", amountUsd: travelCost, kind: "pass_through" },
    { key: "travel_fee", label: "Travel handling (6%)", detail: "Transparent coordination fee on travel and stay", amountUsd: travelHandling, kind: "pass_through" },
    { key: "visa", label: corridor.visa.required ? "Visa & document filing" : "Identity & document verification", detail: corridor.visa.required ? `${corridor.visa.type} · ${corridor.visa.validity}` : "Domestic / NRI document check", amountUsd: visa, kind: "pass_through" },
    { key: "fx", label: `Currency protection reserve · capped at ${corridor.fxCapPct}%`, detail: `Effective on total: ${fxEffectivePct}% · unused reserve is refunded`, amountUsd: fxReserve, kind: "charge" },
    { key: "commission", label: "Hospital partner commission (already included)", detail: "10% of tariff paid by the hospital · not added to your total", amountUsd: commission, kind: "info" },
  ];

  return {
    input: { ...input, hospitalId: hospital.id, companions, travelTier: input.travelTier },
    corridorName: corridor.name,
    procedureName: procedure.name,
    procedureShort: procedure.shortName,
    hospitalName: hospital.name,
    hospitalCity: hospital.city,
    surgeon: offering.surgeon,
    hospitalStay: procedure.hospitalStay,
    recovery: procedure.recovery,
    tariffUsd: tariff,
    platformFeeUsd: platformFee,
    travelCostUsd: travelCost,
    travelHandlingUsd: travelHandling,
    travelTotalUsd: travelTotal,
    visaUsd: visa,
    fxReserveUsd: fxReserve,
    fxCapPct: corridor.fxCapPct,
    fxEffectivePct,
    totalUsd: total,
    dueNowUsd: Math.min(500, total),
    commissionUsd: commission,
    variableCostUsd: variableCost,
    contributionUsd: contribution,
    lines,
    inclusions: offering.includes,
    visa: corridor.visa,
  };
}

export function inrApprox(usd: number) {
  return Math.round(usd * 88);
}
