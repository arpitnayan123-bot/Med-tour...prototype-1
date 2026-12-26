# Nexura brief A–N — implementation handoff

Status: **prototype implemented** (synthetic data only; not a live clinical or payment service).
Site surfaces: `/`, `/pricing`, `/care`, `/book`, `/case`, `/staff/*`.
Verification date for this handoff: **26 December 2026**.

This document maps the A–N product and launch brief to what is running in the codebase, what is deliberately gated, and
what must be verified before production. The brief's evidence tags remain:

- `DECK-SUMMARY` — founder summary only; the Google Slides deck was not accessible without sign-in.
- `NEX-PROTO` — `https://medtour-tau.vercel.app/` prototype review (26 Dec 2026; synthetic demo).
- `TMTC-UK` — competitor public pages reviewed 26 Dec 2026; figures are competitor claims, **unverified** and **not published** as Nexura prices.
- `NEX-REG` — local research/source register.
- `PLACEHOLDER` — content awaiting a named owner, source and approval.

---

## 1. A–N coverage map

| Brief section | Where it lives now | What is implemented | Status / limit |
|---|---|---|---|
| A. Founder assumptions & missing info | This doc + `lib/price-comparison.ts` + `lib/care-pathways.ts` | Pilot corridor, one pathway, partner-first recovery, coordinator ≠ clinician, licensed observations + fit-to-fly, insurer/TPA-only complication cover, one validated chronic condition, one verified child/mental-health partner, consent + assent + safeguarding, no AI diagnosis/prescription/automated decisions. | Assumptions are surfaced as product rules. Open founder choices (e.g. UK-first vs East Africa corridor) remain decisions, not invented facts. |
| B. Positioning | `/` hero, `app/page.tsx`, `app/layout.tsx` | “One care file, all the way through.” / “Care, continued.” Patient-facing language. No internal architecture shorthand above the fold. | Positioning copy is investor-prototype copy. |
| C. White space & beachhead | `/care` hero + `lib/care-pathways.ts` | East Africa → Bengaluru / Chennai pilot corridor; one corridor and one pathway first; care-first / online where clinically appropriate; in-country where hands-on care adds value. | No claim that a corridor or partner is signed. |
| D. Personas & journeys | `/` journey rail, `/care` pathway explorer, `/book`, `/case/[ref]` | Patient journey from enquiry through itemised quote, consent, visa file, admission, recovery, fit-to-fly, home follow-up and outcome review. Recovery, chronic-care and child/mental-health future pathways are selectable on `/care`. | Portal flows remain demo/synthetic. |
| E. Feature stories & acceptance criteria | `/`, `/pricing`, `/care`, `/book`, `qa/e2e.mjs` | Only verified prices publish; missing = “Request a verified quote”; itemised fees; scope beside price; state/filter interactions; pathway ownership and gates; 13-procedure comparison; mobile card parity. | Acceptance criteria cover the prototype, not a production clinical service. |
| F. Design tokens & wireframes | `app/globals.css` | Care Ledger tokens added: navy primary actions (`#0b2545` / `#13355a`), teal clinical accents (`#0e6b66`), restrained coral highlights, existing Instrument Serif / Manrope / JetBrains Mono typography, glass surfaces, status chips, notice bars, comparison table, FAQ, reduced-motion coverage. | Tokens are prototype defaults; brand sign-off remains open. |
| G. 60–90s storyboard | `HeroBackdrop`, `app/page.tsx` | Existing hero organ film retained; narrative now leads with one care file, pricing transparency, recovery and care pathways. | Storyboard itself was not re-produced as a video asset in this change. |
| H. Messaging & claims | `/`, `/care`, `/pricing`, `components/Faq.tsx` | Claims constrained to prototype truths; no outcome, savings, accreditation or testimonial claims. Emergency guidance and “not a live service” disclaimers appear. | Any new public claim needs owner + evidence + approval. |
| I. Architecture, data model & integrations | Existing `lib/db.ts`, `lib/pricing.ts`, `docs/ARCHITECTURE.md`; new `lib/price-comparison.ts`, `lib/care-pathways.ts` | Existing RBAC/tenant isolation, append-only audit, balanced ledger and server-recomputed quotes are preserved. New modules are pure typed data + UI. | Price verification register is data only; no provider/FX integration exists yet. |
| J. Security, privacy, clinical safety & accessibility | Existing HTTP/auth modules + `/care` red lines + `/pricing` rules + `Faq` | Red lines published: no AI diagnosis/prescription/automated decisions, consent versioning, emergency guidance first, insurer/TPA-only cover, no unauthorised “insurance”, child safeguarding. Semantic table, mobile cards, labels, keyboard-operable `<details>`, reduced-motion CSS. | Automated accessibility audit and production DPIA/security audit not yet run. |
| K. Phased roadmap & gates | `/care` `EXPANSION_GATES`, `EXCEPTION_PATHS` | Five gates (Demand, Partner quality, Clinical readiness, Patient experience, Unit economics) with Green/Amber/Red criteria; stop rule; seven exception paths with owner and patient-facing wording. | Numeric thresholds are explicitly set by Finance and clinical governance before launch — not fabricated in code. |
| L. KPIs & tests | `tests/price-comparison.test.ts`, `tests/care-pathways.test.ts`, `qa/e2e.mjs` | Unit tests guard no public prices, request states, formatting, parsing, rules, workflow, register, pathway statuses, safeguards and gates. E2E adds pricing/care desktop + mobile, filters, locked filters, approval workflow, register and pathway interactions. | KPI dashboards are not part of this change. |
| M. Questions & next actions | Section 6 below | Open decisions are explicit. | — |
| N. Disease pricing module | `/pricing`, `components/PriceComparison.tsx`, `lib/price-comparison.ts` | 13 procedures × 3 markets (UK / Turkey / India) = 39 cells, **0 published / 39 awaiting verification**. Every cell is an explicit “Request a verified quote”. Desktop table, mobile cards, search, specialty/stage filters, currency/price-type filters locked until verified prices exist. Source register, approval workflow, pricing rules and public disclaimer. | No verified public prices exist yet, so no numeric tariff is shown. |

