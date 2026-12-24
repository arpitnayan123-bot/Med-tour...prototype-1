# Nexura OS — working prototype

An investor- and peer-facing prototype of the **Nexura OS v2.0** blueprint (466-page edition, 22 Dec 2026):
an operating system for trusted medical travel into India. It implements the blueprint's recommended
**22-screen / 5-slice pilot** end to end — public site, live patient booking with a server-verified quote,
a private patient case file, and a role-aware staff console with an auditable money rail.

> Status: **PROTOTYPE · synthetic data only · no real payments · not a medical provider.**
> The blueprint itself remains `PROPOSED · NOT APPROVED · NOT IMPLEMENTED`. This app does not change that.

---

## Run it

```bash
cd nexura_app
npm install
npm run build && npm start        # http://localhost:3000  (production build, port 3000)
# or: npm run dev
```

Requirements: Node 22.5+ (uses the built-in `node:sqlite`; developed on Node 26). No database server, no API keys.

The SQLite database is created and seeded automatically at `data/nexura.db` on first request.
Delete that file (and `data/nexura.db-*`) to reset to the seed state.

```bash
rm -f data/nexura.db data/nexura.db-*   # reset seed data
```

### Tests

```bash
npm test                         # 30 unit / domain / DB / security tests (no server needed; temp SQLite file)
npm run typecheck                # tsc --noEmit
npm run verify                   # one command: typecheck + unit + build + 138 API checks on an isolated server/DB
npm run verify:api               # isolated API contract only (port 3100, throwaway DB; needs a build)
npm run build && npm start       # serve the normal demo on :3000
rm -f data/nexura.db data/nexura.db-*   # fresh DB for the browser run, restart the server, then:
node qa/e2e.mjs                  # Playwright + system Chrome: 15 UI checks + screenshots in qa/
```

Architecture, data model, invariants, API surface and the 22-screen coverage map: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

### Demo accounts (staff console at `/staff/login`)

| Role | Email | Password | Can do |
|---|---|---|---|
| Admin | `admin@nexura.health` | `NexuraDemo#2026` | Everything, incl. audit log, export, erasure |
| Coordinator | `ops@nexura.health` | `NexuraDemo#2026` | Cases, verify/reject documents, patient messages, notes, stage advance, refund requests |
| Finance | `finance@nexura.health` | `NexuraDemo#2026` | Ledger, refund approvals, audit log |
| Other tenant | `partner@demo-clinic.health` | `NexuraDemo#2026` | Sees **only** its own single case — proves tenant isolation |

One-click buttons on the login page fill each account.

---

## What to look at (demo script, ~6 minutes)

1. **Landing page** `/` — live WebGL satellite Earth (Terra Dusk: NASA Blue/Black Marble imagery, low sun, city
   lights, drifting clouds, drag-to-spin, hover orbit) with a truthful posture HUD, a centred ambient vortex field
   behind every screen and a centred luminous tornado in the dark CTA band (with a soft radial scrim for legibility),
   interactive 7-stage journey rail, five-part platform map, live example quote from the real quote engine, corridor
   explorer, trust controls, evidence.
2. **Plan my care** `/book` — pick corridor → procedure → hospital → travel tier & companions → the itemised quote is
   recomputed by `POST /api/quote` before you can continue → patient details + consent → case created
   (`POST /api/bookings`, price recomputed server-side) → redirected to your private case link.
3. **Patient case file** `/case/<ref>?token=…` — stage rail, "what happens now", document upload (metadata only),
   **message your coordinator** (two-way human thread), payments & refund status, quote breakdown, visa checklist,
   consent record, **privacy rights** ("Request erasure" / "Withdraw consent"), append-only timeline.
4. **Staff console** `/staff` — login as **Coordinator**: dashboard (KPIs, pipeline, G1 gate progress, documents queue),
   Cases, open the new case → **reject** an uploaded document with a patient-readable reason (the patient sees it and
   can re-upload), verify another, **reply to the patient**, add an internal note, advance the stage, **request a refund**.
   Reload the patient tab: the reply and the rejection reason appear; "Upload a new copy" clears the rejection.
