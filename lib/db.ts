import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { CORRIDORS, DEFAULT_DOCUMENTS, STAGES, getCorridor, getHospital, getProcedure, type StageId, type TravelTier } from "./catalog";
import { computeQuote, type Quote, type QuoteInput } from "./pricing";
import { hashPassword, newId, newToken, safeEqual, securityConstants, isDemoMode } from "./security";
import { AUDIT_GENESIS, computeAuditHash, verifyAuditChain, type AuditChainRow } from "./audit-chain";
import { nextRefundStatus, REFUND_FLOW, type TransitionOutcome } from "./refunds";

type Row = Record<string, any>;

const globalForDb = globalThis as unknown as { __nexuraDb?: DatabaseSync };

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS orgs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES orgs(id),
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','ops','finance')),
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS cases (
  id TEXT PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  org_id TEXT NOT NULL REFERENCES orgs(id),
  patient_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  nationality TEXT NOT NULL DEFAULT '',
  corridor TEXT NOT NULL,
  departure_city TEXT NOT NULL DEFAULT '',
  procedure_id TEXT NOT NULL,
  hospital_id TEXT NOT NULL,
  hospital_name TEXT NOT NULL,
  travel_tier TEXT NOT NULL DEFAULT 'essential',
  companions INTEGER NOT NULL DEFAULT 0,
  stage TEXT NOT NULL DEFAULT 'enquiry',
  priority TEXT NOT NULL DEFAULT 'normal',
  coordinator TEXT NOT NULL DEFAULT 'Priya Nair',
  tariff_usd REAL NOT NULL DEFAULT 0,
  platform_fee_usd REAL NOT NULL DEFAULT 0,
  travel_usd REAL NOT NULL DEFAULT 0,
  visa_usd REAL NOT NULL DEFAULT 0,
  fx_usd REAL NOT NULL DEFAULT 0,
  total_usd REAL NOT NULL DEFAULT 0,
  commission_usd REAL NOT NULL DEFAULT 0,
  contribution_usd REAL NOT NULL DEFAULT 0,
  access_token TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_cases_org ON cases(org_id);
CREATE TABLE IF NOT EXISTS case_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id TEXT NOT NULL REFERENCES cases(id),
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  actor TEXT NOT NULL DEFAULT 'system',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_case ON case_events(case_id);
CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id TEXT NOT NULL REFERENCES cases(id),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','uploaded','verified','rejected')),
  required INTEGER NOT NULL DEFAULT 1,
  uploaded_at TEXT,
  verified_at TEXT,
  verified_by TEXT,
  rejection_reason TEXT
);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id TEXT NOT NULL REFERENCES cases(id),
  sender_role TEXT NOT NULL CHECK (sender_role IN ('patient','care_team')),
  sender_name TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_messages_case ON messages(case_id, id);
CREATE TABLE IF NOT EXISTS idempotency_keys (
  key TEXT PRIMARY KEY,
  scope TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  status INTEGER NOT NULL,
  response_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id TEXT NOT NULL REFERENCES cases(id),
  author TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id TEXT NOT NULL REFERENCES cases(id),
  kind TEXT NOT NULL,
  provider TEXT NOT NULL,
  amount_usd REAL NOT NULL,
  status TEXT NOT NULL,
  reference TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS refunds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id TEXT NOT NULL REFERENCES cases(id),
  amount_usd REAL NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('requested','finance_review','approved','psp_submitted','settled','failed')),
  requested_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  failure_reason TEXT
);
CREATE TABLE IF NOT EXISTS consents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id TEXT NOT NULL REFERENCES cases(id),
  version TEXT NOT NULL,
  purposes TEXT NOT NULL,
  granted_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  org_id TEXT NOT NULL,
  actor_id TEXT,
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  meta TEXT NOT NULL DEFAULT '{}',
  ip TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  prev_hash TEXT NOT NULL DEFAULT '',
  hash TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_audit_org ON audit_log(org_id, id DESC);
CREATE TABLE IF NOT EXISTS rate_limits (
  bucket TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ledger_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id TEXT NOT NULL REFERENCES cases(id),
  ref TEXT NOT NULL,
  kind TEXT NOT NULL,
  account TEXT NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('debit','credit')),
  amount_usd REAL NOT NULL CHECK (amount_usd >= 0),
  memo TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ledger_case ON ledger_entries(case_id);