---

## 2. Pricing module behaviour (Section N)

Implementation: `lib/price-comparison.ts`, `components/PriceComparison.tsx`, `app/pricing/page.tsx`.

- **13 procedures**: knee replacement, hip replacement, CABG, angioplasty, breast cancer surgery, kidney transplant, IVF,
  dental implants, veneers, rhinoplasty, autism assessment & support, ADHD assessment & support, learning-disability
  assessment & support.
- **3 markets**: United Kingdom (GBP), Turkey (TRY), India (INR).
- **Current publication state**: all 39 cells are `amount: null`, `verification: "unverified"`, `priceType: "final_quote"`.
  `formatVerifiedAmount()` can only emit a number for a finite amount `> 0`; null, zero, negative, NaN, Infinity or an
  invalid currency all fall back to **“Request a verified quote”**.
- **Cells** carry the fields needed once verification exists: `amount`, `priceType`, `verification`, `likeForLike`,
  `sourceId`, `priceDate`, `note`. The UI only renders an amount when `isVerifiedPrice()` is true.
- **Filters**: search (name, short name, specialty, comparability requirements), specialty, pathway stage. Currency and
  price-type filters are visibly disabled with a note until verified prices are published. Count is announced via
  `role="status"`.
- **Reserved inside every cell**: expandable candidate inclusions and exclusions plus the comparability key. This is
  labelled “candidate scope” — not a confirmed package.
- **Search scope**: searchable text excludes narrative summaries so a term like “knee” does not pull in the hip row via
  its gate wording.
