/**
 * End-to-end API contract checks against a running server on a FRESH database:
 *   rm -f data/nexura.db data/nexura.db-* && npm run build && npm run start
 *   node qa/api.test.mjs
 * Covers auth, tenancy, pricing, booking idempotency, document review (verify + reject),
 * messaging, refunds incl. failed payout, privacy rights, ledger integrity, audit chain,
 * CSRF/content-type hardening, rate limits, headers.
 */
const BASE = process.env.NEXURA_BASE || "http://localhost:3000";
let pass = 0, fail = 0;
function check(name, cond, extra = "") {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${extra}`); }
}
async function j(res) { try { return await res.json(); } catch { return null; } }
function cookieOf(res) {
  const sc = res.headers.getSetCookie?.() ?? [];
  const c = sc.find((x) => /^(?:__Host-)?nexura_session=/.test(x));
  return c ? c.split(";")[0] : null;
}
async function login(email, password = "NexuraDemo#2026") {
  const res = await fetch(`${BASE}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
  return { res, cookie: cookieOf(res), body: await j(res) };
}
const H = (c) => ({ cookie: c, "content-type": "application/json" });

// 1. pages + security headers
const home = await fetch(`${BASE}/`);
const homeHtml = await home.text();
check("GET / 200", home.status === 200);
check("home has patient-facing hero copy", homeHtml.includes("Nexura helps you plan treatment abroad") && homeHtml.includes("all the way through."));
check("home has no application error", !homeHtml.includes("Application error"));
const csp = home.headers.get("content-security-policy") || "";
check("CSP header present and locks frame-ancestors", csp.includes("default-src 'self'") && csp.includes("frame-ancestors 'none'"), csp);
check("production CSP upgrades insecure requests", csp.includes("upgrade-insecure-requests"), csp);
check("X-Content-Type-Options nosniff", home.headers.get("x-content-type-options") === "nosniff");
check("X-Frame-Options DENY", home.headers.get("x-frame-options") === "DENY");
check("HSTS, CORP and cross-domain policy headers present", (home.headers.get("strict-transport-security") || "").includes("max-age=") && home.headers.get("cross-origin-resource-policy") === "same-origin" && home.headers.get("x-permitted-cross-domain-policies") === "none");
check("no x-powered-by header", !home.headers.get("x-powered-by"));
const bookPage = await fetch(`${BASE}/book`);
check("GET /book 200", bookPage.status === 200);
const pricingPage = await fetch(`${BASE}/pricing`);
const pricingHtml = await pricingPage.text();
check("GET /pricing 200", pricingPage.status === 200);
check(
  "pricing page carries disclaimer and request state",
  pricingHtml.includes("Request a verified quote") && pricingHtml.includes("Indicative prices — final quote after clinical review."),
);
const carePage = await fetch(`${BASE}/care`);
const careHtml = await carePage.text();
check("GET /care 200", carePage.status === 200);
check("care page carries pathway design caveat", careHtml.includes("Care,") && careHtml.includes("not a live clinical service"));
const privacyPage = await fetch(`${BASE}/privacy`);
const privacyHtml = await privacyPage.text();
check("GET /privacy 200", privacyPage.status === 200);
check(
  "privacy page covers privacy, terms, refunds and contact with emergency guidance",
  privacyHtml.includes('id="privacy"') &&
    privacyHtml.includes('id="terms"') &&
    privacyHtml.includes('id="refunds"') &&
    privacyHtml.includes('id="contact"') &&
    privacyHtml.includes("Medical emergency?") &&
    /not an emergency service/i.test(privacyHtml),
);
check(
  "home compares markets with labelled published figures and no source names",
  homeHtml.includes("Comparing markets") &&
    homeHtml.includes("Average guide price") &&
    homeHtml.includes("Estimated package price") &&
    homeHtml.includes("Published range") &&
    homeHtml.includes("16,914") &&
    homeHtml.includes("12,000") &&
    homeHtml.includes("1,50,000") &&
    homeHtml.includes("Request a verified quote") &&
    !/Nuffield|Ramsay|Cleveland Clinic|Acibadem|Acıbadem|Yashoda|Pristyn/i.test(homeHtml),
);
check(
  "pricing catalogue stays at 0/39 and carries no benchmark figures",
  pricingHtml.includes("Request a verified quote") &&
    !/16,914|16,579|28,510|11,065|12,000|1,50,000|2,30,000/.test(pricingHtml),
);

