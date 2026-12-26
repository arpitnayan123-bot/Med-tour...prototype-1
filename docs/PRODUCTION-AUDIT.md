# Nexura — production-readiness audit

Audit date: **26 December 2026** · Scope: the Next.js app in this repository (public site, pricing/care modules,
booking API, patient portal, staff console, SQLite data layer, deployment configuration).

Method: manual review of every route handler, `lib/security.ts`, `lib/auth.ts`, `lib/http.ts`, `lib/db.ts`,
`next.config.ts`, page guards and scripts, plus automated verification (`npm run typecheck`, `npm test`,
`npm run build`, `npm run verify:api`, `qa/e2e.mjs`, `qa/hero-matrix.mjs`) and a live bootstrap-script run.

## Verdict

The application has strong engineering controls for a single-node pilot: server-side authorisation, tenant
isolation, atomic money movements, double-entry ledger, append-only tables and a SHA-256 audit chain.

This pass closed the **production-mode blockers** that existed in code (public fallback session secret, always-on
demo accounts/data, no way to bootstrap a clean database, private pages cacheable/indexable). What remains before
any real patient, clinician or payment can touch the system is **external to the codebase**: integrations,
infrastructure and legal/clinical governance (§4). Those must not be fabricated in code.

## 1. Fixed in this pass

| # | Finding | Severity | Fix | Verified by |
|---|---|---|---|---|
| 1 | `sessionSecret()` silently fell back to a hard-coded demo secret in production builds, allowing session forgery by anyone reading the repo | **Critical** | `lib/security.ts`: in `NODE_ENV=production` a missing, <32-character, placeholder or demo `SESSION_SECRET` throws; `.env.example` documents it; `qa/verify.mjs` generates a per-run secret | `tests/production.test.ts`; `verify:api` |
| 2 | Demo accounts (shared password printed on `/staff/login`) and seeded demo cases were always active, including production | **Critical** | `isDemoMode()` (dev/test default on, production default off, `NEXURA_DEMO_MODE` override). Seeding in `getDb()` gated by demo mode; login route rejects demo emails when off (still timing-equalised); `/staff/login` split into server page + client form that hides demo panel; `/case` lookup hides demo tip; `robots: noindex` | `tests/production.test.ts`; `verify:api` (demo-on); `e2e.mjs` |
| 3 | Without seeded demo data, the database had no organisation, so bookings failed on a foreign key and there was no way to create a first admin | **High** | `createAdmin()` + `scripts/create-admin.ts` (`npm run admin:create`) create primary org, scrypt-hashed admin and an `admin.created` audit row; booking organisation resolved from the database (`bookingOrgId()`), and `POST /api/bookings` returns explicit `503 not_configured` until bootstrapped | `tests/production.test.ts`; live script run (DB + generated password) |
| 4 | Session cookie lacked `__Host-` prefix in production; cookie attributes duplicated across login/logout | **Medium** | `sessionCookieName()` → `__Host-nexura_session` in production; shared `sessionCookieOptions()` (`HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`) | `verify:api` check on `Set-Cookie` |
| 5 | Private pages and APIs lacked explicit `Cache-Control: no-store` / `X-Robots-Tag: noindex` at the HTTP layer; `/case` token in URL could travel in `Referer`; CSP lacked `upgrade-insecure-requests` | **Medium** | `next.config.ts` route headers for `/staff*`, `/case*`, `/api/*`; `/case` sets `Referrer-Policy: no-referrer`; production CSP adds `upgrade-insecure-requests`; `/case` + `/staff/login` metadata `noindex`; `/staff/login` and `/case` made dynamic so demo-mode gating is runtime, not build-time | `verify:api` header checks |
| 6 | No CI pipeline | **Medium** | `.github/workflows/ci.yml`: Node 24, `npm ci`, typecheck, unit tests, build, isolated API suite; `engines.node >= 22.13.0` | Workflow file; same commands run locally |
| 7 | Stale README, env example and docs (old landing copy, wrong test counts, nonexistent folder name) | **Low** | README, `.env.example`, `docs/BRIEF-IMPLEMENTATION.md` updated; this audit added | Review |

## 2. Controls reviewed and confirmed present