5. Login as **Finance** (sign out first): Finance & ledger → move the refund along
   `requested → finance_review → approved → psp_submitted`; at `psp_submitted` choose **Settle payout** or
   **Mark payout failed** (enter a reason → the payable is reversed, the hold becomes refundable again, the ledger
   stays balanced). Audit log → live **hash-chain verification** banner and per-row hash.
   Coordinator trying the audit log gets a 403.
6. Login as **Admin**: sees the same case plus **Process erasure request**; erasure replaces identifiers, deletes
   notes and messages, rotates the portal token, keeps the ledger and audit trail.
7. Login as **Other tenant**: only one case exists. Try `/staff/cases/NX-2612-001` → 404.
8. Probe `/api/health`: schema version, ledger balance, audit-chain verdict, aggregate counts only (no patient data).

---

## Stack

| Layer | Choice | Why |
|---|---|---|
| App | Next.js 16 (App Router) · React 19 · TypeScript | One codebase for UI + API route handlers; server components keep secrets server-side |
| Styling | Tailwind CSS v4, Manrope / Instrument Serif / JetBrains Mono | Warm editorial "paper & ink" system: cream surfaces, CSS-only grain texture, terracotta/ochre accents, serif display type, transform-only 60fps motion; no UI kit bloat |
| 3D | Raw WebGL1 shader (Terra Dusk) + three.js (Tornado/Vortex) | One full-frame shader for satellite Earth (day/night maps, relief, cloud shadows, ocean glint, atmosphere, stars; maps vendored under `public/globe/`) and a transparent WebGL particle tornado mounted as a page-wide backdrop and in the dark CTA band; no CDN, CSP stays self-only |
| Data | `node:sqlite` (SQLite, WAL, foreign keys) | Zero-setup, file-backed prototype database; schema is portable to Postgres |
| Auth | Own scrypt + HMAC sessions | Shows the mechanics (no third-party dependency); production swaps to managed auth/MFA |
| Validation | Zod | Every API body validated; errors returned with field paths |

```
app/
  page.tsx                    landing (server component)
  book/page.tsx               booking wizard host
  case/page.tsx               private-link lookup
  case/[ref]/page.tsx         patient case file (server component, token-gated)
  staff/login/page.tsx        staff sign-in
  staff/(console)/            layout guard + overview, cases, cases/[ref], finance, audit
  error.tsx · not-found.tsx   route-level error boundary and 404
  api/quote                   POST  price a configuration
  api/bookings                POST  create case (server-side price, consent, Idempotency-Key)
  api/health                  GET   aggregate ledger + audit-chain readiness (503 when degraded)
  api/patient/[ref]           GET / POST  patient view & metadata upload (token-gated)
  api/patient/[ref]/messages  POST  patient → care-team message
  api/patient/[ref]/privacy   POST  erasure / consent-withdrawal request
  api/auth/login|logout       POST  session issue / revoke
  api/staff/overview|cases|finance|audit
  api/staff/cases/[ref]       GET bundle (+ capabilities, refundable) · /actions POST · /export GET
  api/staff/cases/[ref]/messages  GET / POST  care-team thread
  api/staff/documents/[id]/verify | reject
  api/staff/refunds/[id]/transition   POST  FSM incl. {outcome:"failed", reason}
components/                   HeroGlobe (HUD wrapper), TerraDusk (WebGL Earth), Tornado (three.js vortex), VortexBackdrop, AmbientVortex,
                              InkBandVortex, JourneyRail, SystemMap, BookingWizard, PatientDocs, CaseThread,
                              PatientPrivacy, staff/* (CaseDetailClient, FinanceClient, AuditClient, …)
lib/
  catalog.ts                  corridors, procedures, hospitals, visa rule packs, stages
  pricing.ts                  pure quote engine (shared by client preview and server truth)
  refunds.ts                  pure refund state machine (incl. failed branch)
  audit-chain.ts              SHA-256 hash chain (compute + verify + first broken row)
  db.ts                       schema v3, migrations, triggers, seed, queries, domain mutations
  security.ts                 scrypt, HMAC session cookie, origin checks, sha256, IP helper
  auth.ts / http.ts           session lookup, capability map, API guards
tests/                        node:test suites (pricing, refunds, audit chain, db integration) + TS resolve hook
qa/api.test.mjs               API contract checks (run against a live server on a fresh DB)
qa/verify.mjs                 isolated harness: spawns a temp-DB server on :3100 and runs the API contract
qa/readonly-proxy.mjs         read-only preview proxy (:3101) for public tunnels — GET/HEAD + POST /api/quote only
qa/e2e.mjs                    Playwright (system Chrome) script: screenshots, UI assertions, overflow sweep
qa/*.png                      screenshots produced by the script
docs/ARCHITECTURE.md          trust boundaries, ERD, invariants, API surface, 22-screen coverage, limitations
docs/RESEARCH.md              source-verified market/regulatory notes
```