CREATE INDEX IF NOT EXISTS idx_ledger_ref ON ledger_entries(ref);
-- Hot-path indexes for case bundles, queues, sessions and rate-limit sweeps.
CREATE INDEX IF NOT EXISTS idx_documents_case ON documents(case_id);
CREATE INDEX IF NOT EXISTS idx_refunds_case ON refunds(case_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_notes_case ON notes(case_id);
CREATE INDEX IF NOT EXISTS idx_payments_case ON payments(case_id);
CREATE INDEX IF NOT EXISTS idx_consents_case ON consents(case_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_rate_limits_reset ON rate_limits(reset_at);
CREATE INDEX IF NOT EXISTS idx_audit_org_action ON audit_log(org_id, action);

-- Append-only guarantees at the database layer.
CREATE TRIGGER IF NOT EXISTS audit_log_no_update BEFORE UPDATE ON audit_log
BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;
CREATE TRIGGER IF NOT EXISTS audit_log_no_delete BEFORE DELETE ON audit_log
BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;
CREATE TRIGGER IF NOT EXISTS case_events_no_update BEFORE UPDATE ON case_events
BEGIN SELECT RAISE(ABORT, 'case_events is append-only'); END;
CREATE TRIGGER IF NOT EXISTS case_events_no_delete BEFORE DELETE ON case_events
BEGIN SELECT RAISE(ABORT, 'case_events is append-only'); END;
CREATE TRIGGER IF NOT EXISTS ledger_no_update BEFORE UPDATE ON ledger_entries
BEGIN SELECT RAISE(ABORT, 'ledger_entries is append-only'); END;
CREATE TRIGGER IF NOT EXISTS ledger_no_delete BEFORE DELETE ON ledger_entries
BEGIN SELECT RAISE(ABORT, 'ledger_entries is append-only'); END;
`;

function daysAgo(n: number) {
  return new Date(Date.now() - n * 86400000).toISOString();
}

function makeRef(db: DatabaseSync, createdAt: string) {
  const d = new Date(createdAt);
  const yy = String(d.getUTCFullYear()).slice(2);
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const prefix = `NX-${yy}${mm}-`;
  const row = db.prepare("SELECT COUNT(*) AS n FROM cases WHERE ref LIKE ?").get(`${prefix}%`) as Row;
  return `${prefix}${String(Number(row.n) + 1).padStart(3, "0")}`;
}

type AuditActor = { id?: string | null; email: string };
type AuditStamp = { actor: AuditActor; ip?: string };
type CaseAuditStamp = AuditStamp & { orgId: string };

/** Raw chained insert — used by addAudit and by the seed (which runs before getDb() returns). */
function insertAuditRow(
  db: DatabaseSync,
  orgId: string,
  actor: AuditActor,
  action: string,
  entityType: string,
  entityId: string | null,
  meta: Record<string, unknown>,
  ip: string,
  at: string,
) {
  const prevRow = db.prepare("SELECT hash FROM audit_log WHERE org_id = ? ORDER BY id DESC LIMIT 1").get(orgId) as Row | undefined;
  const prevHash = prevRow && prevRow.hash ? String(prevRow.hash) : AUDIT_GENESIS;
  const metaJson = JSON.stringify(meta ?? {});
  const hash = computeAuditHash({
    prev_hash: prevHash, org_id: orgId, actor_id: actor.id ?? null, actor_email: actor.email,
    action, entity_type: entityType, entity_id: entityId, meta: metaJson, ip, created_at: at,
  });
  db.prepare(
    "INSERT INTO audit_log (org_id, actor_id, actor_email, action, entity_type, entity_id, meta, ip, created_at, prev_hash, hash) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
  ).run(orgId, actor.id ?? null, actor.email, action, entityType, entityId, metaJson, ip, at, prevHash, hash);
}

export function addAudit(
  orgId: string,
  actor: AuditActor,
  action: string,
  entityType: string,
  entityId: string | null,
  meta: Record<string, unknown> = {},
  ip = "",
) {
  insertAuditRow(getDb(), orgId, actor, action, entityType, entityId, meta, ip, new Date().toISOString());
}

/** Run `fn` inside an IMMEDIATE SQLite transaction so check-then-write is atomic. */
function tx<T>(db: DatabaseSync, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const out = fn();
    db.exec("COMMIT");
    return out;
  } catch (e) {
    try {
      db.exec("ROLLBACK");
    } catch {
      /* already rolled back */
    }
    throw e;
  }
}

function insertEvent(db: DatabaseSync, caseId: string, type: string, title: string, detail = "", actor = "system", at?: string) {
  db.prepare("INSERT INTO case_events (case_id, type, title, detail, actor, created_at) VALUES (?,?,?,?,?,?)").run(
    caseId,
    type,
    title,
    detail,
    actor,
    at ?? new Date().toISOString(),
  );
}

function addEvent(caseId: string, type: string, title: string, detail = "", actor = "system", at?: string) {
  insertEvent(getDb(), caseId, type, title, detail, actor, at);
}

function insertNote(db: DatabaseSync, caseId: string, author: string, body: string, at?: string) {
  db.prepare("INSERT INTO notes (case_id, author, body, created_at) VALUES (?,?,?,?)").run(caseId, author, body, at ?? new Date().toISOString());
}

function seedCase(
  db: DatabaseSync,
  opts: {
    ref: string;
    orgId: string;
    patientName: string;
    email: string;
    phone: string;
    nationality: string;
    corridorId: string;
    departureCity: string;
    procedureId: string;
    hospitalId: string;
    travelTier: TravelTier;
    companions: number;
    stage: StageId;
    createdDaysAgo: number;
    priority?: "normal" | "high";
    coordinator?: string;
    note?: string;
  },
) {
  const hospital = getHospital(opts.hospitalId)!;
  const quote = computeQuote({
    corridorId: opts.corridorId,
    procedureId: opts.procedureId,
    hospitalId: opts.hospitalId,
    travelTier: opts.travelTier,
    companions: opts.companions,
    departureCity: opts.departureCity,
  });
  const corridor = getCorridor(opts.corridorId)!;
  const created = daysAgo(opts.createdDaysAgo);
  const updated = daysAgo(Math.max(0, opts.createdDaysAgo - 1));
  const id = `case-${opts.ref.toLowerCase()}`;
  const token = newToken(24);
  db.prepare(
    `INSERT INTO cases (id, ref, org_id, patient_name, email, phone, nationality, corridor, departure_city, procedure_id, hospital_id, hospital_name,
      travel_tier, companions, stage, priority, coordinator, tariff_usd, platform_fee_usd, travel_usd, visa_usd, fx_usd, total_usd, commission_usd, contribution_usd,
      access_token, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  ).run(
    id, opts.ref, opts.orgId, opts.patientName, opts.email, opts.phone, opts.nationality, corridor.name, opts.departureCity,
    opts.procedureId, opts.hospitalId, hospital.name, opts.travelTier, opts.companions, opts.stage, opts.priority ?? "normal",
    opts.coordinator ?? "Priya Nair", quote.tariffUsd, quote.platformFeeUsd, quote.travelTotalUsd, quote.visaUsd, quote.fxReserveUsd,
    quote.totalUsd, quote.commissionUsd, quote.contributionUsd, token, created, updated,
  );

  // Documents start pending; uploaded/verified depends on stage position.
  const stageIndex = STAGES.findIndex((s) => s.id === opts.stage);
  DEFAULT_DOCUMENTS.forEach((doc, i) => {
    let status = "pending";
    let uploadedAt: string | null = null;
    let verifiedAt: string | null = null;
    let verifiedBy: string | null = null;
    if (stageIndex >= 2 && i < 3) {
      status = "uploaded";
      uploadedAt = daysAgo(Math.max(0, opts.createdDaysAgo - 1));
    }
    if (stageIndex >= 3) {
      status = "verified";
      uploadedAt = daysAgo(Math.max(0, opts.createdDaysAgo - 1));
      verifiedAt = daysAgo(Math.max(0, opts.createdDaysAgo - 2));
      verifiedBy = "Priya Nair";
    } else if (stageIndex >= 2 && i < 2) {
      status = "verified";
      verifiedAt = daysAgo(Math.max(0, opts.createdDaysAgo - 2));
      verifiedBy = "Priya Nair";
    }
    db.prepare(
      "INSERT INTO documents (case_id, name, category, status, required, uploaded_at, verified_at, verified_by) VALUES (?,?,?,?,?,?,?,?)",
    ).run(id, doc.name, doc.category, status, doc.required ? 1 : 0, uploadedAt, verifiedAt, verifiedBy);
  });

  // Seeding writes through `db` directly (getDb() has not returned yet, so never call it from seed()).
  insertEvent(db, id, "case_created", "Care request received", `Enquiry created for ${corridor.name} · ${quote.procedureShort}`, "Patient", created);
  insertEvent(db, id, "quote_shared", "Itemised quote issued", `$${quote.totalUsd.toLocaleString()} · platform fee $${quote.platformFeeUsd.toFixed(0)} · currency reserve capped at ${corridor.fxCapPct}%`, "Nexura", daysAgo(Math.max(0, opts.createdDaysAgo - 0.2)));
  if (stageIndex >= 2) insertEvent(db, id, "documents_requested", "Medical reports requested", "Hospital second-opinion team is reviewing the uploaded reports.", "Priya Nair", daysAgo(Math.max(0, opts.createdDaysAgo - 1)));
  if (stageIndex >= 3) insertEvent(db, id, "visa_filed", "Visa & travel plan started", `${corridor.visa.type} · ${opts.departureCity} to ${hospital.city}`, "Priya Nair", daysAgo(Math.max(0, opts.createdDaysAgo - 2)));
  if (stageIndex >= 4) insertEvent(db, id, "admitted", "Admitted at hospital", `${hospital.shortName} · ${quote.procedureShort}`, "Hospital desk", daysAgo(Math.max(0, opts.createdDaysAgo - 3)));
  if (stageIndex >= 5) insertEvent(db, id, "discharged", "Discharged with fit-to-fly summary", "Discharge summary issued; follow-up scheduled.", "Hospital desk", daysAgo(Math.max(0, opts.createdDaysAgo - 4)));
  if (stageIndex >= 6) insertEvent(db, id, "follow_up", "Tele-follow-up completed", "Patient is recovering at home; 30-day check-in booked.", "Dr. A. Kulkarni", daysAgo(Math.max(0, opts.createdDaysAgo - 5)));

  const hold = Math.min(500, quote.totalUsd);
  db.prepare("INSERT INTO payments (case_id, kind, provider, amount_usd, status, reference, created_at) VALUES (?,?,?,?,?,?,?)").run(
    id, "reservation_hold", "Licensed payment partner (demo)", hold, stageIndex >= 2 ? "authorised_demo" : "pending_demo", `PAY-${opts.ref}-H`, created,
  );
  if (stageIndex >= 5) {
    db.prepare("INSERT INTO payments (case_id, kind, provider, amount_usd, status, reference, created_at) VALUES (?,?,?,?,?,?,?)").run(
      id, "package_balance", "Licensed payment partner (demo)", Math.round((quote.totalUsd - hold) * 100) / 100, "settled_demo", `PAY-${opts.ref}-B`, daysAgo(Math.max(0, opts.createdDaysAgo - 3)),
    );
  }
  db.prepare("INSERT INTO consents (case_id, version, purposes, granted_at) VALUES (?,?,?,?)").run(
    id, "v2.0-demo", "Care coordination; clinical review; travel & visa support", created,
  );
  if (opts.note) insertNote(db, id, "Priya Nair", opts.note, daysAgo(Math.max(0, opts.createdDaysAgo - 1)));

  // Ledger mirrors (demo) — immutable money events for this case.
  const ledger = (kind: string, account: string, direction: "debit" | "credit", amount: number, memo: string, at: string) =>
    db.prepare("INSERT INTO ledger_entries (case_id, ref, kind, account, direction, amount_usd, memo, created_at) VALUES (?,?,?,?,?,?,?,?)").run(
      id, opts.ref, kind, account, direction, Math.round(amount * 100) / 100, memo, at,
    );
  // Double-entry mini-ledger: every event has equal debits and credits.
  ledger("hold_authorised", "psp_clearing", "debit", hold, "Cash held by licensed payment partner (demo authorisation); Nexura never pools funds", created);
  ledger("hold_authorised", "patient_hold_deposit", "credit", hold, "Refundable reservation hold owed back to the patient", created);
  if (stageIndex >= 5) {
    const at = daysAgo(Math.max(0, opts.createdDaysAgo - 3));
    ledger("package_settled", "patient_hold_deposit", "debit", hold, "Hold applied against the final package", at);
    ledger("package_settled", "psp_clearing", "debit", round2(quote.totalUsd - hold), "Package balance received through the aggregator", at);
    ledger("package_settled", "hospital_payable", "credit", round2(quote.tariffUsd - quote.commissionUsd), "Hospital tariff net of 10% partner commission", at);
    ledger("package_settled", "commission_revenue", "credit", quote.commissionUsd, "10% partner commission, disclosed in quote", at);
    ledger("package_settled", "platform_revenue", "credit", quote.platformFeeUsd, "10% coordination fee on tariff", at);
    ledger("package_settled", "travel_supplier_payable", "credit", quote.travelTotalUsd, "Travel & stay (cost + 6% handling) payable to suppliers", at);
    ledger("package_settled", "visa_filing_payable", "credit", quote.visaUsd, "Visa / document filing payable to partners", at);
    ledger("package_settled", "fx_reserve_liability", "credit", quote.fxReserveUsd, "Currency protection reserve, capped at 1.5%; unused portion refundable", at);
  }
  return { id, ref: opts.ref, token };
}

function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function seed(db: DatabaseSync) {
  const now = new Date().toISOString();
  db.prepare("INSERT INTO orgs (id, name, created_at) VALUES (?,?,?)").run("org_nexura", "Nexura Health — Pilot Operations", now);
  db.prepare("INSERT INTO orgs (id, name, created_at) VALUES (?,?,?)").run("org_partner", "Demo Partner Clinic", now);

  const passwordHash = hashPassword("NexuraDemo#2026");
  const staff = [
    ["usr_admin", "org_nexura", "admin@nexura.health", "Ananya Rao", "admin"],
    ["usr_ops", "org_nexura", "ops@nexura.health", "Priya Nair", "ops"],
    ["usr_finance", "org_nexura", "finance@nexura.health", "Rohan Mehta", "finance"],
    ["usr_partner", "org_partner", "partner@demo-clinic.health", "Demo Partner Ops", "ops"],
  ];
  for (const [id, org, email, name, role] of staff) {
    db.prepare("INSERT INTO users (id, org_id, email, name, role, password_hash, created_at) VALUES (?,?,?,?,?,?,?)").run(id, org, email, name, role, passwordHash, now);
  }

  const seeds = [
    { ref: "NX-2612-001", patientName: "Amina Wanjiku", email: "amina.demo@example.com", phone: "+254 700 000 101", nationality: "Kenya", corridorId: "east-africa", departureCity: "Nairobi, Kenya", procedureId: "cabg", hospitalId: "vaidya-cardiac", travelTier: "essential" as TravelTier, companions: 1, stage: "docs_review" as StageId, createdDaysAgo: 1, priority: "high" as const, note: "Reports received from Nairobi Cardiology. Needs CABG review by Thursday; Swahili-speaking coordinator assigned." },
    { ref: "NX-2612-002", patientName: "Ibrahim Hassan", email: "ibrahim.demo@example.com", phone: "+252 61 000 202", nationality: "Somalia", corridorId: "east-africa", departureCity: "Mogadishu, Somalia", procedureId: "knee", hospitalId: "kaveri-ortho", travelTier: "comfort" as TravelTier, companions: 1, stage: "visa_travel" as StageId, createdDaysAgo: 4, note: "Visa filed 22 Dec. Hotel confirmation pending; family requested wheelchair assistance at Chennai." },
    { ref: "NX-2612-003", patientName: "Fatima Al-Saadi", email: "fatima.demo@example.com", phone: "+964 770 000 303", nationality: "Iraq", corridorId: "gulf", departureCity: "Baghdad, Iraq", procedureId: "valve", hospitalId: "chennai-heart", travelTier: "comfort" as TravelTier, companions: 2, stage: "quote_shared" as StageId, createdDaysAgo: 0, priority: "high" as const, note: "Arabic-speaking coordinator. Family will decide between mechanical and tissue valve after surgeon call." },
    { ref: "NX-2612-004", patientName: "Dilnoza Karimova", email: "dilnoza.demo@example.com", phone: "+998 90 000 404", nationality: "Uzbekistan", corridorId: "cis", departureCity: "Tashkent, Uzbekistan", procedureId: "valve", hospitalId: "vaidya-cardiac", travelTier: "essential" as TravelTier, companions: 1, stage: "docs_review" as StageId, createdDaysAgo: 2, note: "Sponsor letter from employer received. Russian translation of echo report in progress." },
    { ref: "NX-2612-005", patientName: "Rahima Begum", email: "rahima.demo@example.com", phone: "+880 1700 000505", nationality: "Bangladesh", corridorId: "south-asia", departureCity: "Dhaka, Bangladesh", procedureId: "hip", hospitalId: "sanjeevani-multi", travelTier: "essential" as TravelTier, companions: 1, stage: "visa_travel" as StageId, createdDaysAgo: 5, note: "Second opinion confirmed hip replacement. Visa appointment booked for 26 Dec at Dhaka." },
    { ref: "NX-2612-006", patientName: "Putu Sari", email: "putu.demo@example.com", phone: "+62 812 000 606", nationality: "Indonesia", corridorId: "southeast-asia", departureCity: "Jakarta, Indonesia", procedureId: "cabg", hospitalId: "sanjeevani-multi", travelTier: "comfort" as TravelTier, companions: 1, stage: "admission" as StageId, createdDaysAgo: 8, note: "Admitted 23 Dec. Family suite confirmed; procedure scheduled for 26 Dec." },
    { ref: "NX-2612-007", patientName: "Joseph Mwangi", email: "joseph.demo@example.com", phone: "+254 700 000 707", nationality: "Kenya", corridorId: "east-africa", departureCity: "Nairobi, Kenya", procedureId: "hip", hospitalId: "kaveri-ortho", travelTier: "essential" as TravelTier, companions: 0, stage: "discharge" as StageId, createdDaysAgo: 12, note: "Discharged 23 Dec. Fit-to-fly certificate issued; tele-follow-up on 6 Jan." },
    { ref: "NX-2612-008", patientName: "Ramesh Iyer", email: "ramesh.demo@example.com", phone: "+91 98000 00808", nationality: "India (NRI)", corridorId: "india-domestic", departureCity: "Delhi, India", procedureId: "knee", hospitalId: "sanjeevani-multi", travelTier: "essential" as TravelTier, companions: 0, stage: "follow_up" as StageId, createdDaysAgo: 16, note: "30-day tele-follow-up done. Patient reports good mobility; discharged from active coordination." },
    { ref: "NX-2612-009", patientName: "Aisha Mohamed", email: "aisha.demo@example.com", phone: "+255 700 000 909", nationality: "Tanzania", corridorId: "east-africa", departureCity: "Dar es Salaam, Tanzania", procedureId: "valve", hospitalId: "vaidya-cardiac", travelTier: "comfort" as TravelTier, companions: 1, stage: "enquiry" as StageId, createdDaysAgo: 0, note: "New enquiry from Dar es Salaam. Echo report expected tomorrow." },
    { ref: "NX-2612-010", patientName: "Sardor Alimov", email: "sardor.demo@example.com", phone: "+998 90 000 101", nationality: "Uzbekistan", corridorId: "cis", departureCity: "Tashkent, Uzbekistan", procedureId: "knee", hospitalId: "kaveri-ortho", travelTier: "essential" as TravelTier, companions: 1, stage: "quote_shared" as StageId, createdDaysAgo: 1, note: "Requested the itemised quote in Russian; waiting on surgeon availability." },
  ];
  for (const s of seeds) seedCase(db, { ...s, orgId: "org_nexura" });
  seedCase(db, {
    ref: "NX-2612-011", patientName: "Partner Demo Patient", email: "partner.demo@example.com", phone: "+254 700 000 111", nationality: "Kenya",
    corridorId: "east-africa", departureCity: "Nairobi, Kenya", procedureId: "knee", hospitalId: "kaveri-ortho", travelTier: "essential",
    companions: 0, stage: "quote_shared", createdDaysAgo: 0, orgId: "org_partner", note: "Second-org demo case — proves organisation isolation.",
  });

  // A few seeded messages so the comms thread has something to show on first open.
  const seedMsg = (ref: string, role: "patient" | "care_team", name: string, body: string, at: string) => {
    const row = db.prepare("SELECT id FROM cases WHERE ref = ?").get(ref) as Row | undefined;
    if (row) db.prepare("INSERT INTO messages (case_id, sender_role, sender_name, body, created_at) VALUES (?,?,?,?,?)").run(row.id, role, name, body, at);
  };
  seedMsg("NX-2612-001", "care_team", "Priya Nair", "Hello Amina — I have received your reports from Nairobi Cardiology and queued them for the surgeon's second opinion. I will call you Thursday with the review outcome.", daysAgo(0.9));
  seedMsg("NX-2612-001", "patient", "Amina Wanjiku", "Thank you Priya. My passport is ready and I have uploaded it. Please tell me if you need anything else from my cardiologist.", daysAgo(0.8));
  seedMsg("NX-2612-002", "patient", "Ibrahim Hassan", "I have submitted my passport for the visa file. Can you confirm the hotel has wheelchair access?", daysAgo(1.5));
  seedMsg("NX-2612-002", "care_team", "Priya Nair", "Confirmed — the hotel is step-free and the hospital will provide a wheelchair at Chennai airport. Your visa application is filed.", daysAgo(1.4));
  seedMsg("NX-2612-006", "patient", "Putu Sari", "We arrived safely in Bengaluru and the family suite is comfortable. Thank you for the airport pickup.", daysAgo(2.2));
  seedMsg("NX-2612-006", "care_team", "Priya Nair", "Wonderful to hear. Your admission is confirmed for tomorrow morning; the ward coordinator will meet you at the front desk.", daysAgo(2.1));

  // Direct chained inserts: getDb() has not returned yet, so never call getDb() from inside seed().
  const seedAudit = (actorId: string, email: string, action: string, entityType: string, entityId: string | null, meta: Record<string, unknown>, at: string) =>
    insertAuditRow(db, "org_nexura", { id: actorId, email }, action, entityType, entityId, meta, "127.0.0.1", at);
  seedAudit("usr_admin", "admin@nexura.health", "seed.completed", "system", null, { cases: 10, org: "org_nexura" }, daysAgo(0.5));
  seedAudit("usr_ops", "ops@nexura.health", "document.verified", "document", "NX-2612-007:Passport bio page", {}, daysAgo(0.4));
  seedAudit("usr_finance", "finance@nexura.health", "payment.reconciled", "payment", "NX-2612-007:PAY", { amountUsd: 500 }, daysAgo(0.3));
  seedAudit("usr_ops", "ops@nexura.health", "stage.advanced", "case", "NX-2612-006", { from: "visa_travel", to: "admission" }, daysAgo(0.2));
  seedAudit("usr_admin", "admin@nexura.health", "case.exported", "case", "NX-2612-008", { format: "json" }, daysAgo(0.1));
}

export const SCHEMA_VERSION = 3;

function hasColumn(db: DatabaseSync, table: string, column: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Row[];
  return cols.some((c) => c.name === column);
}

/**
 * Forward-only, idempotent migrations. Fresh databases get the full schema from SCHEMA;
 * databases created by an earlier cut of the prototype are upgraded in place (v1 → v3):
 *   v2: document rejection reasons, refund failure reasons, messages, idempotency keys
 *   v3: tamper-evident audit hash chain (prev_hash + hash) with a one-time backfill
 */
function migrate(db: DatabaseSync) {
  db.exec("CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL)");
  const current = Number((db.prepare("SELECT COALESCE(MAX(version), 0) AS v FROM schema_migrations").get() as Row).v);

  const added = (table: string, column: string, def: string) => {
    if (!hasColumn(db, table, column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${def}`);
  };
  added("documents", "rejection_reason", "TEXT");
  added("refunds", "failure_reason", "TEXT");
  const needsAuditBackfill = !hasColumn(db, "audit_log", "prev_hash") || !hasColumn(db, "audit_log", "hash");
  added("audit_log", "prev_hash", "TEXT NOT NULL DEFAULT ''");
  added("audit_log", "hash", "TEXT NOT NULL DEFAULT ''");
  db.exec(`
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      case_id TEXT NOT NULL REFERENCES cases(id),
      sender_role TEXT NOT NULL CHECK (sender_role IN ('patient','care_team')),
      sender_name TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_messages_case ON messages(case_id, id);
    CREATE TABLE IF NOT EXISTS idempotency_keys (
      key TEXT PRIMARY KEY,
      scope TEXT NOT NULL,
      request_hash TEXT NOT NULL,
      status INTEGER NOT NULL,
      response_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  if (needsAuditBackfill) {
    // The chain columns did not exist yet, so temporarily lift the append-only trigger to backfill.
    db.exec("DROP TRIGGER IF EXISTS audit_log_no_update");
    const rows = db.prepare("SELECT id, org_id, actor_id, actor_email, action, entity_type, entity_id, meta, ip, created_at FROM audit_log ORDER BY id ASC").all() as Row[];
    const heads = new Map<string, string>();
    const upd = db.prepare("UPDATE audit_log SET prev_hash = ?, hash = ? WHERE id = ?");
    for (const r of rows) {
      const prev = heads.get(String(r.org_id)) ?? AUDIT_GENESIS;
      const hash = computeAuditHash({
        prev_hash: prev, org_id: String(r.org_id), actor_id: r.actor_id ?? null, actor_email: String(r.actor_email),
        action: String(r.action), entity_type: String(r.entity_type), entity_id: r.entity_id ?? null,
        meta: String(r.meta), ip: String(r.ip), created_at: String(r.created_at),
      });
      upd.run(prev, hash, r.id);
      heads.set(String(r.org_id), hash);
    }
    db.exec(`CREATE TRIGGER IF NOT EXISTS audit_log_no_update BEFORE UPDATE ON audit_log
      BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;`);
  }

  if (current < SCHEMA_VERSION) {
    const now = new Date().toISOString();
    const ins = db.prepare("INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)");
    for (let v = current + 1; v <= SCHEMA_VERSION; v++) ins.run(v, now);
  }
}

function schemaVersion(db: DatabaseSync) {
  return Number((db.prepare("SELECT COALESCE(MAX(version), 0) AS v FROM schema_migrations").get() as Row).v);
}

export function getDb() {
  if (!globalForDb.__nexuraDb) {
    const dbPath = process.env.NEXURA_DB_PATH || path.join(process.cwd(), "data", "nexura.db");
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    const db = new DatabaseSync(dbPath);
    // Wait briefly for a competing writer instead of failing instantly with SQLITE_BUSY.
    db.exec("PRAGMA busy_timeout = 5000;");
    db.exec(SCHEMA);
    const seeded = db.prepare("SELECT COUNT(*) AS n FROM orgs").get() as Row;
    // Seeded demo cases and shared-password demo staff exist ONLY in demo mode.
    // A production database starts empty and is bootstrapped with `npm run admin:create`.
    if (Number(seeded.n) === 0 && isDemoMode()) seed(db);
    migrate(db);
    globalForDb.__nexuraDb = db;
  }
  return globalForDb.__nexuraDb;
}

// ------------------------------------------------------------ auth/session helpers
export type StaffUser = { id: string; org_id: string; email: string; name: string; role: "admin" | "ops" | "finance"; org_name?: string };

export function getStaffByEmail(email: string) {
  const db = getDb();
  return db.prepare("SELECT u.*, o.name AS org_name FROM users u JOIN orgs o ON o.id = u.org_id WHERE lower(u.email) = lower(?)").get(email) as (Row & StaffUser) | undefined;
}

export function getStaffById(id: string) {
  const db = getDb();
  return db.prepare("SELECT u.id, u.org_id, u.email, u.name, u.role, o.name AS org_name FROM users u JOIN orgs o ON o.id = u.org_id WHERE u.id = ?").get(id) as (Row & StaffUser) | undefined;
}

/**
 * Organisation that owns public care requests. Demo mode prefers the seeded `org_nexura`;
 * a bootstrapped production database has a single primary organisation (the first created).
 */
function defaultOrgId(db: DatabaseSync): string | null {
  const preferred = db.prepare("SELECT id FROM orgs WHERE id = 'org_nexura'").get() as Row | undefined;
  if (preferred) return String(preferred.id);
  const first = db.prepare("SELECT id FROM orgs ORDER BY created_at ASC, id ASC LIMIT 1").get() as Row | undefined;
  return first ? String(first.id) : null;
}

/** True when an organisation exists to receive public bookings (production requires bootstrap). */
export function bookingOrgId() {
  return defaultOrgId(getDb());
}

/**
 * Create an administrator (and the primary organisation on a fresh database).
 * Used by `scripts/create-admin.ts` (`npm run admin:create`) — never reachable over HTTP.
 */
export function createAdmin(input: { orgName?: string; email: string; name: string; password: string }) {
  const db = getDb();
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address");
  if (!name) throw new Error("Enter a name for the administrator");
  if (input.password.length < 12) throw new Error("Admin password must be at least 12 characters");
  const orgName = (input.orgName || "Nexura Health").trim();
  return tx(db, () => {
    const now = new Date().toISOString();
    let orgId: string;
    const existing = db.prepare("SELECT id FROM orgs ORDER BY created_at ASC, id ASC LIMIT 1").get() as Row | undefined;
    if (existing) {
      orgId = String(existing.id);
    } else {
      orgId = newId("org_");
      db.prepare("INSERT INTO orgs (id, name, created_at) VALUES (?,?,?)").run(orgId, orgName, now);
    }
    const dup = db.prepare("SELECT id FROM users WHERE lower(email) = lower(?)").get(email) as Row | undefined;
    if (dup) throw new Error("A staff account with this email already exists");
    const id = newId("usr_");
    db.prepare("INSERT INTO users (id, org_id, email, name, role, password_hash, created_at) VALUES (?,?,?,?,?,?,?)").run(
      id, orgId, email, name, "admin", hashPassword(input.password), now,
    );
    insertAuditRow(db, orgId, { id, email }, "admin.created", "user", id, { source: "bootstrap" }, "local", now);
    return { id, orgId, email };
  });
}

export function createSession(userId: string) {
  const db = getDb();
  const id = newId("ses_");
  const exp = Date.now() + securityConstants.SESSION_TTL_MS;
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  db.prepare("INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?,?,?,?)").run(id, userId, exp, new Date().toISOString());
  return { id, exp };
}

export function getSessionUser(sid: string, uid: string) {
  const db = getDb();
  const row = db.prepare("SELECT s.id, s.expires_at, s.user_id FROM sessions s WHERE s.id = ? AND s.user_id = ?").get(sid, uid) as Row | undefined;
  if (!row || Number(row.expires_at) < Date.now()) return null;
  return getStaffById(String(row.user_id)) ?? null;
}

export function deleteSession(sid: string) {
  getDb().prepare("DELETE FROM sessions WHERE id = ?").run(sid);
}

// ------------------------------------------------------------ rate limiting
let rateLimitOps = 0;

/**
 * Fixed-window counter stored in SQLite. The read-modify-write runs inside an IMMEDIATE
 * transaction so concurrent requests cannot both slip past the limit, and expired buckets
 * are swept periodically so the table stays small.
 */
export function rateLimit(bucket: string, limit: number, windowMs: number) {
  const db = getDb();
  const now = Date.now();
  return tx(db, () => {
    rateLimitOps += 1;
    if (rateLimitOps % 256 === 0) db.prepare("DELETE FROM rate_limits WHERE reset_at <= ?").run(now);
    const row = db.prepare("SELECT bucket, count, reset_at FROM rate_limits WHERE bucket = ?").get(bucket) as Row | undefined;
    if (!row || Number(row.reset_at) <= now) {
      db.prepare("INSERT INTO rate_limits (bucket, count, reset_at) VALUES (?,?,?) ON CONFLICT(bucket) DO UPDATE SET count = 1, reset_at = excluded.reset_at").run(bucket, 1, now + windowMs);
      return { ok: true, retryAfter: 0 };
    }
    if (Number(row.count) >= limit) return { ok: false, retryAfter: Math.max(1, Math.ceil((Number(row.reset_at) - now) / 1000)) };
    db.prepare("UPDATE rate_limits SET count = count + 1 WHERE bucket = ?").run(bucket);
    return { ok: true, retryAfter: 0 };
  });
}

// ------------------------------------------------------------ cases
export function getCaseByRef(ref: string) {
  return getDb().prepare("SELECT * FROM cases WHERE ref = ?").get(ref) as Row | undefined;
}

export function caseBundle(ref: string, orgId?: string) {
  const c = getCaseByRef(ref);
  if (!c) return null;
  if (orgId && c.org_id !== orgId) return null;
  const db = getDb();
  const id = String(c.id);
  const docs = db.prepare("SELECT id, name, category, status, required, uploaded_at, verified_at, verified_by, rejection_reason FROM documents WHERE case_id = ? ORDER BY id").all(id);
  const events = db.prepare("SELECT id, type, title, detail, actor, created_at FROM case_events WHERE case_id = ? ORDER BY id DESC").all(id);
  const notes = db.prepare("SELECT id, author, body, created_at FROM notes WHERE case_id = ? ORDER BY id DESC").all(id);
  const messages = db.prepare("SELECT id, sender_role, sender_name, body, created_at FROM messages WHERE case_id = ? ORDER BY id ASC").all(id);
  const payments = db.prepare("SELECT id, kind, provider, amount_usd, status, reference, created_at FROM payments WHERE case_id = ? ORDER BY id DESC").all(id);
  const refunds = db.prepare("SELECT id, amount_usd, reason, status, requested_at, updated_at, failure_reason FROM refunds WHERE case_id = ? ORDER BY id DESC").all(id);
  const ledger = db.prepare("SELECT id, ref, kind, account, direction, amount_usd, memo, created_at FROM ledger_entries WHERE case_id = ? ORDER BY id DESC").all(id);
  const consents = db.prepare("SELECT id, version, purposes, granted_at FROM consents WHERE case_id = ? ORDER BY id DESC").all(id);
  return { case: c, documents: docs, events, notes, messages, payments, refunds, ledger, consents };
}

export function patientCase(ref: string, token: string) {
  const c = getCaseByRef(ref);
  if (!c) return null;
  // Constant-time comparison so a wrong token cannot be recovered byte by byte.
  if (!token || !safeEqual(String(c.access_token), String(token))) return null;
  return patientView(ref);
}

export function patientView(ref: string) {
  const bundle = caseBundle(ref);
  if (!bundle) return null;
  const c = bundle.case;
  const corridor = getCorridorByAnyName(String(c.corridor));
  const hospital = getHospital(String(c.hospital_id));
  return {
    case: {
      ref: c.ref, patientName: c.patient_name, corridor: c.corridor, procedureId: c.procedure_id, procedureName: getProcedure(String(c.procedure_id))?.name ?? c.procedure_id,
      hospitalId: c.hospital_id, hospitalName: c.hospital_name, hospitalCity: hospital?.city ?? "India", travelTier: c.travel_tier, companions: c.companions,
      departureCity: c.departure_city, stage: c.stage, coordinator: c.coordinator, createdAt: c.created_at, priority: c.priority,
      tariffUsd: c.tariff_usd, platformFeeUsd: c.platform_fee_usd, travelUsd: c.travel_usd, visaUsd: c.visa_usd, fxUsd: c.fx_usd, totalUsd: c.total_usd,
      fxCapPct: corridor?.fxCapPct ?? 1.5, commissionUsd: c.commission_usd,
    },
    documents: bundle.documents,
    events: bundle.events,
    messages: bundle.messages,
    payments: bundle.payments,
    refunds: bundle.refunds,
    consents: bundle.consents,
    visa: corridor?.visa,
  };
}

function getCorridorByAnyName(name: string) {
  return CORRIDORS.find((c) => c.name === name);
}

export function listCases(orgId: string, opts: { stage?: string; q?: string } = {}) {
  const db = getDb();
  let sql = `SELECT c.*, (SELECT COUNT(*) FROM documents d WHERE d.case_id = c.id AND d.status = 'pending') AS pending_docs,
             (SELECT COUNT(*) FROM documents d WHERE d.case_id = c.id AND d.status = 'uploaded') AS review_docs
             FROM cases c WHERE c.org_id = ?`;
  const params: any[] = [orgId];
  if (opts.stage && opts.stage !== "all") {
    sql += " AND c.stage = ?";
    params.push(opts.stage);
  }
  if (opts.q) {
    // Escape LIKE wildcards so a search for "50%" or "a_b" is matched literally.
    const escaped = opts.q.toLowerCase().replace(/[\\%_]/g, "\\$&");
    sql += " AND (lower(c.patient_name) LIKE ? ESCAPE '\\' OR lower(c.ref) LIKE ? ESCAPE '\\' OR lower(c.hospital_name) LIKE ? ESCAPE '\\')";
    const q = `%${escaped}%`;
    params.push(q, q, q);
  }
  sql += " ORDER BY CASE c.priority WHEN 'high' THEN 0 ELSE 1 END, c.updated_at DESC";
  return db.prepare(sql).all(...params) as Row[];
}

export function dashboard(orgId: string) {
  const db = getDb();
  const rows = listCases(orgId);
  const active = rows.filter((r) => !["follow_up", "lost"].includes(String(r.stage)));
  const pipelineValue = active.reduce((s, r) => s + Number(r.total_usd), 0);
  const contribution = active.reduce((s, r) => s + Number(r.contribution_usd), 0);
  const avgQuote = rows.length ? rows.reduce((s, r) => s + Number(r.total_usd), 0) / rows.length : 0;
  const pendingDocs = rows.reduce((s, r) => s + Number(r.pending_docs || 0), 0);
  const byStage = STAGES.map((s) => ({ id: s.id, label: s.label, count: rows.filter((r) => r.stage === s.id).length }));
  const docsToReview = db.prepare(
    "SELECT d.id, d.name, d.category, d.status, d.uploaded_at, c.ref, c.patient_name, c.id AS case_id FROM documents d JOIN cases c ON c.id = d.case_id WHERE c.org_id = ? AND d.status = 'uploaded' ORDER BY d.uploaded_at DESC LIMIT 6",
  ).all(orgId);
  const recentEvents = db.prepare(
    "SELECT e.id, e.type, e.title, e.detail, e.actor, e.created_at, c.ref, c.patient_name FROM case_events e JOIN cases c ON c.id = e.case_id WHERE c.org_id = ? ORDER BY e.id DESC LIMIT 8",
  ).all(orgId);
  return { total: rows.length, active: active.length, pipelineValue: Math.round(pipelineValue), contribution: Math.round(contribution), avgQuote: Math.round(avgQuote), pendingDocs, byStage, docsToReview, recentEvents, cases: rows };
}

export type BookingInput = {
  patient: { name: string; email: string; phone: string; nationality: string };
  quoteInput: QuoteInput;
  quote: Quote;
  orgId?: string;
  ip?: string;
};

export type IdempotencyInput = { key: string; scope: string; requestHash: string };

/** How long a saved booking response can be replayed. After this a key may be reused cleanly. */
export const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Create a booking atomically. When an Idempotency-Key is supplied:
 *  - the same key + same request body replays the original success response (no second case);
 *  - the same key + a different body is refused with 409 `idempotency_conflict`.
 * The balance/limit checks are not involved here; everything happens in one IMMEDIATE transaction.
 */
export function createBookingIdempotent(input: BookingInput, idem?: IdempotencyInput) {
  const db = getDb();
  const now = new Date().toISOString();
  return tx(db, () => {
    if (idem) {
      const prev = db.prepare("SELECT scope, request_hash, status, response_json, created_at FROM idempotency_keys WHERE key = ?").get(idem.key) as Row | undefined;
      if (prev) {
        const age = Date.now() - Date.parse(String(prev.created_at));
        if (Number.isFinite(age) && age < IDEMPOTENCY_TTL_MS) {
          if (prev.scope !== idem.scope || prev.request_hash !== idem.requestHash) {
            return { status: 409 as const, replayed: false, body: { __error: "idempotency_conflict" } };
          }
          return { status: 200 as const, replayed: true, body: JSON.parse(String(prev.response_json)) };
        }
        // Stale key: forget it so a retry after the retention window behaves like a fresh request.
        db.prepare("DELETE FROM idempotency_keys WHERE key = ?").run(idem.key);
      }
    }
    const id = `case-${newId()}`;
    const ref = makeRef(db, now);
    const token = newToken(24);
    const orgId = input.orgId || defaultOrgId(db);
    if (!orgId) throw new Error("No organisation is configured for bookings — run `npm run admin:create` first");
    const q = input.quote;
    const p = input.patient;
    db.prepare(
      `INSERT INTO cases (id, ref, org_id, patient_name, email, phone, nationality, corridor, departure_city, procedure_id, hospital_id, hospital_name,
        travel_tier, companions, stage, priority, coordinator, tariff_usd, platform_fee_usd, travel_usd, visa_usd, fx_usd, total_usd, commission_usd, contribution_usd,
        access_token, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    ).run(
      id, ref, orgId, p.name, p.email, p.phone, p.nationality, q.corridorName, q.input.departureCity || "", q.input.procedureId, q.input.hospitalId,
      q.hospitalName, q.input.travelTier, q.input.companions, "quote_shared", "normal", "Priya Nair", q.tariffUsd, q.platformFeeUsd, q.travelTotalUsd,
      q.visaUsd, q.fxReserveUsd, q.totalUsd, q.commissionUsd, q.contributionUsd, token, now, now,
    );
    DEFAULT_DOCUMENTS.forEach((doc) => {
      db.prepare("INSERT INTO documents (case_id, name, category, status, required) VALUES (?,?,?,?,?)").run(id, doc.name, doc.category, "pending", doc.required ? 1 : 0);
    });
    db.prepare("INSERT INTO payments (case_id, kind, provider, amount_usd, status, reference, created_at) VALUES (?,?,?,?,?,?,?)").run(
      id, "reservation_hold", "Licensed payment partner (demo)", q.dueNowUsd, "authorised_demo", `PAY-${ref}-H`, now,
    );
    db.prepare("INSERT INTO consents (case_id, version, purposes, granted_at) VALUES (?,?,?,?)").run(
      id, "v2.0-demo", "Care coordination; clinical review; travel & visa support", now,
    );
    addEvent(id, "case_created", "Care request received", `${q.corridorName} · ${q.procedureShort}`, "Patient", now);
    addEvent(id, "quote_shared", "Itemised quote issued", `$${q.totalUsd.toLocaleString()} · platform fee $${q.platformFeeUsd.toFixed(0)} · currency reserve capped at ${q.fxCapPct}%`, "Nexura", now);
    addEvent(id, "payment_hold", "Refundable reservation hold authorised (demo)", `$${q.dueNowUsd.toFixed(0)} via licensed payment partner (demo) — no real charge`, "Patient", now);
    const ledgerStmt = "INSERT INTO ledger_entries (case_id, ref, kind, account, direction, amount_usd, memo, created_at) VALUES (?,?,?,?,?,?,?,?)";
    db.prepare(ledgerStmt).run(id, ref, "hold_authorised", "psp_clearing", "debit", q.dueNowUsd, "Cash held by licensed payment partner (demo authorisation); Nexura never pools funds", now);
    db.prepare(ledgerStmt).run(id, ref, "hold_authorised", "patient_hold_deposit", "credit", q.dueNowUsd, "Refundable reservation hold owed back to the patient", now);
    // Never copy the patient's email into the immutable audit chain; the case ref is the actor key.
    insertAuditRow(db, orgId, { id: null, email: `${ref.toLowerCase()}@patient-portal` }, "booking.created", "case", ref, { totalUsd: q.totalUsd, corridor: q.corridorName }, input.ip || "", now);
    const body = { id, ref, token, createdAt: now, totalUsd: q.totalUsd, dueNowUsd: q.dueNowUsd, stage: "quote_shared" };
    if (idem) {
      // House-keeping: idempotency keys live for 24 hours.
      db.prepare("DELETE FROM idempotency_keys WHERE created_at < ?").run(new Date(Date.now() - IDEMPOTENCY_TTL_MS).toISOString());
      db.prepare("INSERT INTO idempotency_keys (key, scope, request_hash, status, response_json, created_at) VALUES (?,?,?,?,?,?)").run(
        idem.key, idem.scope, idem.requestHash, 201, JSON.stringify(body), now,
      );
    }
    return { status: 201 as const, replayed: false, body };
  });
}

export function addCaseEvent(caseId: string, type: string, title: string, detail: string, actor: string) {
  addEvent(caseId, type, title, detail, actor);
}

export function addNote(caseId: string, author: string, body: string, at?: string, audit?: { orgId: string; actor: AuditActor; ref: string; ip?: string }) {
  const db = getDb();
  tx(db, () => {
    const now = at ?? new Date().toISOString();
    insertNote(db, caseId, author, body, now);
    // The permanent timeline records that a note was added, never its free text (which is erasable).
    insertEvent(db, caseId, "note_added", "Coordinator note added", "Internal note visible to the care team only", author, now);
    if (audit) insertAuditRow(db, audit.orgId, audit.actor, "note.added", "case", audit.ref, {}, audit.ip ?? "", now);
  });
}

export function verifyDocument(docId: number, orgId: string, actorName: string, audit?: AuditStamp) {
  const db = getDb();
  const doc = db.prepare(
    "SELECT d.id, d.name, d.status, d.case_id, c.ref, c.org_id, c.stage FROM documents d JOIN cases c ON c.id = d.case_id WHERE d.id = ?",
  ).get(docId) as Row | undefined;
  if (!doc || doc.org_id !== orgId) return { status: "not_found" as const };
  return tx(db, () => {
    // Re-read inside the transaction so two coordinators cannot verify/reject the same upload concurrently.
    const fresh = db.prepare("SELECT status, rejection_reason FROM documents WHERE id = ?").get(docId) as Row;
    if (fresh.status === "verified") return { status: "already_verified" as const };
    // A coordinator can only verify something the patient has actually submitted.
    if (fresh.status !== "uploaded") return { status: "not_uploaded" as const };
    const now = new Date().toISOString();
    db.prepare("UPDATE documents SET status = 'verified', verified_at = ?, verified_by = ?, rejection_reason = NULL WHERE id = ?").run(now, actorName, docId);
    db.prepare("UPDATE cases SET updated_at = ? WHERE id = ?").run(now, doc.case_id);
    insertEvent(db, String(doc.case_id), "document_verified", `Document verified: ${doc.name}`, `Verified by ${actorName}`, actorName, now);
    if (audit) insertAuditRow(db, orgId, audit.actor, "document.verified", "document", `${doc.ref}:${doc.name}`, {}, audit.ip ?? "", now);
    return { status: "verified" as const, doc };
  });
}

export function rejectDocument(docId: number, orgId: string, actorName: string, reason: string, audit?: AuditStamp) {
  const db = getDb();
  const doc = db.prepare(
    "SELECT d.id, d.name, d.status, d.case_id, c.ref, c.org_id, c.stage FROM documents d JOIN cases c ON c.id = d.case_id WHERE d.id = ?",
  ).get(docId) as Row | undefined;
  if (!doc || doc.org_id !== orgId) return { status: "not_found" as const };
  return tx(db, () => {
    const fresh = db.prepare("SELECT status FROM documents WHERE id = ?").get(docId) as Row;
    if (fresh.status === "verified") return { status: "already_verified" as const };
    if (fresh.status !== "uploaded") return { status: "not_uploaded" as const };
    const now = new Date().toISOString();
    db.prepare("UPDATE documents SET status = 'rejected', verified_at = ?, verified_by = ?, rejection_reason = ? WHERE id = ?").run(now, actorName, reason, docId);
    db.prepare("UPDATE cases SET updated_at = ? WHERE id = ?").run(now, doc.case_id);
    insertEvent(db, String(doc.case_id), "document_rejected", `Document rejected: ${doc.name}`, `Reason: ${reason}`, actorName, now);
    if (audit) insertAuditRow(db, orgId, audit.actor, "document.rejected", "document", `${doc.ref}:${doc.name}`, { reason }, audit.ip ?? "", now);
    return { status: "rejected" as const, doc, reason };
  });
}

/**
 * Move a case one stage forward. Compare-and-set on the stage inside an IMMEDIATE transaction:
 * if another coordinator already moved the case (stale read), nothing is written.
 */
export function advanceStage(caseRow: Row, actorName: string, audit?: CaseAuditStamp): { ok: true; from: string; to: string; label: string } | { ok: false; reason: "final" | "stale" } {
  const idx = STAGES.findIndex((s) => s.id === caseRow.stage);
  if (idx < 0 || idx >= STAGES.length - 1) return { ok: false, reason: "final" };
  const next = STAGES[idx + 1];
  const db = getDb();
  return tx(db, () => {
    const fresh = db.prepare("SELECT stage FROM cases WHERE id = ?").get(caseRow.id) as Row | undefined;
    if (!fresh) return { ok: false as const, reason: "stale" as const };
    const freshIdx = STAGES.findIndex((s) => s.id === fresh.stage);
    if (freshIdx !== idx) return { ok: false as const, reason: freshIdx >= STAGES.length - 1 ? ("final" as const) : ("stale" as const) };
    const now = new Date().toISOString();
    db.prepare("UPDATE cases SET stage = ?, updated_at = ? WHERE id = ?").run(next.id, now, caseRow.id);
    insertEvent(db, String(caseRow.id), "stage_advanced", `Moved to ${next.label}`, `From ${STAGES[idx].label} to ${next.label}`, actorName, now);
    if (audit) insertAuditRow(db, audit.orgId, audit.actor, "stage.advanced", "case", String(caseRow.ref), { from: STAGES[idx].id, to: next.id }, audit.ip ?? "", now);
    return { ok: true as const, from: STAGES[idx].id, to: next.id, label: next.label };
  });
}

/** Patient ↔ care-team thread. The care team always replies as a named human coordinator. */
export function addMessage(caseRow: Row, senderRole: "patient" | "care_team", senderName: string, body: string, audit?: CaseAuditStamp) {
  const db = getDb();
  return tx(db, () => {
    const now = new Date().toISOString();
    const res = db.prepare("INSERT INTO messages (case_id, sender_role, sender_name, body, created_at) VALUES (?,?,?,?,?)").run(caseRow.id, senderRole, senderName, body, now);
    db.prepare("UPDATE cases SET updated_at = ? WHERE id = ?").run(now, caseRow.id);
    // Append-only timeline entries never echo the message body: free text may carry health or
    // contact details and must disappear on erasure, whereas events are permanent.
    if (senderRole === "patient") {
      insertEvent(db, String(caseRow.id), "message_received", "Message from patient", "New message in the private thread", "Patient", now);
    } else {
      insertEvent(db, String(caseRow.id), "message_sent", "Message sent to patient", "Reply sent in the private thread", senderName, now);
    }
    const id = Number(res.lastInsertRowid);
    if (audit) insertAuditRow(db, audit.orgId, audit.actor, "message.sent", "case", String(caseRow.ref), { messageId: id }, audit.ip ?? "", now);
    return { id, createdAt: now };
  });
}

/**
 * A data-subject request raised from the patient portal (erasure or consent withdrawal).
 * It is recorded on the timeline, sent into the care-team thread and audited; an admin
 * then executes erasure through the staff console (four-eyes control).
 */
export function requestPrivacyAction(ref: string, token: string, request: "erasure" | "consent_withdrawal", ip = "") {
  const c = getCaseByRef(ref);
  if (!c || !token || !safeEqual(String(c.access_token), String(token))) return { ok: false as const };
  const db = getDb();
  const label = request === "erasure" ? "Erasure of personal data" : "Withdrawal of consent";
  const body = request === "erasure"
    ? "I request erasure of my personal data under the privacy notice."
    : "I withdraw my consent for care coordination and data processing. Please contact me about next steps.";
  tx(db, () => {
    const now = new Date().toISOString();
    const name = String(c.patient_name || "Patient");
    db.prepare("INSERT INTO messages (case_id, sender_role, sender_name, body, created_at) VALUES (?,?,?,?,?)").run(c.id, "patient", name, body, now);
    insertEvent(db, String(c.id), "privacy_requested", `${label} requested`, "Requested from the patient portal; an admin must review and process it.", "Patient", now);
    db.prepare("UPDATE cases SET updated_at = ? WHERE id = ?").run(now, c.id);
    insertAuditRow(db, String(c.org_id), { id: null, email: `${ref.toLowerCase()}@patient-portal` }, `privacy.${request}_requested`, "case", ref, { via: "patient_portal" }, ip, now);
  });
  return { ok: true as const, request };
}

export function caseSummary(orgId: string) {
  const db = getDb();
  const payments = db.prepare(
    "SELECT p.id, p.kind, p.provider, p.amount_usd, p.status, p.reference, p.created_at, c.ref, c.patient_name FROM payments p JOIN cases c ON c.id = p.case_id WHERE c.org_id = ? ORDER BY p.id DESC LIMIT 40",
  ).all(orgId);
  const refunds = db.prepare(
    "SELECT r.id, r.amount_usd, r.reason, r.status, r.requested_at, r.updated_at, r.failure_reason, c.ref, c.patient_name, c.id AS case_db_id FROM refunds r JOIN cases c ON c.id = r.case_id WHERE c.org_id = ? ORDER BY r.id DESC",
  ).all(orgId);
  const ledger = db.prepare(
    "SELECT l.id, l.ref, l.kind, l.account, l.direction, l.amount_usd, l.memo, l.created_at FROM ledger_entries l JOIN cases c ON c.id = l.case_id WHERE c.org_id = ? ORDER BY l.id DESC LIMIT 60",
  ).all(orgId);
  const totals = db.prepare(
    "SELECT COALESCE(SUM(CASE WHEN direction = 'debit' THEN amount_usd ELSE 0 END), 0) AS debits, COALESCE(SUM(CASE WHEN direction = 'credit' THEN amount_usd ELSE 0 END), 0) AS credits, COUNT(*) AS entries FROM ledger_entries l JOIN cases c ON c.id = l.case_id WHERE c.org_id = ? AND l.account <> 'off_ledger'",
  ).get(orgId) as Row;
  const revenue = db.prepare(
    "SELECT COALESCE(SUM(CASE WHEN account = 'platform_revenue' THEN amount_usd ELSE 0 END), 0) AS platform, COALESCE(SUM(CASE WHEN account = 'commission_revenue' THEN amount_usd ELSE 0 END), 0) AS commission FROM ledger_entries l JOIN cases c ON c.id = l.case_id WHERE c.org_id = ?",
  ).get(orgId) as Row;
  return {
    payments,
    refunds,
    ledger,
    totals: { debits: Number(totals.debits), credits: Number(totals.credits), entries: Number(totals.entries), balanced: Math.abs(Number(totals.debits) - Number(totals.credits)) < 0.01 },
    revenue: { platform: Number(revenue.platform), commission: Number(revenue.commission) },
  };
}

/** Amount the patient could still be refunded right now (hold only before discharge, full total after). */
export function refundableBalance(caseRow: Row) {
  const db = getDb();
  const paid = caseRow.stage === "discharge" || caseRow.stage === "follow_up" ? Number(caseRow.total_usd) : Math.min(500, Number(caseRow.total_usd));
  const existing = db.prepare("SELECT COALESCE(SUM(amount_usd), 0) AS s FROM refunds WHERE case_id = ? AND status <> 'failed'").get(String(caseRow.id)) as Row;
  return round2(paid - Number(existing.s));
}

/**
 * Request a refund. The balance check, refund row and double-entry ledger postings run in one
 * IMMEDIATE transaction, so two concurrent requests cannot both pass the cap.
 */
export function requestRefund(caseRow: Row, amount: number, reason: string, actor: string, audit?: CaseAuditStamp) {
  const db = getDb();
  return tx(db, () => {
    const fresh = db.prepare("SELECT * FROM cases WHERE id = ?").get(caseRow.id) as Row | undefined;
    if (!fresh) return { ok: false as const, code: "not_found" as const, available: 0 };
    const available = refundableBalance(fresh);
    if (amount > available + 0.005) return { ok: false as const, code: "exceeds" as const, available };
    const now = new Date().toISOString();
    const amt = round2(amount);
    const res = db.prepare("INSERT INTO refunds (case_id, amount_usd, reason, status, requested_at, updated_at) VALUES (?,?,?,?,?,?)").run(fresh.id, amt, reason, "requested", now, now);
    db.prepare("UPDATE cases SET updated_at = ? WHERE id = ?").run(now, fresh.id);
    addEvent(String(fresh.id), "refund_requested", "Refund requested", `$${amt.toFixed(2)} — ${reason}`, actor, now);
    const entry = "INSERT INTO ledger_entries (case_id, ref, kind, account, direction, amount_usd, memo, created_at) VALUES (?,?,?,?,?,?,?,?)";
    db.prepare(entry).run(fresh.id, fresh.ref, "refund_requested", "patient_hold_deposit", "debit", amt, `Refund requested: ${reason}`, now);
    db.prepare(entry).run(fresh.id, fresh.ref, "refund_requested", "refund_payable", "credit", amt, `Refund payable to patient: ${reason}`, now);
    const id = Number(res.lastInsertRowid);
    if (audit) insertAuditRow(db, audit.orgId, audit.actor, "refund.requested", "refund", `${fresh.ref}#${id}`, { amountUsd: amt }, audit.ip ?? "", now);
    return { ok: true as const, id, available: round2(available - amt) };
  });
}

export function getRefundOrg(refundId: number) {
  const row = getDb().prepare("SELECT c.org_id FROM refunds r JOIN cases c ON c.id = r.case_id WHERE r.id = ?").get(refundId) as Row | undefined;
  return row ? String(row.org_id) : null;
}

/**
 * Advance a refund along the one legal state machine (see lib/refunds.ts).
 * At `psp_submitted` finance may settle or mark it `failed`; a failed payout reverses the
 * `refund_payable` posting so the money is once again owed back to the patient's hold.
 * Returns `{ from, to }`, or `{ rejected: "reason" }` when the move is illegal.
 */
export function transitionRefund(refundId: number, orgId: string, actorName: string, opts: { outcome?: TransitionOutcome; reason?: string } = {}, audit?: AuditStamp) {
  const db = getDb();
  return tx(db, () => {
    const row = db.prepare(
      "SELECT r.id, r.status, r.amount_usd, r.case_id, r.reason, c.ref, c.org_id FROM refunds r JOIN cases c ON c.id = r.case_id WHERE r.id = ?",
    ).get(refundId) as Row | undefined;
    if (!row || row.org_id !== orgId) return { rejected: "not_found" as const };
    const current = String(row.status);
    const wantsFail = opts.outcome === "failed";
    if (wantsFail && current !== "psp_submitted") {
      // A payout can only be marked failed once it has actually been submitted to the aggregator.
      return { rejected: REFUND_FLOW.includes(current as never) ? ("too_early_to_fail" as const) : ("invalid_state" as const) };
    }
    const next = nextRefundStatus(current, wantsFail ? "failed" : "settled");
    if (!next) return { rejected: "invalid_state" as const };
    const now = new Date().toISOString();
    const amount = Number(row.amount_usd);
    const entry = "INSERT INTO ledger_entries (case_id, ref, kind, account, direction, amount_usd, memo, created_at) VALUES (?,?,?,?,?,?,?,?)";

    if (next === "failed") {
      const reason = (opts.reason || "Payout rejected by the payment aggregator").trim().slice(0, 300) || "Payout rejected by the payment aggregator";
      db.prepare("UPDATE refunds SET status = 'failed', failure_reason = ?, updated_at = ? WHERE id = ?").run(reason, now, refundId);
      addEvent(String(row.case_id), "refund_failed", "Refund payout failed", `$${amount.toFixed(2)} · ${row.reason} · ${reason}`, actorName, now);
      db.prepare(entry).run(row.case_id, row.ref, "refund_failed", "refund_payable", "debit", amount, `Payout failed, payable reversed: ${reason}`, now);
      db.prepare(entry).run(row.case_id, row.ref, "refund_failed", "patient_hold_deposit", "credit", amount, `Refund closed unpaid — funds owed to patient again: ${reason}`, now);
      const result = { from: current, to: next, reason, outcome: "failed" as const };
      if (audit) insertAuditRow(db, orgId, audit.actor, "refund.failed", "refund", String(refundId), result, audit.ip ?? "", now);
      return result;
    }

    db.prepare("UPDATE refunds SET status = ?, updated_at = ? WHERE id = ?").run(next, now, refundId);
    addEvent(String(row.case_id), "refund_updated", `Refund ${next.replace("_", " ")}`, `$${amount.toFixed(2)} · ${row.reason}`, actorName, now);
    // Only settlement moves money out of the PSP; review/approval steps are status changes on the refund record.
    if (next === "settled") {
      db.prepare(entry).run(row.case_id, row.ref, "refund_settled", "refund_payable", "debit", amount, `Refund paid out: ${row.reason}`, now);
      db.prepare(entry).run(row.case_id, row.ref, "refund_settled", "psp_clearing", "credit", amount, `Cash returned to patient via aggregator: ${row.reason}`, now);
    }
    const result = { from: current, to: next, outcome: "settled" as const };
    if (audit) insertAuditRow(db, orgId, audit.actor, `refund.${next}`, "refund", String(refundId), result, audit.ip ?? "", now);
    return result;
  });
}

export function uploadDocument(caseId: string, name: string, category: string) {
  const db = getDb();
  return tx(db, () => {
    const now = new Date().toISOString();
    const existing = db.prepare("SELECT id FROM documents WHERE case_id = ? AND name = ?").get(caseId, name) as Row | undefined;
    if (existing) {
      // A re-upload replaces any prior review decision and clears the rejection reason.
      db.prepare("UPDATE documents SET status = 'uploaded', uploaded_at = ?, verified_at = NULL, verified_by = NULL, rejection_reason = NULL WHERE id = ?").run(now, existing.id);
    } else {
      db.prepare("INSERT INTO documents (case_id, name, category, status, required, uploaded_at) VALUES (?,?,?,?,?,?)").run(caseId, name, category, "uploaded", 0, now);
    }
    addEvent(caseId, "document_uploaded", `Document uploaded: ${name}`, "Uploaded by patient (demo metadata only)", "Patient", now);
    db.prepare("UPDATE cases SET updated_at = ? WHERE id = ?").run(now, caseId);
  });
}

/**
 * Data-subject erasure for the pilot: identifiers on the case are irreversibly replaced,
 * free-text notes are deleted, and financial records keep only the pseudonymous case ref
 * (statutory retention). Every erasure is itself audited.
 */
export function eraseCase(ref: string, orgId: string, actor: { id?: string | null; email: string }, ip = "") {
  const db = getDb();
  const row = db.prepare("SELECT id, org_id, email FROM cases WHERE ref = ?").get(ref) as Row | undefined;
  if (!row || row.org_id !== orgId) return null;
  const now = new Date().toISOString();
  return tx(db, () => {
    // Rotate the portal token too, so the old private link cannot reopen the case or post under the erased identity.
    db.prepare("UPDATE cases SET patient_name = ?, email = ?, phone = ?, nationality = ?, departure_city = ?, access_token = ?, updated_at = ? WHERE id = ?").run(
      "[erased]", `erased+${ref.toLowerCase()}@privacy.invalid`, "", "[erased]", "", newToken(24), now, row.id,
    );
    const deleted = db.prepare("DELETE FROM notes WHERE case_id = ?").run(row.id);
    // Free-text messages can carry identifiers, so they go too. Financial and audit records stay.
    const deletedMessages = db.prepare("DELETE FROM messages WHERE case_id = ?").run(row.id);
    // Remove any patient-supplied document metadata that could re-identify.
    db.prepare("UPDATE documents SET verified_by = NULL, rejection_reason = NULL WHERE case_id = ?").run(row.id);
    insertEvent(db, String(row.id), "privacy_erased", "Patient identifiers erased", "Identifiers replaced; financial ledger retained under case reference only.", actor.email, now);
    insertAuditRow(db, orgId, actor, "privacy.erased", "case", ref, { notesDeleted: Number(deleted.changes), messagesDeleted: Number(deletedMessages.changes), retained: ["ledger_entries", "payments", "audit_log"] }, ip, now);
    return { erased: true, ref, notesDeleted: true, messagesDeleted: true, retained: ["ledger_entries", "payments", "refund_records", "audit_log"] };
  });
}

export function auditList(orgId: string, limit = 30) {
  return getDb().prepare("SELECT id, actor_email, action, entity_type, entity_id, meta, ip, created_at, prev_hash, hash FROM audit_log WHERE org_id = ? ORDER BY id DESC LIMIT ?").all(orgId, limit);
}

/** Recompute the whole hash chain for an organisation and report the first broken row, if any. */
export function auditChainStatus(orgId: string) {
  const raw = getDb().prepare(
    "SELECT id, org_id, actor_id, actor_email, action, entity_type, entity_id, meta, ip, created_at, prev_hash, hash FROM audit_log WHERE org_id = ? ORDER BY id ASC",
  ).all(orgId) as Row[];
  const rows: AuditChainRow[] = raw.map((r) => ({
    id: Number(r.id), org_id: String(r.org_id), actor_id: r.actor_id == null ? null : String(r.actor_id), actor_email: String(r.actor_email),
    action: String(r.action), entity_type: String(r.entity_type), entity_id: r.entity_id == null ? null : String(r.entity_id),
    meta: String(r.meta), ip: String(r.ip), created_at: String(r.created_at), prev_hash: String(r.prev_hash), hash: String(r.hash),
  }));
  return verifyAuditChain(rows);
}

/** Non-sensitive operational snapshot for /api/health. Never exposes patient data or secrets. */
export function healthSnapshot() {
  const db = getDb();
  const count = (table: string) => Number((db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as Row).n);
  const led = db.prepare(
    "SELECT COALESCE(SUM(CASE WHEN direction = 'debit' THEN amount_usd ELSE 0 END), 0) AS d, COALESCE(SUM(CASE WHEN direction = 'credit' THEN amount_usd ELSE 0 END), 0) AS c FROM ledger_entries WHERE account <> 'off_ledger'",
  ).get() as Row;
  const debits = Number(led.d), credits = Number(led.c);
  const orgs = db.prepare("SELECT id FROM orgs ORDER BY id").all() as Row[];
  const chains = orgs.map((o) => auditChainStatus(String(o.id)));
  const ledgerBalanced = Math.abs(debits - credits) < 0.01;
  const chainOk = chains.every((c) => c.ok);
  return {
    status: ledgerBalanced && chainOk ? "ok" : "degraded",
    schemaVersion: schemaVersion(db),
    counts: { cases: count("cases"), documents: count("documents"), messages: count("messages"), refunds: count("refunds"), auditEvents: count("audit_log") },
    ledger: { debits: round2(debits), credits: round2(credits), balanced: ledgerBalanced },
    auditChain: { ok: chainOk, orgs: orgs.length, events: chains.reduce((s, c) => s + c.checked, 0) },
    uptimeSec: Math.round(process.uptime()),
  };
}