// Public HTML source, RSC payloads and hidden text must carry no internal, investor,
// implementation-detail or synthetic-provider copy.
const bookHtml = await bookPage.text();
const caseLookupHtml = await (await fetch(`${BASE}/case`)).text();
const staffLoginHtml = await (await fetch(`${BASE}/staff/login`)).text();
const bannedPublic = /Nexura OS|OS v2|investor-facing|break-even|\b883\b|\b943\b|363 baseline|628\.3|789\.2|14\.43|5\.07 lakh|724\.85|26\.95|77\.40|90–120|50–100|EBITDA|\bP10\b|Nexura contribution|variable cost|unit.economics|Board-approved|learning window|pilot_build|Next\.js|TypeScript|Tailwind|Three\.js|SQLite|schema v3|idempotency|hashed password|signed session|SHA-256|123-screen|22-screen|REG-IN|REG-UK|REG-TR|REG-MH|Pending capture|Accessed: not yet|Finance validation|Legal & privacy check|Scheduled re-review|date_published|date_accessed|verification_status|next_review_date|Reserve today|Reserve my care|Demo accounts|demo account|Vaidya|Kaveri|Sanjeevani|Priya Nair|Money rail|Quote engine|Currency protection|Published tariff/i;
for (const [name, html] of [
  ["home", homeHtml],
  ["book", bookHtml],
  ["pricing", pricingHtml],
  ["care", careHtml],
  ["privacy", privacyHtml],
  ["case lookup", caseLookupHtml],
  ["staff login", staffLoginHtml],
]) {
  check(`public HTML source has no flagged internal or synthetic copy (${name})`, !bannedPublic.test(html), html.match(bannedPublic)?.[0] ?? "");
}

// 2. health (public, aggregate only)
const health = await fetch(`${BASE}/api/health`);
const hj = await j(health);
check("GET /api/health 200", health.status === 200 && hj?.ok === true, JSON.stringify(hj).slice(0, 200));
check("health: ledger balanced", hj?.data?.ledger?.balanced === true);
check("health: audit chain ok", hj?.data?.auditChain?.ok === true && hj?.data?.auditChain?.events > 0);
check("health: schema version 3", hj?.data?.schemaVersion === 3);
check("health: response is no-store", (health.headers.get("cache-control") || "").includes("no-store"));
check("health: exposes no patient fields", !JSON.stringify(hj).match(/patient_name|access_token|email/));

// 3. quote
const qi = { corridorId: "east-africa", procedureId: "cabg", hospitalId: "vaidya-cardiac", travelTier: "essential", companions: 1, departureCity: "Nairobi, Kenya" };
const qr = await fetch(`${BASE}/api/quote`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(qi) });
const qj = await j(qr);
check("quote 200", qr.status === 200 && qj.ok);
check("quote total = 8086.24", Math.abs(qj.data.totalUsd - 8086.24) < 0.011, `got ${qj.data?.totalUsd}`);
check("quote platform fee = 540", qj.data.platformFeeUsd === 540);
check(
  "quote response exposes patient-facing items only (no internal cost or margin fields)",
  !("commissionUsd" in qj.data) &&
    !("contributionUsd" in qj.data) &&
    !("variableCostUsd" in qj.data) &&
    !("fxReserveUsd" in qj.data) &&
    Array.isArray(qj.data.lines) &&
    qj.data.lines.length === 4 &&
    !qj.data.lines.some((l) => ["commission", "fx", "travel_fee"].includes(l.key)),
);
const badQ = await fetch(`${BASE}/api/quote`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...qi, procedureId: "nope" }) });
check("bad quote 400/422", badQ.status === 400 || badQ.status === 422);

// 4. booking + idempotency
const idemKey = `qa-idem-${Date.now()}`;
const bookingBody = {
  patient: { name: "Test Patient", email: "test.patient@example.com", phone: "+254700123456", nationality: "Kenya", consent: true },
  quoteInput: qi,
};
const br = await fetch(`${BASE}/api/bookings`, { method: "POST", headers: { "content-type": "application/json", "Idempotency-Key": idemKey }, body: JSON.stringify(bookingBody) });
const bj = await j(br);
check("booking 201", br.status === 201 && bj.ok, JSON.stringify(bj));
const REF = bj.data.ref, TOKEN = bj.data.token;
check("booking total server-recomputed = 8086.24", Math.abs(bj.data.totalUsd - 8086.24) < 0.011);
check("booking ref format", /^NX-\d{4}-\d{3}$/.test(REF), REF);
check("booking response is no-store", (br.headers.get("cache-control") || "").includes("no-store"));
console.log("   new case:", REF);

const replay = await fetch(`${BASE}/api/bookings`, { method: "POST", headers: { "content-type": "application/json", "Idempotency-Key": idemKey }, body: JSON.stringify(bookingBody) });
const replayJ = await j(replay);
check("idempotent replay 200 with same ref + token", replay.status === 200 && replayJ.data.ref === REF && replayJ.data.token === TOKEN, `status ${replay.status}`);
check("idempotent replay sets Idempotent-Replayed header", replay.headers.get("idempotent-replayed") === "true");

const conflict = await fetch(`${BASE}/api/bookings`, { method: "POST", headers: { "content-type": "application/json", "Idempotency-Key": idemKey }, body: JSON.stringify({ ...bookingBody, patient: { ...bookingBody.patient, name: "Different Person" } }) });
const conflictJ = await j(conflict);
check("same key + different body -> 409 idempotency_conflict", conflict.status === 409 && conflictJ?.error?.code === "idempotency_conflict", `status ${conflict.status} ${JSON.stringify(conflictJ)}`);

const badKey = await fetch(`${BASE}/api/bookings`, { method: "POST", headers: { "content-type": "application/json", "Idempotency-Key": "x" }, body: JSON.stringify(bookingBody) });
check("malformed Idempotency-Key -> 422", badKey.status === 422);