- **AuthN/AuthZ** — scrypt hashes with per-user salt; dummy-hash timing equaliser; IP + account login limits; 12 h
  HMAC-signed sessions with server-side revocation; capability map enforced in route handlers (not just UI);
  tenant `org_id` always from the session; cross-tenant returns 404; admin-only erasure.
- **CSRF & input** — same-origin + `Sec-Fetch-Site` + JSON content-type on mutations; 64 KB streaming body cap; Zod
  schemas on every mutating route; parameterised SQL; escaped LIKE wildcards; clamped numeric params; generic 500s.
- **Abuse controls** — atomic SQLite fixed-window rate limits with `Retry-After` on login, bookings, quotes, patient
  token lookups/messages/uploads, privacy requests and staff actions.
- **Data integrity** — server-side price recomputation; `BEGIN IMMEDIATE` transactions wrapping balance checks,
  rows, ledger postings, timeline events and audit rows; refund FSM incl. failed-payout reversal; idempotent
  bookings; compare-and-set stage advance; append-only triggers on `audit_log`, `case_events`, `ledger_entries`;
  per-organisation SHA-256 audit chain verified live and by `/api/health` (503 when degraded).
- **Privacy** — 192-bit portal token compared in constant time; exports/bundles redact the token for non-writers;
  erasure removes identifiers, notes and messages, rotates the token and keeps the ledger/audit under the case ref;
  tests scan every table for leftovers.
- **Headers** — strict self-only CSP with `frame-ancestors 'none'`, `object-src 'none'`, HSTS, COOP, CORP,
  `X-Permitted-Cross-Domain-Policies: none`, `nosniff`, permissions policy, no `X-Powered-By`, `no-store` JSON.
- **Content governance (A–N brief)** — 0 of 39 pricing cells published; missing values render “Request a verified
  quote”; no competitor reference prices in the bundle; approval workflow, rules and verification register shown;
  care pathways marked `pilot_build`/`gated`; no outcome, savings, accreditation or testimonial claims.

## 3. Residual technical risks (accepted / to address with infrastructure)

| Risk | Impact | Required action |
|---|---|---|
| SQLite single file / single writer | Vertical ceiling; no built-in PITR; incompatible with ephemeral serverless filesystems | Move to managed Postgres with RLS and PITR before real volume; until then run one instance on a persistent volume with scheduled backups (including WAL) and restore drills |
| Audit chain anchored in the same database | A DB superuser could rewrite all rows and recompute hashes | Anchor the head externally (append-only object storage, KMS signing, or a transparency service) |
| Rate limits stored per database / single node | Multi-instance deployments multiply effective limits | Shared limiter (e.g. Redis) when scaling horizontally |
| `X-Forwarded-For` trusted as client IP | Spoofable if the app is exposed without a header-sanitising proxy | Deploy behind Vercel/ALB/Cloudflare or equivalent that overwrites forwarding headers |
| No MFA/SSO, password reset or session listing | Staff account takeover risk; manual credential operations | Add SSO/MFA (IdP) and session management before real PHI access |
| No structured logging, metrics or alerting | Slow detection of attacks/outages | Platform logs + `/api/health` probes + alerts on 5xx, health degradation, login-failure spikes |
| Application-level encryption absent | Data at rest relies on volume encryption (SQLite file) | Enable disk/volume encryption and encrypted backups; evaluate field-level encryption for identifiers |
| Demo mode left on with a real database | Public demo credentials would grant access to real cases | Never set `NEXURA_DEMO_MODE=true` on databases holding real data; demo seeding is disabled in production by default |
| No request-level audit for read endpoints except case views | Some staff reads not traced | Add audit events if investigations require it |
| `next.config.ts` CSP needs `'unsafe-inline'` for scripts/styles | Weaker XSS defence than nonce-based CSP | Adopt nonce-based CSP via middleware/proxy when convenient |

## 4. External / non-code gates before any real patient or real money

1. **Corporate & regulatory**: legal entity, licenses/registrations for each corridor and service, healthcare
   facilitator/TPA classification per jurisdiction, insurance, contracts with each hospital/partner, data-processing
   agreements, named data protection officer and grievance officer, published privacy notice/terms/refund policy.
