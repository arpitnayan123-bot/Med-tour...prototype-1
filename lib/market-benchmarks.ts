/**
 * Publicly published market guide prices for the home-page "Comparing markets" panel.
 *
 * These figures are deliberately kept separate from `lib/price-comparison.ts`.
 * The 39 cells in that catalogue are Nexura's own quote positions and stay in the
 * "Request a verified quote" state until a verified source, date and scope exist.
 *
 * The figures here are third-party published guide prices, so the UI always shows
 * the original currency, the price basis, a scope note and the date checked. It does
 * not turn them into a like-for-like ranking or a savings claim.
 *
 * Source names and URLs are intentionally not part of this module or the public UI.
 * The internal provenance note (source, URL, exact wording, retrieval date) lives in
 * `docs/MARKET-BENCHMARKS.md`.
 */

export type BenchmarkCountryCode = "UK" | "TR" | "IN";
export type BenchmarkCurrency = "GBP" | "EUR" | "INR";

export type BenchmarkBasis =
  | "average_guide"
  | "estimated_package"
  | "from_guide"
  | "from_package"
  | "published_range";

export type BenchmarkAmount =
  | { kind: "single"; amount: number }
  | { kind: "range"; min: number; max: number };

export type MarketBenchmarkCell = {
  country: BenchmarkCountryCode;
  currency: BenchmarkCurrency;
  basis: BenchmarkBasis;
  /** Patient-facing price basis label, e.g. "Average guide price". */
  basisLabel: string;
  amount: BenchmarkAmount;
  /** What the published figure covers and any geography or scope caveat. */
  scopeNote: string;
};

export type MarketBenchmark = {
  id: "knee-replacement" | "hip-replacement" | "cabg" | "angioplasty";
  name: string;
  shortName: string;
  detail: string;
  cells: Record<BenchmarkCountryCode, MarketBenchmarkCell>;
};

export type MarketBenchmarkCountry = {
  code: BenchmarkCountryCode;
  name: string;
  shortName: string;
  currency: BenchmarkCurrency;
  currencySymbol: string;
  headerNote: string;
  basisNote: string;
};

export const MARKET_BENCHMARK_CHECKED = "28 December 2026";

export const MARKET_BENCHMARK_COUNTRIES: MarketBenchmarkCountry[] = [
  {
    code: "UK",
    name: "United Kingdom",
    shortName: "UK",
    currency: "GBP",
    currencySymbol: "£",
    headerNote: "GBP · guide prices",
    basisNote:
      "National average guide prices for knee and hip, a single-hospital estimated package for bypass, and a single-hospital guide price for angioplasty.",
  },
  {
    code: "TR",
    name: "Turkey",
    shortName: "Turkey",
    currency: "EUR",
    currencySymbol: "€",
    headerNote: "EUR · from prices",
    basisNote:
      "Published international-patient “from” prices in euros, with the hospital stay stated by the provider. Not a total or a fixed quote.",
  },
  {
    code: "IN",
    name: "India",
    shortName: "India",
    currency: "INR",
    currencySymbol: "₹",
    headerNote: "INR · published ranges",
    basisNote:
      "Published national or city ranges in rupees; hospital, city, implant or stent class and scope vary.",
  },
];

export const MARKET_BENCHMARKS: MarketBenchmark[] = [
  {
    id: "knee-replacement",
    name: "Knee replacement",
    shortName: "Knee replacement",
    detail: "Primary total knee replacement · one knee",
    cells: {
      UK: {
        country: "UK",
        currency: "GBP",
        basis: "average_guide",
        basisLabel: "Average guide price",
        amount: { kind: "single", amount: 16914 },
        scopeNote: "Total knee replacement · national average",
      },
      TR: {
        country: "TR",
        currency: "EUR",
        basis: "from_package",
        basisLabel: "From · package price",
        amount: { kind: "single", amount: 12000 },
        scopeNote: "Knee arthroplasty · 2–4 night stay",
      },
      IN: {
        country: "IN",
        currency: "INR",
        basis: "published_range",
        basisLabel: "Published range",
        amount: { kind: "range", min: 150000, max: 230000 },
        scopeNote: "Total knee replacement · India average",
      },
    },
  },
  {
    id: "hip-replacement",
    name: "Hip replacement",
    shortName: "Hip replacement",
    detail: "Primary total hip replacement · one hip",
    cells: {
      UK: {
        country: "UK",
        currency: "GBP",
        basis: "average_guide",
        basisLabel: "Average guide price",
        amount: { kind: "single", amount: 16579 },
        scopeNote: "Total hip replacement · national average",
      },
      TR: {
        country: "TR",
        currency: "EUR",
        basis: "from_package",
        basisLabel: "From · package price",
        amount: { kind: "single", amount: 16000 },
        scopeNote: "Robotic total hip · 1–3 night stay",
      },
      IN: {
        country: "IN",
        currency: "INR",
        basis: "published_range",
        basisLabel: "Published range",
        amount: { kind: "range", min: 300000, max: 350000 },
        scopeNote: "Total hip replacement · India average",
      },
    },
  },
  {
    id: "cabg",
    name: "Heart bypass (CABG)",
    shortName: "Heart bypass (CABG)",
    detail: "Coronary artery bypass grafting · stay included as published",
    cells: {
      UK: {
        country: "UK",
        currency: "GBP",
        basis: "estimated_package",
        basisLabel: "Estimated package price",
        amount: { kind: "single", amount: 28510 },
        scopeNote: "Heart bypass · 7 nights incl. ICU/HDU",
      },
      TR: {
        country: "TR",
        currency: "EUR",
        basis: "from_package",
        basisLabel: "From · package price",
        amount: { kind: "single", amount: 15000 },
        scopeNote: "Heart bypass · 5–7 night stay",
      },
      IN: {
        country: "IN",
        currency: "INR",
        basis: "published_range",
        basisLabel: "Published range",
        amount: { kind: "range", min: 250000, max: 380000 },
        scopeNote: "CABG · Hyderabad",
      },
    },
  },
  {
    id: "angioplasty",
    name: "Coronary angioplasty",
    shortName: "Coronary angioplasty",
    detail: "Coronary angioplasty / PCI · stent procedure",
    cells: {
      UK: {
        country: "UK",
        currency: "GBP",
        basis: "from_guide",
        basisLabel: "Guide price · from",
        amount: { kind: "single", amount: 11065 },
        scopeNote: "Coronary angioplasty (PCI) · single hospital",
      },
      TR: {
        country: "TR",
        currency: "EUR",
        basis: "from_package",
        basisLabel: "From · package price",
        amount: { kind: "single", amount: 5800 },
        scopeNote: "Coronary stent application · 1–2 night stay",
      },
      IN: {
        country: "IN",
        currency: "INR",
        basis: "published_range",
        basisLabel: "Published range",
        amount: { kind: "range", min: 100000, max: 280000 },
        scopeNote: "Angioplasty · India",
      },
    },
  },
];

/** "from" prices must never render as if they were a total or fixed quote. */
export function isFromPrice(cell: Pick<MarketBenchmarkCell, "basis">): boolean {
  return cell.basis === "from_guide" || cell.basis === "from_package";
}

/** Format a benchmark amount in the currency the market publishes (no currency conversion). */
export function formatBenchmarkMoney(amount: number, currency: BenchmarkCurrency): string {
  const locale = currency === "INR" ? "en-IN" : "en-GB";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getMarketBenchmark(id: string): MarketBenchmark | undefined {
  return MARKET_BENCHMARKS.find((b) => b.id === id);
}
