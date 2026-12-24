# Nexura OS v2.0 prototype — architecture & completeness

Status of this document: describes the **prototype in `nexura_app/`**, not the blueprint. The blueprint itself remains
`PROPOSED · NOT APPROVED · NOT IMPLEMENTED`. Everything here runs on synthetic data with simulated money movement.

---

## 1. What the prototype is

A single Next.js 16 (App Router) application. Server Components render pages; Route Handlers expose a JSON API; one
SQLite file (`data/nexura.db` via `node:sqlite`) is the system of record. No external services, no API keys, no
network dependency at runtime.

```
Browser ──HTTPS──▶ Next.js server ──▶ lib/http.ts guards ──▶ domain functions (lib/db.ts) ──▶ SQLite (WAL)
   │                    │                                           │
   │                    ├─ lib/auth.ts   session cookie → role → capability
   │                    ├─ lib/security.ts  scrypt, HMAC, origin check, rate-limit key
   │                    ├─ lib/pricing.ts   pure quote engine (client preview + server truth)
   │                    ├─ lib/refunds.ts   refund FSM (pure, unit-tested)
   │                    └─ lib/audit-chain.ts SHA-256 hash chain (pure, unit-tested)
   └─ CSP (next.config.ts), no-store JSON, error/loading boundaries
```

Trust boundaries:

| Boundary | Control |
|---|---|
| Internet → staff API | HMAC-signed `httpOnly` `SameSite=Strict` session cookie; role → capability check; same-origin + `Sec-Fetch-Site` + JSON content-type; per-actor rate limit |
| Internet → patient API | 192-bit random case token (constant-time compare) in body/query, never a cookie; same-origin + JSON content-type; per-IP rate limit; 404 for wrong token/case |
| Tenant → tenant | `org_id` is always taken from the signed session, never from the request; every read/mutation filters by it; other-tenant resources return **404**, indistinguishable from missing |
| Browser → server | Prices, refundable balances, actor names, roles and totals are computed server-side; client input is validated with Zod and never trusted for money or identity |
| App → database | Append-only triggers on `audit_log`, `case_events`, `ledger_entries`; SHA-256 hash chain over `audit_log`; double-entry ledger postings inside `BEGIN IMMEDIATE` transactions |

---

## 2. Data model (16 tables, schema v3)

```
orgs 1───* users 1───* sessions
 │
 └───* cases 1───* case_events        (append-only trigger)
        │ 1───* documents             (status: pending → uploaded → verified | rejected → re-upload)
        │ 1───* notes
        │ 1───* messages              (patient ↔ care_team human thread)
        │ 1───* payments
        │ 1───* refunds               (FSM incl. failed; failure_reason)
        │ 1───* consents
        │ 1───* ledger_entries        (append-only trigger; Dr = Cr globally)
        │
orgs 1───* audit_log                  (append-only trigger + prev_hash/hash chain)
ledger_entries.case_id → cases.id      (org scope via join; append-only trigger)

idempotency_keys (key + scope PK, request_hash, status, response_json, created_at)
rate_limits      (bucket PK, count, reset_at)           — in-process abuse control persisted in SQLite
schema_migrations(version PK, applied_at)               — forward-only migration ledger (versions 1..3)
```

Migrations (`migrate()` in `lib/db.ts`) run at startup after `SCHEMA` (all `CREATE ... IF NOT EXISTS`) and before the
first request: v2 adds `documents.rejection_reason`, `refunds.failure_reason`, `messages`, `idempotency_keys`;
v3 adds `audit_log.prev_hash`/`hash` and backfills the chain for any pre-existing rows. `SCHEMA_VERSION = 3` is
reported by `/api/health` and stored in `schema_migrations`.

---

## 3. Domain invariants (each is enforced server-side and tested)

