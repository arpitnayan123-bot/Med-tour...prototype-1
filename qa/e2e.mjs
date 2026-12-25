import { chromium } from "playwright-core";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const BASE = process.env.NEXURA_BASE || "http://localhost:3000";
const OUT = fileURLToPath(new URL("./", import.meta.url));
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
fs.mkdirSync(OUT, { recursive: true });

const errors = [];
const notes = [];
const checks = [];
function check(name, cond, extra = "") {
  checks.push({ name, ok: !!cond });
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : " " + extra}`);
}
function attach(page, tag) {
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`[${tag}] console: ${m.text().slice(0, 260)}`);
  });
  page.on("pageerror", (e) => errors.push(`[${tag}] pageerror: ${e.message.slice(0, 220)}`));
}
async function overflow(page, tag) {
  const res = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  if (res.sw > res.iw + 2) notes.push(`overflow-x on ${tag}: scrollWidth ${res.sw} > viewport ${res.iw}`);
}
async function shot(page, name, fullPage = false) {
  await page.screenshot({ path: `${OUT}${name}.png`, fullPage });
  console.log("shot", name);
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--disable-gpu"] });

// ============================================================ 1. landing
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
attach(page, "home");
await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
await page.waitForTimeout(2200);
await overflow(page, "home");
const heroText = await page.locator("main > section").first().innerText();
check(
  "hero stays patient-facing (no internal HUD or architecture shorthand)",
  !/quote engine|trust posture|server-recomputed|RBAC|append-only|pages of architecture|screens? in the pilot|working parts|pilot checkpoint|G0|G3|v2\.0/i.test(heroText) &&
    /Plan my care/.test(heroText) &&
    /Nexura turns one international care enquiry/.test(heroText)
);
await shot(page, "01-home-hero");

for (const [id, name] of [["journey", "02-home-journey"], ["platform", "03-home-platform"], ["pricing", "04-home-pricing"], ["corridors", "05-home-corridors"], ["trust", "06-home-trust"], ["evidence", "07-home-evidence"]]) {
  await page.locator(`#${id}`).scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  await shot(page, name);
}
// interact with journey rail: click stage 5
await page.locator("#journey").scrollIntoViewIfNeeded();
await page.getByRole("button", { name: /Admission/ }).first().click();
await page.waitForTimeout(500);
await shot(page, "02b-home-journey-admission");
// interact with platform tabs: click Money rail
await page.locator("#platform").scrollIntoViewIfNeeded();
await page.getByRole("button", { name: /Money rail/ }).first().click();
await page.waitForTimeout(500);
await shot(page, "03b-home-platform-money");

// mobile home
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const mp = await mctx.newPage();
attach(mp, "mobile-home");
await mp.goto(`${BASE}/`, { waitUntil: "networkidle" });
await mp.waitForTimeout(1800);
await overflow(mp, "mobile-home");
await shot(mp, "08-mobile-home");
await mp.locator("#platform").scrollIntoViewIfNeeded();
await mp.waitForTimeout(600);
await shot(mp, "08b-mobile-platform");

// ============================================================ 2. booking flow
const bctx = await browser.newContext({ viewport: { width: 1440, height: 980 }, deviceScaleFactor: 1 });
const bp = await bctx.newPage();
attach(bp, "book");
await bp.goto(`${BASE}/book`, { waitUntil: "networkidle" });
await bp.waitForTimeout(900);
await overflow(bp, "book-step1");
await shot(bp, "10-book-step1");
// choose a different corridor and procedure to exercise state
await bp.getByRole("button", { name: /Gulf/ }).first().click();
await bp.getByRole("button", { name: /Total knee replacement/ }).first().click();
await bp.getByRole("button", { name: /Sanjeevani/ }).first().click();
await bp.getByRole("button", { name: /comfort from/i }).first().click();
await bp.waitForTimeout(400);
await shot(bp, "10b-book-step1-changed");
await bp.getByRole("button", { name: /See my itemised quote/ }).click();
await bp.waitForSelector("text=Price verified by the quote API", { timeout: 15000 });
await bp.waitForTimeout(500);
await overflow(bp, "book-step2");
await shot(bp, "11-book-step2");
await bp.getByRole("button", { name: /Continue to my details/ }).click();
await bp.waitForTimeout(400);
// submit empty first to see validation
await bp.getByRole("button", { name: /Reserve my care plan/ }).click();
await bp.waitForTimeout(400);
await shot(bp, "12-book-step3-validation");
await bp.fill("#name", "Amina Wanjiku");
await bp.fill("#email", "amina.ui@example.com");
await bp.fill("#phone", "+254 700 123 456");
await bp.fill("#nationality", "Kenya");
await bp.locator('input[type="checkbox"]').check();
await bp.waitForTimeout(300);
await shot(bp, "12b-book-step3-filled");
await bp.getByRole("button", { name: /Reserve my care plan/ }).click();
await bp.waitForURL(/\/case\/NX-/, { timeout: 20000 });
const caseUrl = new URL(bp.url());
const caseRef = caseUrl.pathname.split("/").pop();
const caseToken = caseUrl.searchParams.get("token");
console.log("created case", caseRef);
await bp.waitForLoadState("networkidle");
await bp.waitForTimeout(800);
await overflow(bp, "patient-case");
await shot(bp, "13-patient-case-new", true);