---

## Blueprint traceability

The prototype follows the v2.0 pilot pack (Parts XIX–XXII of the master PDF):

| Blueprint | In this prototype |
|---|---|
| **22-screen pilot · 5 slices · ~24 tables** | 5 vertical slices implemented; 16 tables (13 domain + 3 operational); 25 API handlers across 19 route files; full map in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) |
| **S1 Case hub** | `cases`, `case_events`, `documents`, `notes`, `messages`, `consents`; patient portal + staff case workspace; CAS stage advance; reject-with-reason document loop |
| **S2 Quote engine** | `lib/pricing.ts`; 10% platform fee on tariff; 10% hospital commission disclosed, not added; FX reserve capped at 1.5%; travel at cost + 6% |
| **S3 Money rail** | `payments`, `refunds`, `ledger_entries` (double-entry, balanced); refund FSM incl. `failed` payout with payable reversal; finance console; licensed PA/PA-CB is labelled sandbox |
| **S4 Comms & docs** | Upload metadata, human verify/reject with reason, two-way human messaging, consent record, JSON export, portal-raised erasure / consent withdrawal, admin erasure, hash-chained audit |
| **S5 Corridor ops** | 6 corridors, e-Medical rule pack v2 (1 year, multiple entry, M-1 to M-4), travel tiers, dashboard, tenant-scoped audit log with live chain verification |
| **7-stage journey · G0–G3** | Patient stage rail + staff stage rail; G1 progress card on dashboard; "stop rule" kept out of scope (pilot ops, not software) |
| **Part XX · DPDP** | Consent v2.0-demo recorded per case; export JSON; erasure replaces identifiers, deletes notes + messages, rotates the portal token and keeps the pseudo-legal ledger; red lines in footer/landing |
| **Red lines** | No clinical advice, no visa guarantee, no fund pooling, no real patient data, no deferred features (NHCX, insurer portal, multi-currency wallet) |

### Tables (16, schema v3)

Domain (13): `orgs`, `users`, `sessions`, `cases`, `case_events`, `documents`, `messages`, `notes`, `payments`,
`refunds`, `consents`, `audit_log`, `ledger_entries`. Operational (3): `idempotency_keys`, `rate_limits`,
`schema_migrations`. Forward-only migrations run at startup (`SCHEMA_VERSION = 3`) and are mirrored in the ERD and
invariant tables in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## Engineering & security controls actually implemented

- **Tenant isolation.** The organisation always comes from the signed session, never the request body. Every staff
  query filters by `org_id`; another tenant's case/refund/export returns **404**, so existence is not confirmed.
- **Sessions.** Password hashes use `scrypt` with per-user salt; sessions are HMAC-SHA256-signed cookies,
  `httpOnly`, `SameSite=Strict`, `Secure` in production, 12-hour TTL, server-side revocation on logout, expired
  session sweep on creation. Unknown emails are verified against a pre-computed dummy hash so response time cannot
  be used to enumerate accounts. Login/logout responses are `cache-control: no-store`.