const noConsent = await fetch(`${BASE}/api/bookings`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...bookingBody, patient: { ...bookingBody.patient, consent: false } }) });
check("booking without consent 422", noConsent.status === 422);

// 4b. body-size limit: an oversized unknown field would otherwise be accepted and a case created
const casesBeforeOversize = (await (await fetch(`${BASE}/api/health`)).json()).data.counts.cases;
const oversized = await fetch(`${BASE}/api/bookings`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...bookingBody, padding: "x".repeat(70 * 1024) }) });
const casesAfterOversize = (await (await fetch(`${BASE}/api/health`)).json()).data.counts.cases;
check("oversized JSON body rejected before parsing (422, no case created)", oversized.status === 422 && casesAfterOversize === casesBeforeOversize, `status ${oversized.status} cases ${casesBeforeOversize}->${casesAfterOversize}`);

// 5. patient portal
const pv = await fetch(`${BASE}/api/patient/${REF}?token=${TOKEN}`);
const pvj = await j(pv);
check("patient view 200", pv.status === 200 && pvj.ok);
check(
  "patient view exposes no synthetic provider, coordinator, margin or raw payment data",
  !/hospitalName|coordinator|commissionUsd|contributionUsd|variableCostUsd|fxReserveUsd|"payments"|"ledger"|reservation_hold|package_balance|v2\.0-demo|Vaidya|Kaveri|Sanjeevani|Priya Nair/i.test(JSON.stringify(pvj)),
);
check("patient view has 7 docs", pvj.data.documents.length === 7);
check("patient view starts with no messages", Array.isArray(pvj.data.messages) && pvj.data.messages.length === 0);
const pvBad = await fetch(`${BASE}/api/patient/${REF}?token=${"0".repeat(48)}`);
check("patient wrong token 404", pvBad.status === 404);
const page = await fetch(`${BASE}/case/${REF}?token=${TOKEN}`);
const pageHtml = await page.text();
check("patient page 200 with content", page.status === 200 && pageHtml.includes("journey"));
const pageBad = await fetch(`${BASE}/case/${REF}?token=${"0".repeat(48)}`);
check("patient page bad token 404", pageBad.status === 404);

// upload doc (JSON only)
const upForm = await fetch(`${BASE}/api/patient/${REF}`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "token=x&documentName=Passport+bio+page" });
check("patient upload rejects form content-type (415)", upForm.status === 415);
const up = await fetch(`${BASE}/api/patient/${REF}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: TOKEN, documentName: "Passport bio page" }) });
check("patient upload 200", up.status === 200);
const upBad = await fetch(`${BASE}/api/patient/${REF}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: TOKEN, documentName: "Evil document" }) });
check("patient upload unknown doc 422", upBad.status === 422);

// 6. staff auth + tenant isolation
const noAuth = await fetch(`${BASE}/api/staff/cases`);
check("staff API without cookie 401", noAuth.status === 401);
const badLogin = await login("ops@nexura.health", "wrongpassword");
check("bad password 401", badLogin.res.status === 401);

const ops = await login("ops@nexura.health");
check("ops login 200", ops.res.status === 200 && !!ops.cookie);
const opsSetCookie = (ops.res.headers.getSetCookie?.() ?? []).join("\n");
check(
  "staff session cookie is __Host- prefixed, HttpOnly, Secure, SameSite=Strict",
  /__Host-nexura_session=/.test(opsSetCookie) && /HttpOnly/i.test(opsSetCookie) && /Secure/i.test(opsSetCookie) && /SameSite=Strict/i.test(opsSetCookie),
  opsSetCookie.slice(0, 160),
);
const fin = await login("finance@nexura.health");
const adm = await login("admin@nexura.health");
const partner = await login("partner@demo-clinic.health");
check("all demo logins ok", !!fin.cookie && !!adm.cookie && !!partner.cookie);
check("login response is no-store", (ops.res.headers.get("cache-control") || "").includes("no-store"));
const loginForm = await fetch(`${BASE}/api/auth/login`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "email=ops@nexura.health&password=NexuraDemo%232026" });
check("login rejects non-JSON body (415)", loginForm.status === 415);

const opsList = await fetch(`${BASE}/api/staff/cases`, { headers: H(ops.cookie) });
const opsListJ = await j(opsList);
check("ops sees 11 org cases (10 seed + 1 new, replay created none)", opsListJ.data.cases.length === 11, `got ${opsListJ.data.cases.length}`);
const partnerList = await fetch(`${BASE}/api/staff/cases`, { headers: H(partner.cookie) });
const partnerListJ = await j(partnerList);
check("partner sees exactly 1 case", partnerListJ.data.cases.length === 1);
check("partner's case is its own", partnerListJ.data.cases[0].ref === "NX-2612-011");

