# Nexura — care coordination platform (pilot prototype + production hardening)

Nexura is a Next.js application for transparent, audited international care coordination: a public site with
governed pricing and care-pathway modules, a live quote and booking flow, a private patient case file, and a
role-aware staff console with tenant isolation, a double-entry ledger and a tamper-evident audit chain.

> **Status:** runs on synthetic data with simulated money movement. No real patients, payments, hospitals or
> clinical advice. Production-mode safeguards (session secret enforcement, demo-mode isolation, admin bootstrap,
> private-route headers) are implemented and tested; external integrations and legal/clinical gates that cannot be
> satisfied in code are listed in [`docs/PRODUCTION-AUDIT.md`](docs/PRODUCTION-AUDIT.md).

---

## Quick start

Requires **Node ≥ 22.13** (Node 24 LTS recommended; uses the built-in `node:sqlite`). No database server or API keys.

```bash
npm install
npm run dev          # http://localhost:3000 — development, demo mode ON by default
# or a production build:
npm run build
npm start            # http://localhost:3000
```

In development, demo mode is on and a placeholder signing secret is used, so the app runs with zero configuration.
For a **production build or `next start`**, set at least `SESSION_SECRET`; for local previews set:

```bash
# .env.local (gitignored)
SESSION_SECRET=<openssl rand -hex 32>
NEXURA_DEMO_MODE=true     # local demo console; omit/false for a real database
```

The SQLite database is created automatically at `data/nexura.db` (override with `NEXURA_DB_PATH`). To reset the
local demo, stop the server and delete `data/nexura.db*`.

### Demo accounts (`/staff/login`, demo mode only)

| Role | Email | Password | Can do |
|---|---|---|---|
| Admin | `admin@nexura.health` | `NexuraDemo#2026` | Everything, incl. audit log, export, erasure |
| Coordinator | `ops@nexura.health` | `NexuraDemo#2026` | Cases, document verify/reject, patient messages, notes, stage advance, refund requests |
| Finance | `finance@nexura.health` | `NexuraDemo#2026` | Ledger, refund approvals, audit log |
| Other tenant | `partner@demo-clinic.health` | `NexuraDemo#2026` | Sees **only** its own single case — proves tenant isolation |

Demo credentials are shown on the login page only when demo mode is active. In production builds demo mode is
**off** by default: no demo cases or shared-password users are seeded, seeded demo emails are rejected at login,
and the login page shows only the form.

### Bootstrapping a production database

```bash
# Creates the primary organisation if needed + an admin user + an `admin.created` audit event.
ADMIN_PASSWORD='a-long-unique-password' npm run admin:create -- \
  --email admin@yourclinic.com --name "Full Name" --org "Your Clinic"
```

Omit `ADMIN_PASSWORD` to generate a strong password printed once. Until an organisation exists, `POST /api/bookings`
returns `503 not_configured`.

### Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `SESSION_SECRET` | dev-only placeholder | HMAC key for staff session cookies. **Required in production:** ≥ 32 random chars, not a placeholder; otherwise session signing/verification fails fast. |
| `NEXURA_DEMO_MODE` | `true` in dev/test, `false` in production | `true` seeds demo cases/users and enables demo login helpers. Never enable on a database with real data. |
| `NEXURA_DB_PATH` | `./data/nexura.db` | SQLite file location. Use a persistent volume in production. |
| `ADMIN_EMAIL` / `ADMIN_NAME` / `ORG_NAME` / `ADMIN_PASSWORD` | — | Optional inputs for `npm run admin:create`. |

---

## What's in the app

| Route | What it does |
|---|---|
| `/` | Positioning (“One care file, all the way through.”), hero film, journey rail, care pathways preview, platform map, live example quote, pricing comparison preview, trust controls, evidence, FAQ |
| `/pricing` | 13 procedures × UK / Turkey / India comparison. **0 of 39 prices verified** — every cell shows “Request a verified quote” with candidate scope, 15 pricing rules, 8-step approval workflow, verification register |
| `/care` | Interactive care pathways: surgical & recovery (pilot build), recovery & fit-to-fly, chronic care, child development & mental health (gated). Care-first settings, principles, 5 expansion gates, 7 exception paths |
| `/book` | Quote → patient details + consent → server-recomputed price → private case link (`Idempotency-Key` supported) |
| `/case` · `/case/[ref]` | Private-link case file (reference + 192-bit token): stage rail, document metadata, human message thread, payments/refunds, consent, privacy rights, timeline |
| `/staff/login` · `/staff/*` | Staff console: overview, cases, case workspace (documents, notes, messages, stage advance, refunds, export, erasure), finance ledger, audit chain verification |
| `/api/*` | Quote, bookings, patient portal, auth, staff operations, health (`/api/health` returns 503 if ledger or audit chain is degraded) |