- **Approval workflow** (`/pricing#workflow`): eight steps — draft → source captured → clinical scope review → finance
  validation → legal/privacy check → time-boxed publication → scheduled re-review → expiry back to request state.
- **Rules** (`/pricing#rules`): 15 published rules, including never mixing product types, currency/date beside price,
  no savings without verified comparability, no ranking by price alone, complex care never implies eligibility, and
  “Indicative prices — final quote after clinical review.”
- **Verification register** (`/pricing#verification`): four pending source entries (India pilot tariff, UK reference
  tariff, Turkey reference packages, child/mental-health partner programmes) with future register fields listed.

### Reference-only competitor research

Competitor pages (`TMTC-UK`, accessed 26 Dec 2026) were reviewed only to understand the comparison job. Their
advertised prices are **not** embedded in the catalogue, tests or UI. A unit test asserts the public catalogue contains no
competitor reference figures, and an e2e check asserts the pricing page leaks none of the reviewed reference numbers.
No competitor numbers are shown anywhere on the site.

---

## 3. Care pathways (Sections C, D, K)

Implementation: `lib/care-pathways.ts`, `components/CarePathwayExplorer.tsx`, `app/care/page.tsx`.

| Pathway | Status in prototype | Key implemented rule |
|---|---|---|
| Planned surgery & recovery | `pilot_build` (verification in progress) | 13 steps from enquiry to outcome review; partner-confirmed admission details only; fit-to-fly signed by a credentialed clinician; home follow-up. |
| Recovery & fit-to-fly | `pilot_build` (partner-first, no building lease) | Verified partner tiers first; licensed clinical observations separate from patient diary; physio/nutrition/accessibility; early-warning escalation; fit-to-fly sign-off only by credentialed privileged clinician; complication cover only via licensed insurer/TPA. |
| Chronic care | `gated` | Starts with one validated condition; scheduled virtual reviews; monitoring labelled patient-reported; only authorised prescriber changes medication; no automated clinical decision; subscription duration clear. |
| Child development & mental health | `gated` | Starts with one verified multidisciplinary partner; guardian consent **and** age-appropriate child assent recorded separately; school collaboration with specific consent and logged sharing; named safeguarding lead; after-hours route; no cure claims. |

Also published on `/care`: care-first settings (online where appropriate, in-country where hands-on care adds value),
nine non-negotiable principles, five expansion gates with green/amber/red criteria, stop rule, and seven exception paths
with patient-facing wording. Explicit prototype caveats: not a live clinical service; pathway statuses are product gates,
not marketing claims.

---

## 4. Homepage, navigation and booking changes

- **Homepage (`app/page.tsx`)**: refreshed hero copy around “One care file, all the way through.”; problem framing;
  journey rail; care pathways preview; five platform parts; corridors; transparent pricing with live-calculated demo
  quote; **comparison preview** showing four procedures and the request state; trust controls; evidence; outcome
  reporting standard; verified-partner standard; FAQ; deep CTA.
- **Nav (`components/SiteNav.tsx`)**: desktop links now Journey, Care, Platform, Pricing, Trust, Evidence. Mobile sheet
  includes those plus Corridors and FAQ, Staff console and Plan my care.
- **Footer (`components/SiteFooter.tsx`)**: patient/operations/governance columns updated with `/pricing` and `/care`
  deep links, plus a fuller disclaimer (indicative pricing, emergency guidance, licensed insurer/TPA, synthetic data).
- **Booking (`components/BookingWizard.tsx`)**: quote view now labelled `Quote v1` and
  “Indicative prices — final quote after clinical review.”; price-protection copy clarifies planning estimate vs final
  quote after clinical review. Existing API verification string and booking flow selectors are unchanged.
- **Layout metadata (`app/layout.tsx`)**: title/description updated to “One care file, all the way through” positioning.

---

## 5. Verification and tests

Commands run locally (Node/Next):