// patient sends a message to the care team
const patThread = bp.locator('textarea[placeholder^="Ask about documents"]');
await patThread.scrollIntoViewIfNeeded();
await patThread.fill("Is the visa appointment slot confirmed yet? Also, is the hospital letter enough for the embassy?");
await bp.getByRole("button", { name: /Send message/ }).click();
await bp.locator("li p", { hasText: "visa appointment slot confirmed" }).first().waitFor({ timeout: 10000 });
check("patient message appears in portal thread", (await bp.locator("li p", { hasText: "visa appointment slot confirmed" }).count()) > 0);
await bp.waitForTimeout(400);
await shot(bp, "13b-patient-message");

// patient uploads two documents (one will be verified, one rejected by the coordinator)
for (let i = 0; i < 2; i++) {
  const uploadBtn = bp.getByRole("button", { name: /^Upload$/ }).first();
  if (await uploadBtn.count()) {
    await uploadBtn.scrollIntoViewIfNeeded();
    await uploadBtn.click();
    await bp.waitForTimeout(1100);
  }
}
await bp.locator("text=Documents").first().scrollIntoViewIfNeeded();
await bp.waitForTimeout(500);
await shot(bp, "14-patient-docs");

// patient data-subject right: withdraw consent (confirm dialog)
bp.once("dialog", (d) => d.accept());
await bp.getByRole("button", { name: /Withdraw consent/ }).click();
await bp.waitForSelector("text=Request received and logged on your timeline", { timeout: 10000 });
check("patient can raise a privacy request from the portal", (await bp.locator("body").innerText()).includes("Request received and logged"));
await bp.waitForTimeout(500);
await bp.getByRole("button", { name: /Withdraw consent/ }).scrollIntoViewIfNeeded();
await shot(bp, "14b-patient-privacy");

// patient lookup page + invalid link
const lctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const lp = await lctx.newPage();
attach(lp, "lookup");
await lp.goto(`${BASE}/case`, { waitUntil: "networkidle" });
await lp.waitForTimeout(700);
await shot(lp, "15-case-lookup");
await lp.goto(`${BASE}/case/${caseRef}?token=${"0".repeat(48)}`, { waitUntil: "networkidle" });
await lp.waitForTimeout(600);
await shot(lp, "16-not-found");

// mobile patient portal (390px)
const pmctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const pmp = await pmctx.newPage();
attach(pmp, "mobile-patient");
await pmp.goto(`${BASE}/case/${caseRef}?token=${caseToken}`, { waitUntil: "networkidle" });
await pmp.waitForTimeout(1200);
await overflow(pmp, "mobile-patient-case");
await shot(pmp, "08c-mobile-patient-case");

// ============================================================ 3. staff console (ops)
const sctx = await browser.newContext({ viewport: { width: 1440, height: 980 }, deviceScaleFactor: 1 });
const sp = await sctx.newPage();
attach(sp, "staff");
await sp.goto(`${BASE}/staff/login`, { waitUntil: "networkidle" });
await sp.waitForTimeout(700);
await overflow(sp, "staff-login");
await shot(sp, "20-staff-login");
await sp.getByRole("button", { name: /Enter the console/ }).click();
await sp.waitForURL(/\/staff$/, { timeout: 15000 });
await sp.waitForSelector("text=Pipeline by stage", { timeout: 15000 });
await sp.waitForTimeout(900);
await overflow(sp, "staff-dashboard");
await shot(sp, "21-staff-dashboard", true);

await sp.goto(`${BASE}/staff/cases`, { waitUntil: "networkidle" });
await sp.waitForTimeout(1000);
await overflow(sp, "staff-cases");
await shot(sp, "22-staff-cases");

// new case detail
await sp.goto(`${BASE}/staff/cases/${caseRef}`, { waitUntil: "networkidle" });
await sp.waitForSelector("text=Documents", { timeout: 15000 });
await sp.waitForTimeout(1200);
await overflow(sp, "staff-case-detail");
await shot(sp, "23-staff-case-detail", true);