const cross = await fetch(`${BASE}/api/staff/cases/NX-2612-001`, { headers: H(partner.cookie) });
check("cross-tenant case GET = 404", cross.status === 404);
const crossAct = await fetch(`${BASE}/api/staff/cases/NX-2612-001/actions`, { method: "POST", headers: H(partner.cookie), body: JSON.stringify({ action: "advance_stage" }) });
check("cross-tenant action = 404", crossAct.status === 404);
const crossMsg = await fetch(`${BASE}/api/staff/cases/NX-2612-001/messages`, { method: "POST", headers: H(partner.cookie), body: JSON.stringify({ body: "intrusion" }) });
check("cross-tenant message POST = 404", crossMsg.status === 404);

const partnerCase = await (await fetch(`${BASE}/api/staff/cases/NX-2612-011`, { headers: H(partner.cookie) })).json();
check("staff case response includes server-computed capabilities", Array.isArray(partnerCase.data.capabilities) && partnerCase.data.capabilities.includes("doc.verify") && !partnerCase.data.capabilities.includes("refund.transition") && !partnerCase.data.capabilities.includes("admin.manage"), JSON.stringify(partnerCase.data.capabilities));
check("staff case response includes refundable balance", typeof partnerCase.data.refundable === "number");

// 7. ops doc review: reject with reason -> re-upload clears -> verify
const bundle = await (await fetch(`${BASE}/api/staff/cases/${REF}`, { headers: H(ops.cookie) })).json();
check("case bundle has documents, ledger, consents, messages, viewer, capabilities", bundle.data.documents.length === 7 && bundle.data.ledger.length >= 2 && bundle.data.consents.length === 1 && Array.isArray(bundle.data.messages) && bundle.data.viewer.role === "ops" && bundle.data.capabilities.includes("message.send"));
check("ops bundle keeps patient preview token", typeof bundle.data.case.access_token === "string" && bundle.data.case.access_token.length >= 32);
const finBundle = await (await fetch(`${BASE}/api/staff/cases/${REF}`, { headers: H(fin.cookie) })).json();
check("read-only finance bundle omits portal access token", finBundle.ok === true && !("access_token" in finBundle.data.case));
const uploadedDoc = bundle.data.documents.find((d) => d.name === "Passport bio page");
check("uploaded doc shows as uploaded", uploadedDoc.status === "uploaded");