API surface, data model and invariants: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).
Brief A–N traceability: [`docs/BRIEF-IMPLEMENTATION.md`](docs/BRIEF-IMPLEMENTATION.md).
Production audit & go-live checklist: [`docs/PRODUCTION-AUDIT.md`](docs/PRODUCTION-AUDIT.md).

---

## Security controls

- **Auth & sessions:** scrypt password hashes, timing-equalised unknown-email checks, per-IP + per-account login rate
  limits, 12 h HMAC-signed `httpOnly` `SameSite=Strict` sessions (server-side revocation, `Secure` + `__Host-` cookie
  prefix in production), fail-fast secret validation.
- **Authorisation:** capability map enforced server-side on every staff route (coordinators cannot approve refunds
  or read audit; finance cannot verify documents or message patients; only admins can erase); every query scoped to
  the session's `org_id`; cross-tenant resources return 404.
- **CSRF / input:** same-origin + `Sec-Fetch-Site` checks, JSON-only mutations, 64 KB body cap, Zod validation on all
  mutating endpoints, parameterised SQL, literal LIKE search escaping, per-bucket rate limits with `Retry-After`.
- **Money & audit:** prices recomputed server-side; refund FSM incl. failed-payout reversal; double-entry ledger
  posted atomically with state changes; append-only triggers + per-organisation SHA-256 audit chain, verified live
  and by `/api/health`.
- **Privacy:** private case tokens compared in constant time; exports omit the live token; erasure removes
  identifiers, notes and messages, rotates the token and keeps the ledger/audit under the case reference; data
  entries keep patient identifiers out of append-only tables.
- **Headers & caching:** strict self-only CSP, `frame-ancestors 'none'`, HSTS, COOP/CORP, nosniff, permissions policy,
  no `X-Powered-By`; `no-store` on all APIs, `no-store` + `noindex` on staff/patient pages, `no-referrer` on `/case`.
- **Modes:** demo data and demo logins exist only when demo mode is on; production DB bootstrap is CLI-only.

---

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server on :3000 |
| `npm run build` / `npm start` | Production build / serve on :3000 |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Unit / domain / DB / security tests on throwaway SQLite files (no server needed) |
| `npm run verify:api` | Isolated production-mode server on :3100 + throwaway DB + API contract suite |
| `npm run verify` | typecheck + unit + build + API contract suite |
| `npm run admin:create` | Bootstrap primary org + admin on a production database |
| `npm run qa:e2e` | Playwright (system Chrome required) browser journey suite against a running server; `NEXURA_BASE` overrides the URL, screenshots land in `qa/` |
| `npm run qa:hero` | Hero film/layout matrix across viewports and reduced motion (`BASE`, `LABEL` env) |

CI (`.github/workflows/ci.yml`) runs typecheck, unit tests, build and the isolated API suite on every push/PR to
`main` with Node 24.

---

## Deployment notes

- Set `SESSION_SECRET` (≥ 32 random chars), `NEXURA_DEMO_MODE=false`, and a persistent `NEXURA_DB_PATH`; serve over
  HTTPS (Secure `__Host-` cookies and HSTS require it, though browsers accept them on `localhost`).
- On serverless platforms with an ephemeral filesystem (e.g. Vercel), the SQLite file does not survive deploys or
  scale across instances. For a **public synthetic demo**, keep `NEXURA_DEMO_MODE=true` (demo credentials are public
  by design) and expect data to reset; for real use, move to managed Postgres and the integrations listed in
  `docs/PRODUCTION-AUDIT.md`.
- After the first deploy, run `npm run admin:create`, then check `GET /api/health` returns `200` with `status: "ok"`.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Zod · `node:sqlite` (WAL, foreign keys) ·
raw WebGL + three.js hero · lucide-react icons · local font packages.