| # | Invariant | Where enforced | Tested by |
|---|---|---|---|
| 1 | 10% patient platform fee on tariff; 10% hospital commission disclosed, never added | `lib/pricing.ts` | `tests/pricing.test.ts` (all combinations) |
| 2 | Travel at cost + 6% handling; FX reserve ≤ 1.5% of subtotal, unused refunded | `lib/pricing.ts` | `tests/pricing.test.ts` |
| 3 | Total = tariff + fee + travel total + visa + FX; due now = min($500, total) | `lib/pricing.ts`, booking recompute | `tests/pricing.test.ts`, API |
| 4 | Booking retry with same `Idempotency-Key` + same body replays the same case (200, `Idempotent-Replayed`); changed body → 409 | `createBookingIdempotent`, `app/api/bookings` | `tests/db.test.ts`, API |
| 5 | Refund FSM: `requested → finance_review → approved → psp_submitted → settled`, or `psp_submitted → failed`. No skipping/rewind; `failed` only from `psp_submitted` | `lib/refunds.ts`, `transitionRefund` | `tests/refunds.test.ts`, `tests/db.test.ts`, API |
| 6 | Refund amount ≤ refundable balance, checked + row inserted + ledger posted in one transaction (`BEGIN IMMEDIATE`) | `requestRefund` | `tests/db.test.ts`, API |
| 7 | Double-entry: every posting has equal debits and credits; net across ledger = 0.00; failed payout = Dr `refund_payable` / Cr `patient_hold_deposit` reversal | `lib/db.ts` ledger helpers | `tests/db.test.ts`, `/api/health`, finance console |
| 8 | Documents: verify/reject only from `uploaded`; rejection needs a 4–300 char reason; re-upload clears it; verified cannot be rejected; re-verify is idempotent | `verifyDocument`, `rejectDocument` | `tests/db.test.ts`, API |
| 9 | Stage advance is compare-and-set on the current stage; stale write → `stale_stage` 409; final stage → `invalid_transition` | `advanceStage` | `tests/db.test.ts`, API |
| 10 | Audit log is append-only (trigger) **and** hash-chained; editing/deleting/reordering is detected at the first bad row | SQLite triggers, `lib/audit-chain.ts` | `tests/audit-chain.test.ts`, `tests/db.test.ts`, audit console |
| 11 | Erasure removes identifiers, notes and messages, rotates the portal token, keeps ledger/payments/refund/audit records under the case reference | `eraseCase` | `tests/db.test.ts`, API |
| 12 | Tenant isolation: every staff query is scoped by session `org_id`; cross-tenant → 404 | guards + `lib/db.ts` | API suite |

### Refund state machine

```
requested ──▶ finance_review ──▶ approved ──▶ psp_submitted ──▶ settled   (terminal)
                                                   └──────────▶ failed    (terminal; reverses payable)
```

Ledger effects: request = Dr `patient_hold_deposit` / Cr `refund_payable`; settled = Dr `refund_payable` / Cr
`psp_clearing`; failed = Dr `refund_payable` / Cr `patient_hold_deposit`. A failed refund no longer consumes the
refundable balance, so the coordinator can raise a fresh request.

### Audit hash chain

`hash_n = sha256(prev_hash, org_id, actor_id, actor_email, action, entity_type, entity_id, meta, ip, created_at)`
with genesis `prev_hash = 64 zeros`; rows are linked **per organisation** in id order. `verifyAuditChain` recomputes
every row and reports `{ok, checked, brokenAt, head}`; the audit console shows the live verdict and the head hash.

---

## 4. API surface (19 route files, 25 handlers)

| Method & path | Auth | Capability | Purpose |
|---|---|---|---|
| `POST /api/quote` | public, rate-limited | — | Server-side itemised quote |
| `POST /api/bookings` | public, rate-limited | — | Create case (server-recomputed price, consent required, optional `Idempotency-Key`) |
| `GET /api/health` | public | — | Aggregate readiness: schema version, counts, ledger balance, audit chain; 503 if degraded; no PHI |
| `POST /api/auth/login` \| `logout` | public / session | — | Session issue / revoke |
| `GET /api/patient/[ref]` | case token | — | Patient case view (constant-time token check) |
| `POST /api/patient/[ref]` | case token + origin + JSON | — | Upload document metadata / re-upload after rejection |
| `POST /api/patient/[ref]/messages` | case token + origin + JSON | — | Patient → care-team message |
| `POST /api/patient/[ref]/privacy` | case token + origin + JSON | — | Raise erasure or consent-withdrawal request |
| `GET /api/staff/overview` | cookie | `case.read` / `finance.read` | Dashboard KPIs & pipeline |
| `GET /api/staff/cases` | cookie | `case.read` | Tenant-scoped case list |
| `GET /api/staff/cases/[ref]` | cookie | `case.read` | Bundle + `viewer`, `capabilities`, `refundable` |
| `POST /api/staff/cases/[ref]/actions` | cookie + origin + JSON | `case.advance` / `note.write` / `refund.request` / `admin.manage` | Advance stage (CAS), add note, request refund, erase patient |
| `GET /api/staff/cases/[ref]/export` | cookie | `case.read` | Full JSON record export |
| `GET` \| `POST /api/staff/cases/[ref]/messages` | cookie | `case.read` / `message.send` | Read / reply to patient thread |
| `POST /api/staff/documents/[id]/verify` | cookie + origin + JSON | `doc.verify` | Verify uploaded document (idempotent) |
| `POST /api/staff/documents/[id]/reject` | cookie + origin + JSON | `doc.verify` | Reject with patient-readable reason |
| `GET /api/staff/finance` | cookie | `finance.read` | Ledger, payments, refund queue, totals |
| `GET /api/staff/audit` | cookie | `audit.read` | Audit entries + chain verdict |
| `POST /api/staff/refunds/[id]/transition` | cookie + origin + JSON | `refund.transition` | Advance FSM, or `{outcome:"failed", reason}` |