const pendingDoc = bundle.data.documents.find((d) => d.status === "pending");
const rejPending = await fetch(`${BASE}/api/staff/documents/${pendingDoc.id}/reject`, { method: "POST", headers: H(ops.cookie), body: JSON.stringify({ reason: "Nothing uploaded yet" }) });
check("cannot reject a doc not uploaded (409)", rejPending.status === 409 && (await j(rejPending))?.error?.code === "document_not_uploaded", `got ${rejPending.status}`);
const rejShort = await fetch(`${BASE}/api/staff/documents/${uploadedDoc.id}/reject`, { method: "POST", headers: H(ops.cookie), body: JSON.stringify({ reason: "no" }) });
check("reject without a reason -> 422", rejShort.status === 422);
const rejFin = await fetch(`${BASE}/api/staff/documents/${uploadedDoc.id}/reject`, { method: "POST", headers: H(fin.cookie), body: JSON.stringify({ reason: "Blurry photo page" }) });
check("finance cannot reject doc 403", rejFin.status === 403);
const rej = await fetch(`${BASE}/api/staff/documents/${uploadedDoc.id}/reject`, { method: "POST", headers: H(ops.cookie), body: JSON.stringify({ reason: "Photo page is blurry — please upload a flat scan" }) });
check("ops reject doc 200", rej.status === 200 && (await j(rej)).data.rejected === true);
let afterRej = await (await fetch(`${BASE}/api/staff/cases/${REF}`, { headers: H(ops.cookie) })).json();
let docNow = afterRej.data.documents.find((d) => d.id === uploadedDoc.id);
check("rejected doc exposes reason", docNow.status === "rejected" && docNow.rejection_reason.includes("blurry"), JSON.stringify(docNow));
const verRejected = await fetch(`${BASE}/api/staff/documents/${uploadedDoc.id}/verify`, { method: "POST", headers: H(ops.cookie), body: "{}" });
check("rejected doc cannot be verified (409 document_not_uploaded)", verRejected.status === 409 && (await j(verRejected))?.error?.code === "document_not_uploaded", `got ${verRejected.status}`);
const pvRej = await (await fetch(`${BASE}/api/patient/${REF}?token=${TOKEN}`)).json();
check("patient view sees rejection reason", pvRej.data.documents.find((d) => d.id === uploadedDoc.id).rejection_reason?.includes("blurry"));
const reup = await fetch(`${BASE}/api/patient/${REF}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: TOKEN, documentName: "Passport bio page" }) });
check("patient re-uploads rejected doc 200", reup.status === 200);
afterRej = await (await fetch(`${BASE}/api/staff/cases/${REF}`, { headers: H(ops.cookie) })).json();
docNow = afterRej.data.documents.find((d) => d.id === uploadedDoc.id);
check("re-upload clears rejection reason", docNow.status === "uploaded" && docNow.rejection_reason === null, JSON.stringify(docNow));
const ver = await fetch(`${BASE}/api/staff/documents/${uploadedDoc.id}/verify`, { method: "POST", headers: H(ops.cookie), body: "{}" });
check("ops verify doc 200", ver.status === 200);
const verAsFin = await fetch(`${BASE}/api/staff/documents/${uploadedDoc.id}/verify`, { method: "POST", headers: H(fin.cookie), body: "{}" });
check("finance cannot verify doc 403", verAsFin.status === 403);
const verAgain = await fetch(`${BASE}/api/staff/documents/${uploadedDoc.id}/verify`, { method: "POST", headers: H(ops.cookie), body: "{}" });
const verAgainJ = await j(verAgain);
check("verifying an already-verified doc is idempotent (200, already:true)", verAgain.status === 200 && verAgainJ?.data?.already === true, JSON.stringify(verAgainJ));
const rejVerified = await fetch(`${BASE}/api/staff/documents/${uploadedDoc.id}/reject`, { method: "POST", headers: H(ops.cookie), body: JSON.stringify({ reason: "Too late now" }) });
check("verified doc cannot be rejected (409)", rejVerified.status === 409 && (await j(rejVerified))?.error?.code === "document_already_verified", `got ${rejVerified.status}`);

// 8. ops case actions, CAS stage, note
const note = await fetch(`${BASE}/api/staff/cases/${REF}/actions`, { method: "POST", headers: H(ops.cookie), body: JSON.stringify({ action: "add_note", body: "Called patient; reports received." }) });
check("ops add note 200", note.status === 200);
const adv = await fetch(`${BASE}/api/staff/cases/${REF}/actions`, { method: "POST", headers: H(ops.cookie), body: JSON.stringify({ action: "advance_stage" }) });
const advJ = await j(adv);
check("ops advance stage 200", adv.status === 200 && advJ.data.to === "docs_review", JSON.stringify(advJ));
const advFin = await fetch(`${BASE}/api/staff/cases/${REF}/actions`, { method: "POST", headers: H(fin.cookie), body: JSON.stringify({ action: "advance_stage" }) });
check("finance cannot advance stage 403", advFin.status === 403);

// 9. two-way human messaging
const msgBadTok = await fetch(`${BASE}/api/patient/${REF}/messages`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: "0".repeat(48), body: "Hello?" }) });
check("patient message with wrong token 404", msgBadTok.status === 404);
const msgEmpty = await fetch(`${BASE}/api/patient/${REF}/messages`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: TOKEN, body: "   " }) });
check("patient empty message 422", msgEmpty.status === 422);
const msgCrossSite = await fetch(`${BASE}/api/patient/${REF}/messages`, { method: "POST", headers: { "content-type": "application/json", "sec-fetch-site": "cross-site" }, body: JSON.stringify({ token: TOKEN, body: "cross-site attempt" }) });
check("patient message with Sec-Fetch-Site cross-site -> 403", msgCrossSite.status === 403);
const msgPat = await fetch(`${BASE}/api/patient/${REF}/messages`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: TOKEN, body: "Is the visa appointment slot confirmed yet?" }) });
const msgPatJ = await j(msgPat);
check("patient message 201", msgPat.status === 201 && msgPatJ.data.sender_role === "patient" && msgPatJ.data.sender_name === "Test Patient", JSON.stringify(msgPatJ));
const msgFin = await fetch(`${BASE}/api/staff/cases/${REF}/messages`, { method: "POST", headers: H(fin.cookie), body: JSON.stringify({ body: "Finance trying to message" }) });
check("finance cannot send message 403", msgFin.status === 403);
const msgOps = await fetch(`${BASE}/api/staff/cases/${REF}/messages`, { method: "POST", headers: H(ops.cookie), body: JSON.stringify({ body: "Slot requested for Thursday; I will confirm once the hospital replies." }) });
const msgOpsJ = await j(msgOps);
check("ops message 201 as named coordinator", msgOps.status === 201 && msgOpsJ.data.sender_role === "care_team" && msgOpsJ.data.sender_name === "Priya Nair", JSON.stringify(msgOpsJ));
const msgGet = await (await fetch(`${BASE}/api/staff/cases/${REF}/messages`, { headers: H(ops.cookie) })).json();
check("staff thread shows both messages in order", msgGet.data.messages.length === 2 && msgGet.data.messages[0].sender_role === "patient" && msgGet.data.messages[1].sender_role === "care_team");
const pvMsgs = await (await fetch(`${BASE}/api/patient/${REF}?token=${TOKEN}`)).json();
check("patient view shows care-team reply", pvMsgs.data.messages.some((m) => m.body.includes("Thursday")));

// 10. refunds: cap, happy path, failed payout branch + reversal
const over = await fetch(`${BASE}/api/staff/cases/${REF}/actions`, { method: "POST", headers: H(ops.cookie), body: JSON.stringify({ action: "request_refund", amountUsd: 9999, reason: "too much" }) });
const overJ = await j(over);
check("over-refund refused 409 refund_exceeds_available", over.status === 409 && overJ?.error?.code === "refund_exceeds_available" && overJ?.error?.available === 500, JSON.stringify(overJ));
const rr = await fetch(`${BASE}/api/staff/cases/${REF}/actions`, { method: "POST", headers: H(ops.cookie), body: JSON.stringify({ action: "request_refund", amountUsd: 200, reason: "Goodwill adjustment" }) });
const rrJ = await j(rr);
check("ops request refund 200 with remaining balance", rr.status === 200 && rrJ.data.refundId > 0 && rrJ.data.status === "requested" && rrJ.data.available === 300, JSON.stringify(rrJ));
const RID = rrJ.data.refundId;
const opsTrans = await fetch(`${BASE}/api/staff/refunds/${RID}/transition`, { method: "POST", headers: H(ops.cookie), body: "{}" });
check("ops cannot transition refund 403", opsTrans.status === 403);
const partnerTrans = await fetch(`${BASE}/api/staff/refunds/${RID}/transition`, { method: "POST", headers: H(partner.cookie), body: "{}" });
check("partner (ops role) cannot transition any refund (403/404)", [403, 404].includes(partnerTrans.status), `got ${partnerTrans.status}`);
const failEarly = await fetch(`${BASE}/api/staff/refunds/${RID}/transition`, { method: "POST", headers: H(fin.cookie), body: JSON.stringify({ outcome: "failed", reason: "too early" }) });
check("cannot fail payout before psp_submitted (409 too_early_to_fail)", failEarly.status === 409 && (await j(failEarly))?.error?.code === "too_early_to_fail", `got ${failEarly.status}`);
const t1 = await fetch(`${BASE}/api/staff/refunds/${RID}/transition`, { method: "POST", headers: H(fin.cookie), body: "{}" });
check("finance moves refund -> finance_review", (await j(t1)).data?.to === "finance_review");
for (const expected of ["approved", "psp_submitted", "settled"]) {
  const t = await fetch(`${BASE}/api/staff/refunds/${RID}/transition`, { method: "POST", headers: H(fin.cookie), body: "{}" });
  const tj = await j(t);
  check(`finance moves refund -> ${expected}`, tj.data?.to === expected, JSON.stringify(tj));
}
const t6 = await fetch(`${BASE}/api/staff/refunds/${RID}/transition`, { method: "POST", headers: H(fin.cookie), body: "{}" });
check("settled refund cannot move (409)", t6.status === 409 && (await j(t6))?.error?.code === "invalid_transition");

// second refund: 100 -> psp_submitted -> failed
const rr2 = await fetch(`${BASE}/api/staff/cases/${REF}/actions`, { method: "POST", headers: H(ops.cookie), body: JSON.stringify({ action: "request_refund", amountUsd: 100, reason: "Travel handling partial refund" }) });
const rr2J = await j(rr2);
check("second refund available = 200", rr2.status === 200 && rr2J.data.available === 200, JSON.stringify(rr2J));
const RID2 = rr2J.data.refundId;
for (const expected of ["finance_review", "approved", "psp_submitted"]) {
  const t = await fetch(`${BASE}/api/staff/refunds/${RID2}/transition`, { method: "POST", headers: H(fin.cookie), body: "{}" });
  check(`refund #2 -> ${expected}`, (await j(t)).data?.to === expected);
}
const failed = await fetch(`${BASE}/api/staff/refunds/${RID2}/transition`, { method: "POST", headers: H(fin.cookie), body: JSON.stringify({ outcome: "failed", reason: "Beneficiary name mismatch at the aggregator" }) });
const failedJ = await j(failed);
check("psp_submitted -> failed 200 with reason", failed.status === 200 && failedJ.data.from === "psp_submitted" && failedJ.data.to === "failed" && failedJ.data.outcome === "failed" && failedJ.data.reason.includes("Beneficiary"), JSON.stringify(failedJ));
const afterFail = await (await fetch(`${BASE}/api/staff/cases/${REF}`, { headers: H(ops.cookie) })).json();
const failedRow = afterFail.data.refunds.find((r) => r.id === RID2);
check("failed refund stored with failure_reason", failedRow.status === "failed" && failedRow.failure_reason.includes("Beneficiary"));
check("failed payout restores refundable balance to 300", afterFail.data.refundable === 300, `got ${afterFail.data.refundable}`);
const failEntries = afterFail.data.ledger.filter((l) => l.kind === "refund_failed");
check("failed payout posts reversing double-entry (Dr refund_payable / Cr patient_hold_deposit)", failEntries.length === 2 && failEntries.some((l) => l.account === "refund_payable" && l.direction === "debit" && Number(l.amount_usd) === 100) && failEntries.some((l) => l.account === "patient_hold_deposit" && l.direction === "credit" && Number(l.amount_usd) === 100), JSON.stringify(failEntries));
const failTwice = await fetch(`${BASE}/api/staff/refunds/${RID2}/transition`, { method: "POST", headers: H(fin.cookie), body: JSON.stringify({ outcome: "failed", reason: "again" }) });
check("failed refund is terminal (409 invalid_transition)", failTwice.status === 409 && (await j(failTwice))?.error?.code === "invalid_transition");

