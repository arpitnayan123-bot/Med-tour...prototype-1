# Market benchmarks — internal provenance

This note backs the home-page **“Comparing markets”** panel (`lib/market-benchmarks.ts`).
It is an internal audit note, not a public page. Source names and URLs are kept out of
the public UI, the client bundle and the public RSC payload.

- **Checked:** 28 December 2026 (retrieved from the public pages below)
- **Basis:** third-party published guide prices, kept in the currency each market publishes.
  These are **not** Nexura quotes and are **not** shown as like-for-like or used to calculate savings.
- **Separation:** `lib/price-comparison.ts` (the 39-cell Nexura quote catalogue on `/pricing`)
  is unchanged and remains at 0 of 39 verified prices, reading “Request a verified quote”.

## UK — published guide prices

| Procedure | Figure | Basis published | Source | Exact wording relied on |
| --- | --- | --- | --- | --- |
| Knee replacement | £16,914 | Average guide price | Nuffield Health — https://www.nuffieldhealth.com/treatments/knee-replacement | “How much does total knee replacement cost at Nuffield Health? (From £16,914) The average guide price for total knee replacement surgery at a Nuffield Health hospital is £16,914.” |
| Hip replacement | £16,579 | Average guide price | Nuffield Health — https://www.nuffieldhealth.com/treatments/hip-replacement | “The average guide price for hip replacement surgery at a Nuffield Health hospital is £16,579.” |
| Heart bypass (CABG) | £28,510 | Estimated package price (7 nights: 3 ICU/HDU, 4 ward; includes echocardiogram and ultrasound; procedure code K4100) | Cleveland Clinic London — https://clevelandcliniclondon.uk/patients/payments/self-pay/heart-vascular-thoracic | “Heart bypass surgery … Estimated length of stay: 7 nights 3 in ICU/HDU, 4 nights in ward) Estimated price: £28,510” |
| Coronary angioplasty (PCI) | £11,065 | Guide price, “from” (single hospital: Duchy Hospital) | Ramsay Health Care — https://www.ramsayhealth.co.uk/hospitals/duchy-hospital/patients/prices | “Coronary Angioplasty (PCI) from £11,065.00”; page notes: “The procedure prices displayed below only constitute a guide price.” |

Notes:
- The UK figures are intentionally labelled by basis because they come from different published
  bases (national averages, a single-hospital estimated package, and a single-hospital “from”
  guide price) and must not be presented as one uniform tariff.
- The Nuffield hip page also renders a separate price-promise table showing “Guide price from
  £16,779”. The explicit question-and-answer copy and treatment table both state £16,579 as the
  average guide price, so the “Average guide price” cell uses £16,579. Re-check this page before
  the next data refresh.
- Nuffield Health’s CABG and angioplasty pages and the Spire hospital pricing endpoints checked
  did not publish a numeric price, so a verified UK cardiac figure was taken from the other
  providers above.
- Nuffield knee/hip guide prices cover pre-assessment, main treatment and post-discharge care;
  consultant initial consultation is shown separately from £200. These inclusions are narrower
  and set differently from the UK cardiac figures.

## Turkey — published international-patient “from” prices

Source: Acıbadem International treatment pages (English), retrieved 28 December 2026.

| Procedure | Figure | Basis published | URL | Exact wording / stay |
| --- | --- | --- | --- | --- |
| Knee replacement | €12,000 | From | https://www.acibademinternational.com/treatments/knee-arthroplasty/ | “From EUR 12,000”; hospital stay 2 to 4 nights |
| Hip replacement | €16,000 | From (robotic total hip replacement) | https://www.acibademinternational.com/treatments/robotic-hip-replacement/ | “From EUR 16,000”; hospital stay 1–3 nights |
| Heart bypass (CABG) | €15,000 | From | https://www.acibademinternational.com/treatments/heart-bypass-surgery/ | “From EUR 15,000”; hospital stay 5 to 7 nights |
| Coronary angioplasty / stent | €5,800 | From (coronary stent application) | https://www.acibademinternational.com/treatments/coronary-stent-applications/ | “From EUR 5,800”; hospital stay 1 to 2 nights |

Notes:
- Turkey’s public figures are international-patient “from” prices quoted in EUR, not TRY. The
  `/pricing` catalogue’s future TRY cells are separate and remain unverified.
- “From” prices are never totals; the public UI prefixes them with “from” and labels the basis.

## India — published average / city ranges

Source: Yashoda Hospitals treatment cost pages, retrieved 28 December 2026.

| Procedure | Figure (INR) | Basis published | URL | Exact wording relied on |
| --- | --- | --- | --- | --- |
| Knee replacement | ₹1,50,000 – ₹2,30,000 | India average range | https://www.yashodahospitals.com/treatments/knee-replacement-surgery-cost-in-india/ | “The average cost of Knee Replacement surgery in India is usually between Rs. 1,50,000 to Rs. 2,30,000.” |
| Hip replacement | ₹3,00,000 – ₹3,50,000 | India average range | https://www.yashodahospitals.com/treatments/hip-replacement-surgery-cost-in-india/ | “Hip Replacement Surgery in India (Average) Rs 3,00,000 – Rs 3,50,000” |
| Heart bypass (CABG) | ₹2,50,000 – ₹3,80,000 | Hyderabad range | https://www.yashodahospitals.com/treatments/coronary-artery-bypass-grafting-cost-in-hyderabad/ | “Coronary Artery Bypass Grafting cost in Hyderabad ranges from Rs. 2,50,000 to Rs. 3,80,000.” |
| Coronary angioplasty | ₹1,00,000 – ₹2,80,000 | India range | https://www.yashodahospitals.com/treatments/angioplasty-cost-in-india/ | “Angioplasty in India Rs 1,00,000 – Rs 2,80,000” |

Notes:
- The knee page also shows city-specific and unilateral/bilateral ranges; the panel uses the
  explicitly labelled India average range, not a city high or a bilateral figure.
- The CABG figure is a Hyderabad range (the only city range published for that procedure),
  so its scope note says “Hyderabad”. The other India figures are national ranges.
- Angioplasty is a published range without a stated stent count; it is not equivalent to the
  Turkish “coronary stent application” package or the UK single-hospital “from” guide price.

## Refresh checklist

1. Re-open each URL above and confirm the figure is still visible and unchanged.
2. Update the amount, basis label, scope note and `MARKET_BENCHMARK_CHECKED` in
   `lib/market-benchmarks.ts` if anything moved.
3. Keep `/pricing` and `lib/price-comparison.ts` untouched — the 39-cell catalogue remains at
   0 verified/published prices until Nexura-specific verification exists.
4. Run `npm test`, `npm run typecheck`, `npm run build` and the public-page scans.