// reject one uploaded document with a patient-readable reason
const rejectBtn = sp.getByRole("button", { name: /^Reject$/ }).first();
check("coordinator sees a Reject action for an uploaded doc", (await rejectBtn.count()) > 0);
if (await rejectBtn.count()) {
  await rejectBtn.scrollIntoViewIfNeeded();
  await rejectBtn.click();
  await sp.locator('input[placeholder^="Tell the patient what to fix"]').fill("Photo page is blurry — please upload a flat scan in good light.");
  await sp.getByRole("button", { name: /Send back to patient/ }).click();
  await sp.waitForSelector("text=Photo page is blurry", { timeout: 10000 });
  await sp.waitForTimeout(600);
  check("rejection reason is shown on the rejected doc", (await sp.locator("body").innerText()).includes("Photo page is blurry"));
  await shot(sp, "23b-staff-doc-rejected");
}
// verify the other uploaded doc
const verify = sp.getByRole("button", { name: /^Verify$/ }).first();
if (await verify.count()) {
  await verify.scrollIntoViewIfNeeded();
  await verify.click();
  await sp.waitForTimeout(1000);
}
// reply to the patient
const staffThread = sp.locator('textarea[placeholder^="Reply to"]');
await staffThread.scrollIntoViewIfNeeded();
await staffThread.fill("Appointment slot is requested for Thursday. I have also sent back your photo page — please upload a flat scan and I will re-check it today.");
await sp.getByRole("button", { name: /Send message/ }).click();
await sp.locator("li p", { hasText: "Appointment slot is requested for Thursday" }).first().waitFor({ timeout: 10000 });
check("coordinator reply appears in case thread", (await sp.locator("li p", { hasText: "Appointment slot is requested for Thursday" }).count()) > 0);
// add an internal note (the notes textarea, not the thread one)
await sp.locator('textarea[placeholder^="Add a note for the care team"]').fill("Called the patient; reports and passport received. Booking surgeon call for Tuesday.");
await sp.getByRole("button", { name: /Add note/ }).click();
await sp.waitForTimeout(1000);
// request a refund
await sp.locator('input[aria-label="Refund amount in USD"]').fill("250");
await sp.getByRole("button", { name: /Create refund request/ }).click();
await sp.waitForSelector("text=Refund requested", { timeout: 10000 });
await sp.waitForTimeout(1000);
await shot(sp, "24-staff-case-after-actions", true);

// patient reloads: sees the care-team reply, the rejection reason and can re-upload
await bp.reload({ waitUntil: "networkidle" });
await bp.waitForTimeout(900);
const patientAfter = await bp.locator("body").innerText();
check("patient sees coordinator reply after staff send", patientAfter.includes("Appointment slot is requested for Thursday"));
check("patient sees the rejection reason and re-upload action", patientAfter.includes("Photo page is blurry") && /Upload a new copy/.test(patientAfter));
const reupload = bp.getByRole("button", { name: /Upload a new copy/ }).first();
if (await reupload.count()) {
  await reupload.scrollIntoViewIfNeeded();
  await reupload.click();
  await bp.waitForTimeout(1500);
  const noticeGone = (await bp.locator("text=Your coordinator asked for a new copy").count()) === 0;
  const badgeBack = (await bp.locator("text=Uploaded · in review").count()) > 0;
  check("patient re-upload clears the rejected state", noticeGone && badgeBack, `noticeGone=${noticeGone} badgeBack=${badgeBack}`);
}
await bp.locator("text=Documents").first().scrollIntoViewIfNeeded();
await bp.waitForTimeout(400);
await shot(bp, "14c-patient-reuploaded", true);

// finance page as ops (cannot transition)
await sp.goto(`${BASE}/staff/finance`, { waitUntil: "networkidle" });
await sp.waitForTimeout(1000);
await overflow(sp, "staff-finance-ops");
await shot(sp, "25-staff-finance-ops", true);

// audit as ops -> blocked (intentional 403 in console)
await sp.goto(`${BASE}/staff/audit`, { waitUntil: "networkidle" });
await sp.waitForTimeout(900);
await shot(sp, "26-staff-audit-blocked");