// 11. audit + chain + finance
const opsAudit = await fetch(`${BASE}/api/staff/audit`, { headers: H(ops.cookie) });
check("ops audit forbidden 403", opsAudit.status === 403);
const finAudit = await fetch(`${BASE}/api/staff/audit?limit=200`, { headers: H(fin.cookie) });
const finAuditJ = await j(finAudit);
check("finance audit 200 with entries", finAudit.status === 200 && finAuditJ.data.entries.length > 5);
const actionsSeen = ["booking.created", "refund.settled", "refund.failed", "document.verified", "document.rejected", "message.sent", "stage.advanced"];
check("audit includes new action types", actionsSeen.every((a) => finAuditJ.data.entries.some((e) => e.action === a)), "missing: " + actionsSeen.filter((a) => !finAuditJ.data.entries.some((e) => e.action === a)).join(","));
const badLimitRes = await fetch(`${BASE}/api/staff/audit?limit=abc`, { headers: H(fin.cookie) });
check("audit limit sanitises non-numeric input (200, falls back to default)", badLimitRes.status === 200 && Array.isArray((await j(badLimitRes)).data?.entries));
const bookingAudit = finAuditJ.data.entries.find((e) => e.action === "booking.created" && e.entity_id === REF);
check("booking audit keys anonymous case ref, not patient email", bookingAudit?.actor_email === `${REF.toLowerCase()}@patient-portal` && !JSON.stringify(finAuditJ.data.entries).includes(bookingBody.patient.email));
check("audit entries carry sha-256 hash + prev_hash", finAuditJ.data.entries.every((e) => /^[0-9a-f]{64}$/.test(e.hash || "") && /^[0-9a-f]{64}$/.test(e.prev_hash || "")));
check("audit chain verified (ok, count, head)", finAuditJ.data.chain?.ok === true && finAuditJ.data.chain.checked >= finAuditJ.data.entries.length && /^[0-9a-f]{64}$/.test(finAuditJ.data.chain.head || ""), JSON.stringify(finAuditJ.data.chain));
const finData = await (await fetch(`${BASE}/api/staff/finance`, { headers: H(fin.cookie) })).json();
check("finance data ledger balanced", finData.data.totals.balanced === true, JSON.stringify(finData.data.totals));
check("finance queue exposes failure_reason on failed refund", finData.data.refunds.find((r) => r.id === RID2)?.failure_reason?.includes("Beneficiary"), JSON.stringify(finData.data.refunds.find((r) => r.id === RID2)));
check("finance data has revenue", finData.data.revenue.platform > 0);