```bash
npm run typecheck
npm test                # 51 unit tests, incl. price-comparison + care-pathways + production-mode
npm run build
NEXURA_BASE=http://localhost:3005 node qa/e2e.mjs
BASE=http://localhost:3005 LABEL=after node qa/hero-matrix.mjs
npm run verify:api      # isolated server + temp DB: 147 API/page checks
```

Latest local results: typecheck clean; build clean; 51/51 unit tests; 48/48 browser e2e checks (with two expected
console responses from the invalid-token 404 and unauthorised-staff 403 test cases); 15/15 hero matrix runs with zero
overflow, overlap or video failures; 147/147 API/page verifier checks. Preview served on `http://localhost:3005` with
`/`, `/pricing` and `/care` returning 200.

Production hardening applied after the brief implementation (session-secret fail-fast, demo-mode isolation, admin
bootstrap, private-route headers, CI) is documented in [`docs/PRODUCTION-AUDIT.md`](PRODUCTION-AUDIT.md).

New test coverage:

- `tests/price-comparison.test.ts` — catalogue shape (13 × 3), all cells request/unverified/null, no competitor
  numbers, no zero formatting, parser rejects negative/zero/garbage, statuses, 15 rules, 8 approval steps, register
  fields and pending sources.
- `tests/care-pathways.test.ts` — four pathways and statuses, surgical 13-step coverage, partner-first recovery,
  insurer/TPA cover, clinician fit-to-fly, chronic care constraints, child consent/assent/safeguarding, nine
  principles, five gates, seven exception paths.
- `qa/e2e.mjs` — updated mobile-menu expectation (eight links + Care/Pricing) and added:
  - `/pricing`: hero disclaimer/policy, 13×3 table all request states, no numeric leaks, market/currency headers,
    request CTA per row, locked currency/type filters, search narrows/announces/reset, specialty/stage filters,
    rules, approval workflow, verification register; desktop + mobile card parity with visible booking CTAs.
  - `/care`: hero status caveat, four-pathway explorer, surgical step coverage, recovery and child pathway content,
    red lines, gates, exception wording; desktop + mobile overflow and explorer usability.

Existing unit/API/E2E flows (booking, patient portal, staff console, refund FSM, audit hash chain, tenant isolation,
erasure) are preserved.

---

## 6. Open decisions / production gaps (do not fabricate)

1. **Corridor choice**: brief defaults to East Africa → Bengaluru / Chennai unless the founder chooses UK-first. Not
   changed in code; displayed as the pilot focus from the brief.
2. **Pilot pathway**: knee replacement is the only `pilot` stage and is a *candidate* pending hospital, surgeon and
   protocol verification.
3. **Verified prices**: 0 of 39 cells verified. Each needs a real tariff/package source, document/URL, publisher,
   publication date, access date, currency, geography, scope review, finance validation, legal/privacy sign-off,
   named approver and review date. Until then the UI must stay in request state.
4. **Recovery partner**: no partner named or signed. No building should be leased before demand and partner economics
   are proven.
5. **Complication cover**: no licensed insurer/TPA product is named; cover cannot be sold or described as insurance
   until underwritten.
6. **Chronic care**: condition not yet chosen; requires clinical protocol approval and unit-economics evidence.
7. **Child/mental-health partner**: not yet verified; requires credentials, safeguarding policy, child-data privacy
   assessment and consent/assent audit.
8. **Outcome measures**: no outcome data published; needs validated instrument, numerator/denominator, date range,
   exclusions, missing-data reasons and audit sign-off.
9. **Evidence doc**: full brief text lives in the earlier deliverable; deck remains `DECK-SUMMARY` only. If the deck
   becomes accessible, reconcile any discrepancies explicitly.
10. **Production hardening**: managed infrastructure, row-level controls, DPIA, DPO, independent security/accessibility
    audit, licensed payment partner, production privacy notices and refund/terms sign-off remain pre-launch work.