Common error envelope: `{ok:false, error:{code, message, ...}}`; success: `{ok:true, data}`. Every API response is
`cache-control: no-store`.

### Roles & capabilities (`lib/auth.ts`)

| Capability | admin | ops (coordinator) | finance |
|---|---|---|---|
| `case.read`, `case.advance`, `doc.verify`, `note.write`, `message.send`, `refund.request` | ✓ | ✓ | — |
| `refund.transition` | ✓ | — | ✓ |
| `audit.read`, `finance.read` | ✓ | — | ✓ |
| `admin.manage` (erasure) | ✓ | — | — |

The case detail API returns the caller's capability list; the console renders actions from that list instead of a
hard-coded role table, so UI and server never disagree.

---

## 5. Journey & pilot-slice coverage

| Slice | Blueprint intent | Implemented in prototype | Status |
|---|---|---|---|
| **S1 Case hub** | One continuous case file across 7 stages | `cases`, `case_events`, `documents`, `notes`, `messages`, `consents`; patient portal + staff case workspace; stage rail; CAS stage advance; rejection loop | Complete for pilot scope |
| **S2 Quote engine** | Transparent, server-computed itemised quote | `lib/pricing.ts`; 6 corridors, 4 procedures, 4 hospitals, 2 travel tiers, 0–2 companions; itemised lines; 10% fee; disclosed 10% commission; 6% travel handling; 1.5% FX cap | Complete for pilot scope |
| **S3 Money rail** | No fund pooling; append-only double-entry ledger; refund FSM | `payments`, `refunds`, `ledger_entries`; 6-state refund FSM incl. failed + reversal; finance console with live balance; PA/PA-CB marked sandbox | FSM/ledger complete; PSP simulated |
| **S4 Comms & docs** | Secure documents, human review, consent, DPDP rights | Metadata upload, reject-with-reason loop, human verify, two-way human thread, consent record, JSON export, portal-raised erasure/withdrawal, admin erasure | Complete for pilot scope; no file bytes/OCR |
| **S5 Corridor ops** | Corridor rule packs and operational visibility | 6 corridors with e-Medical rule pack v2 (duration, entry, M-1..M-4), travel tiers, dashboard (KPIs, pipeline, G1 gate progress, document queue), tenant-scoped audit log | Complete for pilot scope |
| **7-stage journey / G0–G3** | Stage gates, pilot stop-rule | Stage rail in patient and staff views; G1 progress card | Stop-rule is ops policy, not software |

### 22-screen pilot — coverage map

The sealed PDF's 22-screen inventory maps onto the surfaces below. This is a functional map, not a claim that every
blueprint screen has a pixel-identical twin: deferred screens (insurer portal, NHCX, multi-currency wallet, provider
onboarding, WhatsApp console, etc.) are intentionally absent per the blueprint's pilot cut.