// 12. privacy rights via portal
const privBad = await fetch(`${BASE}/api/patient/${REF}/privacy`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: "0".repeat(48), request: "erasure" }) });
check("privacy request with wrong token 404", privBad.status === 404);
const privBadReq = await fetch(`${BASE}/api/patient/${REF}/privacy`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: TOKEN, request: "delete_everything" }) });
check("privacy request with invalid kind 422", privBadReq.status === 422);
const priv = await fetch(`${BASE}/api/patient/${REF}/privacy`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: TOKEN, request: "erasure" }) });
const privJ = await j(priv);
check("patient raises erasure request 201", priv.status === 201 && privJ.data.requested === "erasure");
const afterPriv = await (await fetch(`${BASE}/api/patient/${REF}?token=${TOKEN}`)).json();
check("privacy request recorded on timeline + thread", afterPriv.data.events.some((e) => e.type === "privacy_requested") && afterPriv.data.messages.some((m) => /erasure/i.test(m.body)));

// 13. export
const exp = await fetch(`${BASE}/api/staff/cases/${REF}/export`, { headers: H(ops.cookie) });
const expJ = await exp.json();
check("export 200 JSON attachment", exp.status === 200 && (exp.headers.get("content-disposition") || "").includes(`${REF}-export.json`));
check("export contains full case, ledger, timeline", expJ.case.ref === REF && expJ.ledger.length > 3 && expJ.timeline.length > 3);
check("export omits the live portal access token", !("access_token" in expJ.case) && !JSON.stringify(expJ).includes("access_token"));
const expCross = await fetch(`${BASE}/api/staff/cases/NX-2612-001/export`, { headers: H(partner.cookie) });
check("partner export other-org = 404", expCross.status === 404);

// 14. erase (admin only) — removes messages too
const eraseOps = await fetch(`${BASE}/api/staff/cases/${REF}/actions`, { method: "POST", headers: H(ops.cookie), body: JSON.stringify({ action: "erase_patient" }) });
check("ops cannot erase 403", eraseOps.status === 403);
const eraseAdm = await fetch(`${BASE}/api/staff/cases/${REF}/actions`, { method: "POST", headers: H(adm.cookie), body: JSON.stringify({ action: "erase_patient" }) });
check("admin erase 200", eraseAdm.status === 200);
const afterErase = await (await fetch(`${BASE}/api/staff/cases/${REF}`, { headers: H(adm.cookie) })).json();
check("identifiers + messages + notes erased, ledger retained", afterErase.data.case.patient_name === "[erased]" && afterErase.data.ledger.length > 3 && afterErase.data.notes.length === 0 && afterErase.data.messages.length === 0);
const postEraseMsg = await fetch(`${BASE}/api/patient/${REF}/messages`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: TOKEN, body: "Did erasure keep my token alive?" }) });
check("erased patient token stops working (404)", postEraseMsg.status === 404, `got ${postEraseMsg.status}`);
const postEraseThread = await (await fetch(`${BASE}/api/staff/cases/${REF}/messages`, { headers: H(adm.cookie) })).json();
check("erased thread stays empty", postEraseThread.data.messages.length === 0);
const auditAfterErase = await (await fetch(`${BASE}/api/staff/audit?limit=200`, { headers: H(adm.cookie) })).json();
const auditDump = JSON.stringify(auditAfterErase.data.entries);
check("erasure leaves no patient email or name in the audit trail", !auditDump.includes(bookingBody.patient.email) && !auditDump.includes(bookingBody.patient.name));
const finalHealth = await (await fetch(`${BASE}/api/health`)).json();
check("health: ledger balanced and chain ok after all mutations", finalHealth.data.status === "ok" && finalHealth.data.ledger.balanced === true && finalHealth.data.auditChain.ok === true, JSON.stringify(finalHealth.data));