// sign out, sign in as finance
await sp.getByRole("button", { name: /Sign out/ }).click();
await sp.waitForURL(/\/staff\/login/, { timeout: 15000 });
await sp.waitForTimeout(500);
await sp.fill("#email", "finance@nexura.health");
await sp.fill("#password", "NexuraDemo#2026");
await sp.getByRole("button", { name: /Enter the console/ }).click();
await sp.waitForURL(/\/staff$/, { timeout: 15000 });
await sp.waitForSelector("text=Pipeline by stage", { timeout: 15000 });
await sp.goto(`${BASE}/staff/finance`, { waitUntil: "networkidle" });
await sp.waitForTimeout(1100);
await shot(sp, "27-staff-finance-finance-role", true);
// move refund forward: finance_review -> approved -> psp_submitted
for (let i = 0; i < 3; i++) {
  const btn = sp.getByRole("button", { name: /Move to/ }).first();
  if (await btn.count()) {
    await btn.click();
    await sp.waitForTimeout(1400);
  }
}
check("finance reaches psp_submitted and sees Settle + Mark payout failed", (await sp.getByRole("button", { name: /Settle payout/ }).count()) > 0 && (await sp.getByRole("button", { name: /Mark payout failed/ }).count()) > 0);
await shot(sp, "27b-staff-finance-psp-submitted", true);
// mark the payout failed -> payable reversed
await sp.getByRole("button", { name: /Mark payout failed/ }).click();
await sp.waitForSelector('input[id^="fin-fail-"]', { timeout: 8000 });
await sp.locator('input[id^="fin-fail-"]').fill("Beneficiary name mismatch at the aggregator");
await sp.getByRole("button", { name: /Confirm failed payout/ }).click();
await sp.waitForSelector("text=payable was reversed", { timeout: 10000 });
await sp.waitForTimeout(900);
const finText = await sp.locator("body").innerText();
check("failed payout shows failure reason and reversed note", finText.includes("Beneficiary name mismatch") && finText.includes("funds owed to the patient"));
check("failed refund is terminal in the queue", (await sp.getByRole("button", { name: /Confirm failed payout|Move to|Settle payout/ }).count()) === 0);
await shot(sp, "28-staff-finance-failed", true);

// audit with hash chain banner
await sp.goto(`${BASE}/staff/audit`, { waitUntil: "networkidle" });
await sp.waitForSelector("text=Hash chain verified", { timeout: 15000 });
await sp.waitForTimeout(900);
const auditText = await sp.locator("body").innerText();
check("audit console shows verified hash chain", auditText.includes("Hash chain verified") && auditText.includes("head "));
check("audit console logs failed payout + rejection + messages", auditText.includes("refund.failed") && auditText.includes("document.rejected") && auditText.includes("message.sent"));
await overflow(sp, "staff-audit");
await shot(sp, "29-staff-audit", true);

// admin login -> dashboard
const actx = await browser.newContext({ viewport: { width: 1440, height: 980 } });
const ap = await actx.newPage();
attach(ap, "admin");
await ap.goto(`${BASE}/staff/login`, { waitUntil: "networkidle" });
await ap.getByRole("button", { name: /Admin/ }).click();
await ap.getByRole("button", { name: /Enter the console/ }).click();
await ap.waitForURL(/\/staff$/, { timeout: 15000 });
await ap.waitForTimeout(1500);
await shot(ap, "30-staff-dashboard-admin");
// admin on the case sees the erasure control and server-computed capabilities
await ap.goto(`${BASE}/staff/cases/${caseRef}`, { waitUntil: "networkidle" });
await ap.waitForSelector("text=Process erasure request", { timeout: 15000 });
check("admin sees Process erasure request on case detail", (await ap.locator("body").innerText()).includes("Only an admin can process erasure") === false);
await ap.waitForTimeout(700);
await shot(ap, "30b-staff-case-admin", true);

// partner tenant console
const pctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const pp = await pctx.newPage();
attach(pp, "partner");
await pp.goto(`${BASE}/staff/login`, { waitUntil: "networkidle" });
await pp.getByRole("button", { name: /Other tenant/ }).click();
await pp.getByRole("button", { name: /Enter the console/ }).click();
await pp.waitForURL(/\/staff$/, { timeout: 15000 });
await pp.waitForTimeout(1400);
await shot(pp, "31-staff-partner-tenant-dashboard");

// staff mobile
const smctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const smp = await smctx.newPage();
attach(smp, "staff-mobile");
await smp.goto(`${BASE}/staff/login`, { waitUntil: "networkidle" });
await smp.getByRole("button", { name: /Enter the console/ }).click();
await smp.waitForURL(/\/staff$/, { timeout: 15000 });
await smp.waitForSelector("text=Pipeline by stage", { timeout: 15000 });
await smp.waitForTimeout(900);
await overflow(smp, "staff-mobile-dashboard");
await shot(smp, "32-staff-mobile-dashboard");

const failedChecks = checks.filter((c) => !c.ok);
console.log(`\n=== UI CHECKS: ${checks.length - failedChecks.length}/${checks.length} passed ===`);
console.log("\n=== CONSOLE / PAGE ERRORS:", errors.length, "===");
errors.slice(0, 20).forEach((e) => console.log(e));
console.log("\n=== LAYOUT NOTES:", notes.length, "===");
notes.forEach((e) => console.log(e));
await browser.close();
process.exit(failedChecks.length ? 1 : 0);