- **CSRF & method hygiene.** Mutations require a same-origin `Origin` (or `Referer`; `Sec-Fetch-Site: same-site`
  and `cross-site` are both refused) and `application/json`; cross-origin → 403, form posts → 415. `next.config.ts`
  sets a strict Content-Security-Policy (self-only scripts/connect/img, `frame-ancestors 'none'`, `object-src 'none'`),
  frame deny, nosniff, referrer policy, permissions policy, COOP, CORP (`same-origin`), HSTS and
  `X-Permitted-Cross-Domain-Policies: none`. Every API response is `cache-control: no-store`; JSON bodies are capped
  at 64 KB before parsing; 500s log server-side and return a generic message instead of internal details. `robots.txt`
  keeps the staff console, patient portal and API out of search indexes.
- **Authorisation.** Capability map per role (`lib/auth.ts`): coordinators cannot approve refunds or read the audit
  log; finance cannot verify/reject documents or send patient messages; only admins can erase. Enforced server-side on
  every route, and the case API returns the caller's capabilities so the UI renders only permitted actions.
- **Abuse limits.** Per-IP and per-account rate limits stored in SQLite: login (12/10 min IP, 6/10 min account),
  bookings (8/10 min), quote (60/min), patient token lookups (40/min), uploads (20/10 min), patient messages
  (20/10 min), privacy requests (5/h), staff actions. Counters update inside an IMMEDIATE transaction (no check-then-
  update race), expired buckets are pruned periodically, and every 429 carries a `Retry-After` header.
- **Append-only and tamper-evident.** SQL triggers abort `UPDATE`/`DELETE` on `audit_log`, `case_events` and
  `ledger_entries`. Every audit row also stores the previous row's SHA-256 hash and its own, per organisation; the
  audit console recomputes the chain live and reports the first broken row (or the verified head). `/api/health`
  returns 503 if the ledger is unbalanced or the chain is broken.
- **Money invariants.** Price is recomputed server-side on booking; refund amount cannot exceed the refundable
  balance (checked inside one `BEGIN IMMEDIATE` transaction with the row insert and ledger posting); refund
  transitions follow one legal order and may end in `failed` only from `psp_submitted`, which posts a reversing
  entry (Dr `refund_payable` / Cr `patient_hold_deposit`) and restores the refundable balance. Ledger debits
  equal credits. Every state change writes its timeline event and audit row inside the same SQLite transaction, so a
  mutation cannot commit without its trail entry.
- **Retries and concurrency.** `POST /api/bookings` honours an optional `Idempotency-Key` (same key + same body
  replays the original case with `Idempotent-Replayed: true`; changed body → 409); keys expire after 24 hours and a
  stale key is forgotten so a later retry behaves like a fresh request. Stage advance is compare-and-set on
  the current stage, so a stale tab gets `409 stale_stage` rather than overwriting a colleague. SQLite runs with WAL,
  a 5 s `busy_timeout`, and indexes on the hot bundle/queue/session/rate-limit paths.
- **Human communication only.** Patient ↔ care-team messaging is a plain private thread attached to the case; there
  is no automated or AI reply, and the UI states it is not for emergencies or clinical advice.
- **Privacy.** Patient case access needs the 192-bit random token (constant-time compare) as well as the reference;
  export, portal-raised erasure / consent withdrawal and admin erasure are real flows. Erasure removes identifiers,
  notes and messages, rotates the portal token (old link → 404) and retains ledger/audit under the case reference.
  By design, patient identifiers and free text never enter append-only tables: the booking audit actor is the
  anonymous case reference, and message/note timelines record only that something was sent or added (tests scan every
  table after erasure for leftovers). Case exports omit the live portal token, and read-only roles receive the case
  bundle without it.
- **Input validation.** Zod on every mutating API (length caps, enums, email, integers in range); search input is
  escaped so `%` and `_` match literally; numeric query parameters are range-clamped with safe fallbacks.
- **Resilience.** Route-level error boundaries (app and staff console) and loading skeletons; `no-store` error envelope
  with stable codes; database migrations tracked in `schema_migrations` (schema v3).

### Honest limitations (what is mocked or missing vs. production)

- **Payments are simulated.** No PSP/PA-CB integration; holds and settlements are labelled `demo`.
- **File uploads store metadata only** — no file bytes, no virus scan, no object storage.
- **SQLite, not Postgres.** Tenant isolation is enforced in the data-access layer; production target is Postgres
  Row-Level Security policies plus integration tests.