// 15. CSRF + content-type hardening
const csrf = await fetch(`${BASE}/api/staff/cases/${REF}/actions`, { method: "POST", headers: { cookie: adm.cookie, "content-type": "application/json", origin: "https://evil.example" }, body: JSON.stringify({ action: "advance_stage" }) });
check("cross-origin POST rejected 403", csrf.status === 403);
const crossSite = await fetch(`${BASE}/api/staff/cases/${REF}/actions`, { method: "POST", headers: { cookie: adm.cookie, "content-type": "application/json", "sec-fetch-site": "cross-site" }, body: JSON.stringify({ action: "advance_stage" }) });
check("Sec-Fetch-Site cross-site without Origin rejected 403", crossSite.status === 403);
const formPost = await fetch(`${BASE}/api/staff/cases/${REF}/actions`, { method: "POST", headers: { cookie: adm.cookie, "content-type": "application/x-www-form-urlencoded" }, body: "action=advance_stage" });
check("non-JSON POST rejected 415", formPost.status === 415);

// 16. rate limiting on login (fresh account email)
let limited = false, limitedRes = null;
for (let i = 0; i < 8; i++) {
  const r = await login("nobody@example.com", "wrong-password-123");
  if (r.res.status === 429) { limited = true; limitedRes = r.res; break; }
}
check("login rate limit kicks in (429)", limited);
check("429 carries Retry-After header", Number(limitedRes?.headers.get("retry-after")) >= 1);

// 17. staff pages
const staffNoAuth = await fetch(`${BASE}/staff`, { redirect: "manual" });
check("unauth /staff redirects to login", [307, 302, 303].includes(staffNoAuth.status) && (staffNoAuth.headers.get("location") || "").includes("/staff/login"));
const dash = await fetch(`${BASE}/staff`, { headers: { cookie: ops.cookie } });
check("auth /staff 200", dash.status === 200);
const casePage = await fetch(`${BASE}/staff/cases/${REF}`, { headers: { cookie: ops.cookie } });
const casePageHtml = await casePage.text();
check("staff case page renders shell", casePage.status === 200 && (casePageHtml.includes("CaseDetailClient") || casePageHtml.includes("All cases") || casePageHtml.includes("staff")));
const loginPage = await fetch(`${BASE}/staff/login`);
const loginPageHtml = await loginPage.text();
check("login page 200", loginPage.status === 200);
check(
  "login page is private: no-store and noindex headers",
  (loginPage.headers.get("cache-control") || "").includes("no-store") && (loginPage.headers.get("x-robots-tag") || "").includes("noindex"),
  `${loginPage.headers.get("cache-control")} | ${loginPage.headers.get("x-robots-tag")}`,
);
check(
  "staff login page is minimal and discloses no demo accounts or credentials",
  loginPageHtml.includes("Staff sign in.") &&
    !/Demo accounts|ops@nexura\.health|admin@nexura\.health|finance@nexura\.health|NexuraDemo/i.test(loginPageHtml),
);
const notFoundPage = await fetch(`${BASE}/case/NX-0000-999?token=${"a".repeat(48)}`);
check("nonexistent case page 404", notFoundPage.status === 404);
check(
  "case pages send no-referrer so private tokens stay out of Referer",
  notFoundPage.headers.get("referrer-policy") === "no-referrer" && (notFoundPage.headers.get("cache-control") || "").includes("no-store"),
  `${notFoundPage.headers.get("referrer-policy")} | ${notFoundPage.headers.get("cache-control")}`,
);

// logout
const lo = await fetch(`${BASE}/api/auth/logout`, { method: "POST", headers: { cookie: adm.cookie, "content-type": "application/json" }, body: "{}" });
check("logout 200 and clears cookie", lo.status === 200 && (lo.headers.getSetCookie?.() ?? []).some((c) => /^(?:__Host-)?nexura_session=;/.test(c) && /Max-Age=0/i.test(c)));
check("logout response is no-store", (lo.headers.get("cache-control") || "").includes("no-store"));
const afterLogout = await fetch(`${BASE}/api/staff/cases`, { headers: { cookie: adm.cookie } });
check("session invalid after logout 401", afterLogout.status === 401);

console.log(`\n==== ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