| # | Pilot surface (functional) | Where in this app | State |
|---|---|---|---|
| 1 | Public landing / positioning | `/` | Implemented |
| 2 | Corridor explorer | `/` §corridors + `lib/catalog.ts` | Implemented |
| 3 | Journey explainer (7 stages) | `/` §journey + `/case/[ref]` rail | Implemented |
| 4 | Pricing transparency | `/` §pricing + `/book` quote | Implemented |
| 5 | Trust & privacy explainer | `/` §trust + `/` §evidence | Implemented |
| 6 | Booking — configuration | `/book` step 1 | Implemented |
| 7 | Booking — itemised quote | `/book` step 2 (`/api/quote`) | Implemented |
| 8 | Booking — patient details + consent | `/book` step 3 (`/api/bookings`) | Implemented |
| 9 | Private-link lookup | `/case` | Implemented |
| 10 | Patient case file (stage rail, next steps) | `/case/[ref]` | Implemented |
| 11 | Document checklist & upload | `/case/[ref]` + `PatientDocs` | Implemented (metadata) |
| 12 | Patient ↔ coordinator messages | `/case/[ref]` + `CaseThread` | Implemented |
| 13 | Payments & refund status | `/case/[ref]` payments/refunds | Implemented |
| 14 | Visa checklist | `/case/[ref]` visa panel | Implemented |
| 15 | Consent, export & privacy rights | `/case/[ref]` privacy panel + `PatientPrivacy` | Implemented |
| 16 | Staff sign-in | `/staff/login` | Implemented |
| 17 | Staff overview dashboard | `/staff` | Implemented |
| 18 | Cases list & filters | `/staff/cases` | Implemented |
| 19 | Case workspace (docs, thread, notes, refunds, ledger, timeline, privacy) | `/staff/cases/[ref]` | Implemented |
| 20 | Finance & ledger console | `/staff/finance` | Implemented |
| 21 | Audit log with chain verification | `/staff/audit` | Implemented |
| 22 | Partner tenant console (isolation proof) | `/staff` as `partner@demo-clinic.health` | Implemented |
| — | Error / not-found / loading states | `app/error.tsx`, `app/not-found.tsx`, console `error.tsx` + `loading.tsx` | Implemented |

Explicitly **out of scope** for the prototype (blueprint pilot cut / requires licensed partners): real PSP/PA-CB
settlement, object storage & malware scanning, OCR/translation, WhatsApp/email delivery providers, NHCX/insurer
integration, multi-currency wallet, provider onboarding/KYC, MFA/SSO, Postgres RLS, data-residency infrastructure.

---

## 6. Security engineering details

- **Passwords**: `scrypt` with per-user random salt, constant-time verification.
- **Sessions**: random 256-bit id in an HMAC-SHA256-signed cookie; `httpOnly`, `SameSite=Strict`, `Secure` in
  production, 12 h TTL, server-side revocation on logout, expiry sweep on issue.
- **CSRF**: `sameOrigin()` requires `Origin` == `Host` when present; `Sec-Fetch-Site: cross-site` **and**
  `same-site` (sibling subdomains) are refused; `Referer` is checked when `Origin` is absent; JSON `content-type`
  required on every mutation (form posts → 415) and request bodies are capped at 64 KB before parsing.