2. **Clinical governance**: named medical director and licensed clinicians; credential verification workflow for
   every doctor; written clinical protocols; fit-to-fly sign-off policy; complication cover only via licensed
   insurer/TPA; incident, escalation and emergency pathways; one validated chronic condition before chronic care
   goes live; partner verification before child/mental-health pathways.
3. **Pricing & claims**: real source documents for each of the 39 pricing cells with owner approval, review date and
   publication approval; verified partner criteria; outcomes measured with a validated instrument before reporting;
   claims register with owners and evidence.
4. **Payments**: licensed payment partner (PA/PA-CB or equivalent) integration with webhooks, reconciliation,
   refund/payout statuses, idempotent outbound calls and real ledger audits, replacing the simulated hold/refund
   flow.
5. **Clinical documents & communications**: object storage with malware scanning, OCR/translation with human
   approval, email/WhatsApp Business providers with consent and delivery tracking, retention & deletion automation.
6. **Security & privacy assurance**: independent VAPT, DPIA, threat model review, accessibility audit (WCAG 2.2 AA),
   external audit-chain anchoring, incident response plan, staff training, backup/DR restore test, subprocessor
   register.
7. **Operations**: on-call process, monitoring/alerting, support SLAs, escalation contacts, data-subject request
   procedures, breach notification playbook.

## 5. Production deployment checklist

- [ ] `SESSION_SECRET` set (≥ 32 random characters, unique per environment); server starts without session errors.
- [ ] `NEXURA_DEMO_MODE=false`; `/staff/login` shows no demo panel; demo emails (`*@nexura.health`,
      `partner@demo-clinic.health`) are rejected even if an old database contains them.
- [ ] `NEXURA_DB_PATH` points at a persistent volume (or Postgres migration completed); backups scheduled & restore
      tested.
- [ ] HTTPS terminated by the platform/proxy; HSTS and `__Host-` cookies working; `X-Forwarded-For` overwritten by
      the proxy.
- [ ] `npm run admin:create` executed once; strong password stored in a password manager; CLI access restricted.
- [ ] `GET /api/health` → `200`, `status: "ok"`, schema v3; external uptime check configured on it.
- [ ] CI green on `main`; branch protection enabled.
- [ ] `/staff/login` response carries `Cache-Control: no-store`, `X-Robots-Tag: noindex`; `/case/*` carries
      `Referrer-Policy: no-referrer`.
- [ ] Pricing page still shows 0 published prices until verified sources are approved; care pages still show their
      pilot/gated status.
- [ ] External gates in §4 tracked with owners and evidence; none assumed satisfied.

### Serverless / Vercel note

The current SQLite data layer is not durable on ephemeral serverless filesystems. A public **synthetic demo**
deployment can run with `NEXURA_DEMO_MODE=true` (demo credentials are public by design) and expect data to reset;
real use requires a persistent volume (single instance) or the Postgres migration plus the external gates above.

## 6. Verification run (26 Dec 2026)

| Check | Result |
|---|---|
| `npm run typecheck` | clean |
| `npm test` | **51 / 51** unit, domain, DB, security and production-mode tests (new `tests/production.test.ts`: demo-mode default, secret fail-fast, `__Host-` cookies, empty-DB seeding, booking refusal, `createAdmin`, booking ownership, audit chain) |
| `npm run build` | clean; `/`, `/pricing`, `/care` static, `/staff/login`, `/case`, `/staff/*` dynamic |
| `npm run verify:api` | **147 / 147** checks on an isolated production-mode server (adds `__Host-` cookie attributes, CSP `upgrade-insecure-requests`, login-page/private headers, `/case` no-referrer, demo-mode login page) |
| `NEXURA_BASE=http://localhost:3005 node qa/e2e.mjs` | **48 / 48** browser checks, zero layout notes; expected negative-path console 404/403 only |
| `BASE=http://localhost:3005 LABEL=after node qa/hero-matrix.mjs` | **15 / 15** viewport/reduced-motion runs, no overflow/overlap |
| `npm run admin:create` (temp DB, `NODE_ENV=production`) | created admin + org, booking org resolved, health `ok`, generated password printed once |