- **Audit hash chain is anchored in the same database.** It catches edits that bypass the append-only triggers, but
  an attacker who can rewrite the entire table and recompute all hashes is not stopped; production must anchor the
  head in an external append-only store or sign it with a managed KMS key.
- **Idempotency scope is the endpoint, not a client identity** (prototype has no API keys); production should scope
  keys per authenticated client and keep the 24 h TTL. The schema v3 migration backfills audit hashes once at startup
  and briefly drops/recreates the `audit_log` trigger inside its transaction; production should ship this as an
  offline migration.
- **Client IP for limits comes from `X-Forwarded-For`/`X-Real-IP`** and is trusted as-is; deploy behind a proxy that
  overwrites those headers (otherwise an attacker can rotate the header to dodge per-IP limits — per-account and
  per-actor limits still apply).
- **No MFA, no email/WhatsApp delivery, no OCR/translation providers, no NHCX.** The UI reflects blueprint rules
  (e.g. human review) without external integrations.
- **No real clinical workflow.** A registered practitioner/hospital owns all clinical decisions; nothing in the app
  gives medical advice.
- **Not production-hardened.** No independent VAPT, no DPDP notice/DPO onboarding, no data-residency infrastructure.
- **Staff \"Patient view\" link is a demo convenience.** Because this prototype has no separate staff-preview session, the
  case workspace can open the patient's private link (it holds the case token). Production should issue a short-lived,
  read-only preview session instead of revealing the patient's token.
- **Visa rules are a demonstration snapshot** of the November 2026 rationalised regime; production needs a dated,
  reviewed rule-pack operator.

---

## Verification

- `npm test` — 30 unit/domain/DB/security tests: pricing invariants across every corridor × procedure × hospital ×
  tier × companions combination; refund FSM; audit-chain tamper/reorder detection; session signing/tampering/expiry,
  scrypt verification, `sameOrigin`, constant-time compare, token generators; rate-limit window/reset/index checks;
  DB integration on a throwaway SQLite file (seed balance, idempotent replay + conflict + TTL expiry, reject →
  re-upload → verify, refund cap / failed payout reversal / settlement, CAS stage advance, messages, privacy request,
  erasure with a full-database identifier scan, atomic audit writes, triggers + tamper detection, literal wildcard search).
- `node qa/api.test.mjs` (or `npm run verify:api`, which spins up an isolated server on port 3100 with a temp DB) —
  138 API contract checks: quote, booking idempotency, 64 KB body cap, patient token auth, tenant isolation, RBAC,
  document verify + reject, two-way messages, privacy requests, refund FSM incl. failed payout and reversal, ledger
  balance, audit chain + hashes + non-numeric limit handling, export without live tokens, read-only bundle redaction,
  erasure (incl. token rotation and audit cleanliness), CSRF / `Sec-Fetch-Site`, rate limiting + `Retry-After`,
  security headers, health endpoint, session invalidation, `no-store` on login/logout.
- `node qa/e2e.mjs` — Playwright + system Chrome through the full patient and staff journeys (15 UI assertions,
  screenshots in `qa/`), failing on console/page errors, failed UI checks or horizontal overflow. It reports exactly
  two console errors, both intentional refusal paths: a bad patient token → 404 and a coordinator opening the
  finance-only audit log → 403. Mobile 390 px views (home, patient case, staff dashboard) show zero overflow.
- `/api/health` — ledger debits = credits and audit chain verified after the full API run.

---

## Where this goes next (pilot path, not a wish list)

1. Swap SQLite → Postgres + RLS migrations; move the audit-chain head to an external append-only store; add CI.
2. Replace simulated holds with the licensed PA/PA-CB sandbox, signed payout webhooks, payout-status reconciliation and idempotency across all money endpoints.
3. Add real object storage, malware scanning, OCR/translation providers with a mandatory human approval step.
4. Wire WhatsApp Business API + email templates behind the message queue.
5. Independent VAPT, DPDP notices, DPO and data-processing agreements before any real patient data.
6. Only after gate G3 passes: remaining 101 screens, insurer/NHCX adapters, second corridor operations.