- **Headers** (`next.config.ts`): strict CSP (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`,
  `base-uri 'self'`, `form-action 'self'`; `'unsafe-inline'` for scripts/styles because Next streams inline
  hydration scripts — production should move to nonces), `X-Frame-Options: DENY`, `nosniff`, referrer policy,
  permissions policy, COOP, `Cross-Origin-Resource-Policy: same-origin`, HSTS, `X-Permitted-Cross-Domain-Policies:
  none`, `poweredByHeader: false`. `app/robots.ts` keeps `/staff`, `/api` and `/case` out of crawlers.
- **Rate limits**: login (IP + account), bookings (8/10 min/IP), quote (60/min), patient lookups/uploads, patient
  messages (20/10 min), privacy requests (5/h), staff actions (per actor + capability). Counters update atomically
  in an IMMEDIATE transaction, expired buckets are pruned, and 429s include `Retry-After`.
- **Idempotency**: booking keys are request-hash checked, replay-safe, and expire after 24 h (stale keys are dropped
  on read and swept on write).
- **Atomic audit**: domain mutations accept an audit stamp and write state + timeline event + audit row in one
  transaction; free text and patient identifiers are kept out of append-only tables (`tests/db.test.ts` scans every
  table after erasure).
- **Credential hygiene**: case exports strip the live portal token, roles without `case.write` get a redacted case
  bundle, and login verifies unknown emails against a pre-computed dummy hash.
- **Input validation**: Zod schemas on every mutating handler (trimmed strings, length caps, enums, integer ranges,
  discriminated unions for actions).
- **Error handling**: API errors use stable codes; route-level React error boundaries (`app/error.tsx`, console
  `error.tsx`) catch render failures without leaking stack traces or PHI; loading skeletons in the console.
- **Logging**: server errors surface through Next's server log; health endpoint returns only aggregate counters.

### Known limitations (honest list)

- **SQLite, not Postgres**: tenancy is enforced in the data-access layer, not by database RLS. The schema is written
  to port to Postgres (TEXT ids, ISO timestamps, explicit `org_id` on every row). SQLite triggers are a prototype
  substitute for WAL/audit shipping to append-only storage.
- **Audit chain is a single-writer hash chain** anchored in the same database: it detects edits made by anyone who
  bypasses the triggers, but an attacker who can rewrite the whole table *and* recompute every hash is not stopped.
  Production anchors the head periodically in an external append-only store / signs it with a KMS key.
- **Idempotency keys** expire after 24 h but are scoped to the endpoint rather than an authenticated API client
  (the prototype has no API keys); production should add client scoping.
- **Client IP trust**: rate limits read the first `X-Forwarded-For` hop (or `X-Real-IP`) without validation, assuming
  a reverse proxy that overwrites those headers. Per-account and per-actor limits are unaffected by IP spoofing.
- **Audit chain backfill** on migration temporarily drops and recreates the `audit_log_no_update` trigger inside the
  migration transaction; this runs once at startup on an existing database and must be replaced by an offline
  migration in production.
- **Payments are simulated** (no PSP/PA-CB, no webhooks); holds/settlements are labelled `demo`/`sandbox`.
- **Uploads are metadata only** — no file bytes, virus scan or object storage.
- **No MFA/SSO**, no email/WhatsApp delivery, no OCR/translation, no NHCX.
- **Staff "Patient view" link** opens the patient's private link because this prototype has no separate preview
  session; production should issue a short-lived read-only preview session instead of revealing the token.
- **No real clinical workflow**; a registered practitioner/hospital owns all clinical decisions; the app never gives
  medical advice.
- **Not production-hardened**: no independent VAPT, DPDP notice/DPO onboarding or data-residency infrastructure.

---

### UI design system (warm editorial refresh)

The interface was redesigned from the initial dark teal theme to a warm, textured "paper & ink" aesthetic suited to
medical travel — calmer, more human, and still engineered:

- **Palette** — cream/ivory paper (`#f4eddf`, `#fbf7ee`), warm ink text (`#2b211a`/`#5a493b`), terracotta primary
  (`#b9502b`), ochre (`#a0661a`), olive (`#5f6f47`) and brick (`#aa4136`) for risk/semantic accents. Deep espresso
  (`#241a14`) is reserved for inverted bands (ticker, footer, CTA, engineering panel).
- **Texture** — CSS-only radial washes on `body` plus a fixed SVG `feTurbulence` grain overlay (`body::after`,
  `pointer-events: none`); no external images or fonts, so the strict CSP is unchanged. `app/icon.svg` matches.
- **Typography** — Instrument Serif display headlines with italic terracotta/ochre emphasis, Manrope body,
  JetBrains Mono labels. Receipt-style quote cards and ledger tables use tabular mono figures.
- **Motion / 60 fps** — animations are limited to `transform`/`opacity` (fade-up, marquee, seal rotation, pulse
  dots); `will-change` is scoped to moving elements; `prefers-reduced-motion` disables all of it and freezes the
  globe's rotation (drag still works).
- **Hero planet — Terra Dusk** — raw WebGL1 full-frame fragment shader (`components/TerraDusk.tsx`) rendering the
  satellite Earth: NASA Blue Marble day map, Black Marble city lights on the night side, ocean mask for sun glint,
  elevation for relief, drifting cloud layer with its own shadows, atmospheric limb/halo and a twinkling star field.
  Drag spins with momentum; hovering orbits the camera and the sun follows the cursor. `components/HeroGlobe.tsx`
  wraps it with a responsive diameter (measured from the host) and the faithful HUD labels
  (`server-recomputed · never trusted`, `RBAC on · ledger append-only`). The five source maps are vendored under
  `public/globe/` (~7.6 MB) so no external host is contacted and the strict `img-src 'self'` CSP is unchanged;
  WebGL falls back gracefully (no crash, page remains usable) when unavailable.
- **Background tornado — Originkit Vortex** — `components/Tornado.tsx` (three.js; strands spiral up a pinched
  hyperboloid, flickering dots ride them, comets run the strands and trigger ripples) is mounted twice as a
  non-interactive background layer. `components/AmbientVortex.tsx` sits once in `app/layout.tsx` at `z-index: -1`:
  a fixed, pointer-transparent, multiply-blended warm-ink field **centred** on the viewport (`.ambient-vortex__field`:
  `left: 50%`, translated back by half its width, capped at `min(100vw, 1280px)`, softened to 46% opacity and masked by
  a `58% 66% at 50% 46%` radial gradient; 100vw and 30% opacity on narrow screens), visible through every transparent
  page and behind translucent cards in the booking wizard, patient portal, login and staff console.
  `components/InkBandVortex.tsx` embeds a luminous cream/amber variant inside the landing page's dark CTA band,
  mounted only while the band is near the viewport via `IntersectionObserver` so the top of the page keeps a single
  live WebGL field. Its `.vortex-ink-layer` is likewise centred (`58% 94% at 50% 50%` mask, opacity 0.5 / 0.36 mobile),
  and a soft radial scrim in `app/page.tsx` sits above the canvas (z-1) beneath the copy (z-2) so the headline stays
  crisp while the funnel glows through the band. Particle counts, strand segments and `STRAND_HZ` are tuned down from
  the authored defaults so the field holds 60 fps alongside the hero Earth, and it honours `prefers-reduced-motion` by
  rendering one held frame. Strict CSP is untouched (no external assets); if WebGL is unavailable the canvas stays
  transparent and the page is unaffected.
- **Copy & legibility rules** — interface copy follows the "published product" standard: plain language on
  patient-facing surfaces (no internal jargon, acronyms or raw state names — refund states are shown as "In finance
  review", "Sent to payment partner", etc.), real sourced numbers only (see `docs/RESEARCH.md`; no fabricated metrics
  or traffic claims), synthetic demo data labelled as such, and RFC-style "technical" strings kept only where the
  E2E/API contract requires them (e.g. the hero HUD, audit action names, `head ` chain label). Hairline rules
  (`.hairline`), focus-visible outlines and restrained chips replace decorative noise; no private tokens, emails or
  personal data are rendered in public pages.
- **Compatibility** — every route, label, placeholder, button text and API response contract is unchanged; the
  30 unit, 138 API and 15 UI checks pass unmodified after the refresh.

## 7. Verification (in-repo)

| Suite | Command | Scope |
|---|---|---|
| Unit / domain | `npm test` (30 tests) | Pricing invariants over every bookable combination; refund FSM; audit chain tamper/reorder; password hashing, session signing/expiry, `sameOrigin`, token generators; rate-limit windows/reset/indexes; DB integration on a throwaway SQLite file (seed balance, idempotency replay/conflict/TTL, reject→re-upload→verify, refund cap/fail/settle, CAS stage, messages, privacy, erasure + whole-DB identifier scan, atomic audit writes, trigger + tamper detection, literal wildcard search) |
| API contract | `node qa/api.test.mjs` against `npm run start` on a fresh DB, or `npm run verify:api` on an isolated port 3100 + temp DB (138 checks) | Every handler, RBAC, tenant isolation, idempotency, 64 KB body cap, reject flow, messages, privacy, failed refund reversal, audit chain, export/token redaction, CSRF/`Sec-Fetch-Site`, rate limits + `Retry-After`, headers, erasure, `no-store` auth responses |
| Browser E2E | `node qa/e2e.mjs` (Playwright + system Chrome, 15 UI assertions) | Landing, booking, patient message/upload/privacy, staff reject/reply/note/refund, patient re-upload, finance failed payout, audit chain banner, admin, partner tenant, mobile 390 px overflow checks; screenshots in `qa/` |

The E2E run reports exactly two console errors, both intentional refusal paths: an invalid patient token → 404 and a
coordinator opening the finance-only audit log → 403.
