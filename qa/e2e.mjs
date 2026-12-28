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

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });

// ============================================================ 1. landing
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
attach(page, "home");
const heroMedia = [];
page.on("request", (r) => {
  if (/\/hero-(loop\.mp4|poster\.jpg)/.test(r.url())) heroMedia.push(r.url().split("/").pop());
});
await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
await page.waitForTimeout(2200);
await overflow(page, "home");
const heroText = await page.locator("main > section").first().innerText();
check(
  "hero stays patient-facing (no internal HUD or architecture shorthand)",
  !/quote engine|trust posture|server-recomputed|RBAC|append-only|pages of architecture|screens? in the pilot|working parts|pilot checkpoint|G0|G3|v2\.0/i.test(heroText) &&
    /Plan my care/.test(heroText) &&
    /Nexura helps you plan treatment abroad/.test(heroText)
);
check(
  "desktop hero pairs its copy with the organ film: poster + looping muted film fetched",
  heroMedia.includes("hero-poster.jpg") && heroMedia.includes("hero-loop.mp4"),
  `media=${heroMedia.join(",")}`
);
const heroGeom = await page.evaluate(() => {
  const v = document.querySelector(".hero-visual")?.getBoundingClientRect();
  const c = document.querySelector(".hero-copy")?.getBoundingClientRect();
  const cta = document.querySelector(".hero-copy .btn-primary")?.getBoundingClientRect();
  const tile = document.querySelector("video");
  const poster = document.querySelector(".hero-visual img");
  const header = document.querySelector("header");
  return {
    v: v && { top: Math.round(v.top), left: Math.round(v.left), right: Math.round(v.right), width: Math.round(v.width), height: Math.round(v.height), bottom: Math.round(v.bottom) },
    c: c && { left: Math.round(c.left), right: Math.round(c.right), top: Math.round(c.top) },
    ctaBottom: cta ? Math.round(cta.bottom) : null,
    iw: window.innerWidth,
    ih: window.innerHeight,
    playing: !!tile && !tile.paused && tile.muted && tile.loop && tile.playsInline && tile.readyState >= 2,
    video: tile ? { w: tile.videoWidth, h: tile.videoHeight } : null,
    poster: poster ? { w: poster.getAttribute("width"), h: poster.getAttribute("height") } : null,
    nav: header ? { height: Math.round(header.getBoundingClientRect().height), blur: getComputedStyle(header).backdropFilter || getComputedStyle(header).webkitBackdropFilter } : null,
  };
});
check(
  "desktop hero film is live (playing, muted, looping, inline)",
  heroGeom.playing,
  JSON.stringify({ playing: heroGeom.playing })
);
check(
  "hero media is 2x re-rendered (1696×956 video + matching poster attributes)",
  heroGeom.video?.w === 1696 && heroGeom.video?.h === 956 && heroGeom.poster?.w === "1696" && heroGeom.poster?.h === "956",
  JSON.stringify({ video: heroGeom.video, poster: heroGeom.poster })
);
check(
  "desktop hero film starts just under the nav, larger, bleeds to the right edge and never covers the copy",
  !!heroGeom.v && heroGeom.v.top >= 72 && heroGeom.v.top <= 96 && heroGeom.v.width >= heroGeom.iw * 0.56 && Math.abs(heroGeom.v.right - heroGeom.iw) <= 1 && heroGeom.c.left < heroGeom.v.left && heroGeom.v.left >= heroGeom.c.right - 2 && heroGeom.v.bottom <= heroGeom.ih && heroGeom.ctaBottom <= heroGeom.ih,
  JSON.stringify(heroGeom)
);
check(
  "floating nav is 72px tall (incl. hairline) and starts clear before frosting on scroll",
  heroGeom.nav?.height >= 72 && heroGeom.nav?.height <= 73 && /none|^$/.test(heroGeom.nav?.blur || "none"),
  JSON.stringify(heroGeom.nav)
);
await page.evaluate(() => window.scrollTo(0, 320));
await page.waitForTimeout(350);
const navScrolled = await page.evaluate(() => {
  const h = document.querySelector("header");
  const cs = h ? getComputedStyle(h) : null;
  return { blur: cs ? cs.backdropFilter || cs.webkitBackdropFilter : null, top: h ? Math.round(h.getBoundingClientRect().top) : null };
});
check(
  "floating nav stays pinned and frosts once the page scrolls",
  navScrolled.top === 0 && /blur/.test(navScrolled.blur || ""),
  JSON.stringify(navScrolled)
);
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(200);
await shot(page, "01-home-hero");

for (const [id, name] of [["journey", "02-home-journey"], ["care", "02c-home-care"], ["trust-summary", "03-home-trust-summary"], ["corridors", "05-home-corridors"], ["pricing", "04-home-pricing"], ["trust", "06-home-trust"], ["faq", "07-home-faq"]]) {
  await page.locator(`#${id}`).scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  await shot(page, name);
}
// interact with journey rail: click stage 5
await page.locator("#journey").scrollIntoViewIfNeeded();
await page.getByRole("button", { name: /Admission/ }).first().click();
await page.waitForTimeout(500);
await shot(page, "02b-home-journey-admission");
// public trust summary is plain-language and has no engineering or investor panel
const trustSummaryText = await page.locator("#trust-summary").innerText();
check(
  "trust summary is patient-facing with no implementation or investor detail",
  /Built around trust/i.test(trustSummaryText) &&
    /Nexura coordinates your care file/i.test(trustSummaryText) &&
    /Hospitals and licensed clinicians/i.test(trustSummaryText) &&
    !/Next\.js|TypeScript|Tailwind|Three\.js|SQLite|schema|trigger|idempot|commission|contribution|EBITDA|break-even|G0|G3|Money rail/i.test(trustSummaryText),
  trustSummaryText.slice(0, 400)
);
await page.locator("#market-benchmarks").scrollIntoViewIfNeeded();
await page.waitForTimeout(500);
const benchmarkText = await page.locator("#market-benchmarks").innerText();
check(
  "home market comparison shows published figures with basis labels, checked date and no source names",
  /Comparing markets/i.test(benchmarkText) &&
    ["£16,914", "£16,579", "£28,510", "£11,065", "€12,000", "€16,000", "€15,000", "€5,800", "₹1,50,000", "₹3,00,000", "₹2,50,000", "₹1,00,000"].every((t) => benchmarkText.includes(t)) &&
    /Average guide price/i.test(benchmarkText) &&
    /Estimated package price/i.test(benchmarkText) &&
    /Published range/i.test(benchmarkText) &&
    /Checked 28 December 2026/i.test(benchmarkText) &&
    /Request a verified quote/i.test(benchmarkText) &&
    !/Nuffield|Ramsay|Cleveland Clinic|Acibadem|Acıbadem|Yashoda|Pristyn|investor|commission/i.test(benchmarkText),
  benchmarkText.slice(0, 500),
);
await shot(page, "04b-home-market-benchmarks");
await ctx.close();

// mobile home
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const mp = await mctx.newPage();
attach(mp, "mobile-home");
const mobileMedia = [];
mp.on("request", (r) => {
  if (/\/hero-(loop\.mp4|poster\.jpg)/.test(r.url())) mobileMedia.push(r.url().split("/").pop());
});
await mp.goto(`${BASE}/`, { waitUntil: "networkidle" });
await mp.waitForTimeout(1800);
await overflow(mp, "mobile-home");
const mobileGeom = await mp.evaluate(() => {
  const v = document.querySelector(".hero-visual")?.getBoundingClientRect();
  const c = document.querySelector(".hero-copy")?.getBoundingClientRect();
  const cta = document.querySelector(".hero-copy .btn-primary")?.getBoundingClientRect();
  return {
    v: v && { top: Math.round(v.top), left: Math.round(v.left), width: Math.round(v.width), height: Math.round(v.height), bottom: Math.round(v.bottom), aspect: +(v.width / v.height).toFixed(3) },
    cTop: c ? Math.round(c.top) : null,
    ctaBottom: cta ? Math.round(cta.bottom) : null,
    iw: window.innerWidth,
    ih: window.innerHeight,
    videos: document.querySelectorAll("video").length,
  };
});
check(
  "mobile hero loads poster only and never fetches the film",
  mobileMedia.includes("hero-poster.jpg") && !mobileMedia.includes("hero-loop.mp4") && mobileGeom.videos === 0,
  `media=${mobileMedia.join(",")} videos=${mobileGeom.videos}`
);
check(
  "mobile hero film sits below the nav, full-width and larger (1.55), copy below it, primary CTA above the fold",
  !!mobileGeom.v && mobileGeom.v.top >= 88 && mobileGeom.v.top <= 104 && mobileGeom.v.left === 0 && mobileGeom.v.width === mobileGeom.iw && Math.abs(mobileGeom.v.aspect - 1.55) <= 0.03 && mobileGeom.cTop !== null && mobileGeom.v.bottom <= mobileGeom.cTop + 2 && mobileGeom.ctaBottom <= mobileGeom.ih,
  JSON.stringify(mobileGeom)
);
await shot(mp, "08-mobile-home");

// mobile menu: opens a frosted sheet with all core links and both actions, closes on Escape
await mp.getByRole("button", { name: "Open menu" }).click();
await mp.waitForSelector("#site-mobile-menu");
await mp.waitForTimeout(350);
const mobileMenu = await mp.evaluate(() => {
  const panel = document.querySelector("#site-mobile-menu");
  if (!panel) return null;
  const links = Array.from(panel.querySelectorAll("a")).map((a) => a.textContent.trim());
  return { links, expands: document.querySelector('header button[aria-controls="site-mobile-menu"]')?.getAttribute("aria-expanded") };
});
check(
  "mobile menu shows the public journey links plus staff and booking actions",
  !!mobileMenu && ["Journey", "Care pathways", "Pricing", "Trust", "Track request", "FAQ", "Corridors"].every((l) => mobileMenu.links.some((x) => x.endsWith(l))) && mobileMenu.links.some((x) => /Staff or partner sign in/.test(x)) && mobileMenu.links.some((x) => /Plan my care/.test(x)) && mobileMenu.expands === "true",
  JSON.stringify(mobileMenu)
);
await overflow(mp, "mobile-menu-open");
await shot(mp, "08c-mobile-menu");
await mp.keyboard.press("Escape");
await mp.waitForTimeout(300);
check("mobile menu closes on Escape", (await mp.locator("#site-mobile-menu").count()) === 0);
await mp.locator("#trust-summary").scrollIntoViewIfNeeded();
await mp.waitForTimeout(600);
await shot(mp, "08b-mobile-trust-summary");
await mctx.close();

// tablet + reduced-motion visitors also receive the poster only
const tctx = await browser.newContext({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1 });
const tp = await tctx.newPage();
const tabletMedia = [];
tp.on("request", (r) => {
  if (/\/hero-(loop\.mp4|poster\.jpg)/.test(r.url())) tabletMedia.push(r.url().split("/").pop());
});
await tp.goto(`${BASE}/`, { waitUntil: "networkidle" });
await tp.waitForTimeout(600);
check(
  "tablet (820px) hero loads poster only, no film request",
  tabletMedia.includes("hero-poster.jpg") && !tabletMedia.includes("hero-loop.mp4") && (await tp.locator("video").count()) === 0,
  `media=${tabletMedia.join(",")}`
);
const tabletGeom = await tp.evaluate(() => {
  const v = document.querySelector(".hero-visual")?.getBoundingClientRect();
  const c = document.querySelector(".hero-copy")?.getBoundingClientRect();
  return v && c ? { top: Math.round(v.top), left: Math.round(v.left), width: Math.round(v.width), height: Math.round(v.height), bottom: Math.round(v.bottom), aspect: +(v.width / v.height).toFixed(3), cTop: Math.round(c.top), iw: window.innerWidth } : null;
});
check(
  "tablet hero film starts below the nav, spans full width at 1.55 with copy beneath it",
  !!tabletGeom && tabletGeom.top >= 88 && tabletGeom.top <= 104 && tabletGeom.left === 0 && tabletGeom.width === tabletGeom.iw && Math.abs(tabletGeom.aspect - 1.55) <= 0.03 && tabletGeom.bottom <= tabletGeom.cTop + 2,
  JSON.stringify(tabletGeom)
);
await overflow(tp, "tablet-home");
await tctx.close();

const rctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", deviceScaleFactor: 1 });
const rp = await rctx.newPage();
const reducedMedia = [];
rp.on("request", (r) => {
  if (/\/hero-(loop\.mp4|poster\.jpg)/.test(r.url())) reducedMedia.push(r.url().split("/").pop());
});
await rp.goto(`${BASE}/`, { waitUntil: "networkidle" });
await rp.waitForTimeout(600);
check(
  "reduced-motion desktop hero loads poster only and mounts no video",
  reducedMedia.includes("hero-poster.jpg") && !reducedMedia.includes("hero-loop.mp4") && (await rp.locator("video").count()) === 0,
  `media=${reducedMedia.join(",")}`
);
await rctx.close();

// ============================================================ 1b. pricing transparency
const prctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 1 });
const prp = await prctx.newPage();
attach(prp, "pricing");
await prp.goto(`${BASE}/pricing`, { waitUntil: "networkidle" });
await prp.waitForTimeout(900);
await overflow(prp, "pricing");

const pricingHero = await prp.locator("main > section").first().innerText();
check(
  "pricing hero carries the indicative disclaimer and the request-quote policy",
  /indicative prices — final quote after clinical review\./i.test(pricingHero) &&
    /13\s*procedures mapped/i.test(pricingHero) &&
    /0\s*\/\s*39/.test(pricingHero) &&
    /request a verified quote/i.test(pricingHero),
  pricingHero.slice(0, 500)
);

const pricingTable = await prp.evaluate(() => {
  const rows = Array.from(document.querySelectorAll("table.compare-table tbody tr[data-condition]"));
  const cells = rows.flatMap((r) => Array.from(r.querySelectorAll("td[data-country-col] .price-cell")));
  const actionLinks = rows.map((r) => r.querySelector('a[href^="/book?procedure="]')?.getAttribute("href") || "");
  return {
    rows: rows.length,
    cells: cells.length,
    states: cells.map((c) => c.getAttribute("data-price-state")),
    texts: cells.map((c) => c.querySelector(".price-amount")?.textContent?.trim() || ""),
    hasDigits: cells.map((c) => /[0-9]/.test(c.querySelector(".price-amount")?.textContent || "")),
    amountLeak: cells.map((c) => c.textContent || "").filter((t) => /[£$₹₺]\s?\d/.test(t)),
    headers: Array.from(document.querySelectorAll("table.compare-table thead th")).map((th) => th.textContent.replace(/\s+/g, " ").trim()),
    order: rows.map((r) => r.getAttribute("data-condition")),
    actionLinks,
  };
});
check(
  "pricing table covers 13 procedures × UK/Turkey/India and every cell reads Request a verified quote",
  pricingTable.rows === 13 &&
    pricingTable.cells === 39 &&
    pricingTable.states.length === 39 &&
    pricingTable.states.every((s) => s === "request") &&
    pricingTable.texts.length === 39 &&
    pricingTable.texts.every((t) => t === "Request a verified quote") &&
    !pricingTable.hasDigits.some(Boolean),
  JSON.stringify({ rows: pricingTable.rows, cells: pricingTable.cells, sample: pricingTable.texts.slice(0, 4) })
);
check(
  "pricing table names all three markets with original currency and no numeric price literals",
  ["United Kingdom", "GBP", "Turkey", "TRY", "India", "INR"].every((t) => pricingTable.headers.some((h) => h.includes(t))) &&
    pricingTable.amountLeak.length === 0 &&
    pricingTable.order.includes("knee-replacement") &&
    pricingTable.order.includes("autism-support") &&
    pricingTable.order.includes("learning-disability"),
  JSON.stringify(pricingTable.headers)
);
check(
  "each procedure row links to a verified-quote request and no competitor reference prices are published",
  pricingTable.actionLinks.length === 13 && pricingTable.actionLinks.every((h) => h.startsWith("/book?procedure=")) &&
    !/TMTC|Med Tour to Cure|£3,399|£13,999|£4,599/.test(await prp.locator("main").innerText())
);

const lockedFilters = await prp.evaluate(() => ({
  currency: document.querySelector("#price-currency")?.disabled,
  priceType: document.querySelector("#price-type")?.disabled,
}));
check("currency and price-type filters stay locked until verified prices exist", lockedFilters.currency === true && lockedFilters.priceType === true, JSON.stringify(lockedFilters));

await prp.locator("#price-search").fill("knee");
await prp.waitForTimeout(350);
const searchState = await prp.evaluate(() => ({
  rows: document.querySelectorAll("table.compare-table tbody tr[data-condition]").length,
  live: (document.querySelector('[role="status"]')?.textContent || "").replace(/\s+/g, " ").trim(),
  clear: Array.from(document.querySelectorAll("button")).some((b) => /Clear filters/.test(b.textContent || "")),
}));
check(
  "pricing search narrows the table, announces the count and offers a reset",
  searchState.rows === 1 && /Showing 1 of 13 procedures/.test(searchState.live) && searchState.clear,
  JSON.stringify(searchState)
);
await prp.getByRole("button", { name: "Clear filters" }).click();
await prp.waitForTimeout(300);
const resetState = await prp.evaluate(() => ({
  rows: document.querySelectorAll("table.compare-table tbody tr[data-condition]").length,
  value: document.querySelector("#price-search")?.value,
}));
check("clear filters restores all 13 procedures", resetState.rows === 13 && resetState.value === "", JSON.stringify(resetState));

await prp.selectOption("#price-specialty", "Orthopaedics");
await prp.waitForTimeout(300);
const orthoRows = await prp.locator("table.compare-table tbody tr[data-condition]").count();
check("specialty filter narrows to the two orthopaedic procedures", orthoRows === 2, `rows=${orthoRows}`);
await prp.getByRole("button", { name: "Clear filters" }).click();
await prp.waitForTimeout(250);
await prp.selectOption("#price-status", "pilot");
await prp.waitForTimeout(300);
const pilotRows = await prp.locator("table.compare-table tbody tr[data-condition]").count();
check("pathway-stage filter narrows to the single pilot candidate", pilotRows === 1, `rows=${pilotRows}`);
await prp.getByRole("button", { name: "Clear filters" }).click();
await prp.waitForTimeout(250);

const rulesText = await prp.locator("#rules").innerText();
check(
  "pricing rules publish scope, type, currency/date, request-not-zero, savings and eligibility limits",
  [
    "Same procedure, same scope",
    "Never mix product types",
    "Show currency and date",
    "Missing means request, not zero",
    "Savings need verified comparability",
    "Complex care never implies eligibility",
    "Indicative until confirmed",
  ].every((t) => rulesText.includes(t))
);
const pricingBody = await prp.locator("main").innerText();
check(
  "pricing page has no internal approval workflow, source register or reviewer fields",
  !/REG-IN|REG-UK|REG-TR|REG-MH|Pending capture|Accessed: not yet|Finance validation|Legal & privacy check|Scheduled re-review|date_published|date_accessed|verification_status|next_review_date|approval workflow|source register/i.test(pricingBody) &&
    (await prp.locator("#workflow, #verification").count()) === 0
);
await prp.locator("#comparison-heading").scrollIntoViewIfNeeded();
await prp.waitForTimeout(600);
await shot(prp, "33-pricing-comparison");
await prp.locator("#quote").scrollIntoViewIfNeeded();
await prp.waitForTimeout(600);
await shot(prp, "33b-pricing-quote-components");
await prctx.close();

// ============================================================ 1c. care pathways
const crctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 1 });
const crp = await crctx.newPage();
attach(crp, "care");
await crp.goto(`${BASE}/care`, { waitUntil: "networkidle" });
await crp.waitForTimeout(900);
await overflow(crp, "care");
const careHero = await crp.locator("main > section").first().innerText();
check(
  "care hero states pilot focus and that this is pathway design, not a live clinical service",
  careHero.includes("Care,") &&
    careHero.includes("continued.") &&
    careHero.includes("East Africa → Bengaluru / Chennai") &&
    /prototype/i.test(careHero) &&
    /not a claim that a clinical service is live/i.test(careHero),
  careHero.slice(0, 500)
);
check("care explorer renders four selectable pathways", (await crp.locator("#pathways button[aria-pressed]").count()) === 4);

const surgicalPanel = await crp.locator("#pathway-panel-surgical").innerText();
check(
  "surgical pathway covers admission, recovery, clinician-signed fit-to-fly and home follow-up",
  ["Partner-confirmed dates", "Fit-to-fly", "Home follow-up", "Outcome review"].every((t) => surgicalPanel.includes(t)) &&
    /licensed, privileged clinician/i.test(surgicalPanel)
);

await crp.getByRole("button", { name: /Recovery & fit-to-fly/ }).click();
await crp.waitForTimeout(450);
const recoveryPanel = await crp.locator("#pathway-panel-recovery").innerText();
check(
  "recovery pathway is partner-first, assigns observations and fit-to-fly to licensed clinicians and cover to insurer/TPA",
  recoveryPanel.includes("verified recovery partner") &&
    recoveryPanel.includes("Licensed clinical observations") &&
    recoveryPanel.includes("Fit-to-fly sign-off") &&
    recoveryPanel.includes("licensed insurer or TPA") &&
    recoveryPanel.includes("emergency guidance first")
);
await shot(crp, "35-care-recovery");

await crp.getByRole("button", { name: /Child development & mental health/ }).click();
await crp.waitForTimeout(450);
const childPanel = await crp.locator("#pathway-panel-child").innerText();
check(
  "child development & mental-health pathway requires a verified partner, guardian consent, child assent and safeguarding",
  childPanel.includes("verified multidisciplinary partner") &&
    childPanel.includes("Guardian consent + child assent") &&
    childPanel.includes("Safeguarding & crisis escalation") &&
    childPanel.includes("school collaboration only with specific consent") &&
    childPanel.includes("named safeguarding lead")
);
await shot(crp, "35b-care-child-pathway");

const careMain = await crp.locator("main").innerText();
check(
  "care page publishes plain-language principles, emergency guidance and exception handling only",
  [
    /Care delivered by licensed partners/i,
    /A coordinator is not a clinician/i,
    /No AI diagnosis, prescription or automated decisions/i,
    /Complication cover only through a licensed insurer or TPA/i,
    /One validated thing at a time/i,
    /we are calling you/i,
    /Refund request/i,
    /Consent withdrawal/i,
    /not an emergency service|emergency services/i,
  ].every((re) => re.test(careMain)) &&
    !/Stop \/ expand gates|EXPANSION_GATES|Board-approved learning|negative margin|maker-checker|ledger/i.test(careMain)
);
await crp.locator("#pathways").scrollIntoViewIfNeeded();
await crp.waitForTimeout(500);
await shot(crp, "35c-care-pathways");
await crctx.close();

// ============================================================ 1d. pricing + care mobile
const prmctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const prm = await prmctx.newPage();
attach(prm, "pricing-mobile");
await prm.goto(`${BASE}/pricing`, { waitUntil: "networkidle" });
await prm.waitForTimeout(900);
await overflow(prm, "pricing-mobile");
const mobilePricing = await prm.evaluate(() => {
  const cards = Array.from(document.querySelectorAll("[data-condition-card]"));
  const visibleCards = cards.filter((c) => c.getBoundingClientRect().height > 0);
  const table = document.querySelector(".compare-table");
  const tableVisible = !!table && table.getBoundingClientRect().height > 0;
  const cells = cards.flatMap((c) => Array.from(c.querySelectorAll(".price-cell")));
  const amounts = cells.map((c) => c.querySelector(".price-amount")?.textContent.trim());
  const ctasVisible = cards.every((c) => {
    const l = c.querySelector('a[href^="/book?procedure="]');
    return !!l && l.getBoundingClientRect().height > 0;
  });
  return {
    cards: cards.length,
    visibleCards: visibleCards.length,
    tableVisible,
    cells: cells.length,
    allRequest: amounts.length === 39 && amounts.every((t) => t === "Request a verified quote"),
    ctasVisible,
  };
});
check(
  "pricing mobile swaps the table for 13 procedure cards, all in request state with a booking CTA",
  mobilePricing.cards === 13 &&
    mobilePricing.visibleCards === 13 &&
    mobilePricing.tableVisible === false &&
    mobilePricing.cells === 39 &&
    mobilePricing.allRequest &&
    mobilePricing.ctasVisible,
  JSON.stringify(mobilePricing)
);
await shot(prm, "34-mobile-pricing");

await prm.goto(`${BASE}/care`, { waitUntil: "networkidle" });
await prm.waitForTimeout(900);
await overflow(prm, "care-mobile");
await prm.getByRole("button", { name: /Child development & mental health/ }).click();
await prm.waitForTimeout(450);
const mobileCarePanel = await prm.locator("#pathway-panel-child").innerText();
check(
  "care mobile explorer keeps all pathways reachable and the child-safeguarding content visible",
  (await prm.locator("#pathways button[aria-pressed]").count()) === 4 &&
    mobileCarePanel.includes("verified multidisciplinary partner") &&
    mobileCarePanel.includes("Guardian consent + child assent")
);
await shot(prm, "34b-mobile-care");
await prmctx.close();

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
await bp.getByRole("button", { name: /Comfort/ }).first().click();
await bp.waitForTimeout(400);
await shot(bp, "10b-book-step1-changed");
await bp.getByRole("button", { name: /See my itemised quote/ }).click();
await bp.waitForSelector("text=Indicative estimate checked", { timeout: 15000 });
await bp.waitForTimeout(500);
await overflow(bp, "book-step2");
await shot(bp, "11-book-step2");
await bp.getByRole("button", { name: /Continue to my details/ }).click();
await bp.waitForTimeout(400);
// submit empty first to see validation
await bp.getByRole("button", { name: /Request a verified quote/ }).last().click();
await bp.waitForTimeout(400);
await shot(bp, "12-book-step3-validation");
await bp.fill("#name", "Amina Wanjiku");
await bp.fill("#email", "amina.ui@example.com");
await bp.fill("#phone", "+254 700 123 456");
await bp.fill("#nationality", "Kenya");
await bp.locator('input[type="checkbox"]').check();
await bp.waitForTimeout(300);
await shot(bp, "12b-book-step3-filled");
await bp.getByRole("button", { name: /Request a verified quote/ }).last().click();
await bp.waitForURL(/\/case\/NX-/, { timeout: 20000 });
const caseUrl = new URL(bp.url());
const caseRef = caseUrl.pathname.split("/").pop();
const caseToken = caseUrl.searchParams.get("token");
console.log("created case", caseRef);
await bp.waitForLoadState("networkidle");
await bp.waitForTimeout(800);
await overflow(bp, "patient-case");
const newPortalText = await bp.locator("body").innerText();
check(
  "patient portal uses patient-facing quote and timeline with no internal payment or provider copy",
  newPortalText.includes("Your quote") &&
    newPortalText.includes("Hospital charges") &&
    newPortalText.includes("Nexura care coordination") &&
    newPortalText.includes("Travel & stay") &&
    newPortalText.includes("Taxes & other applicable charges") &&
    newPortalText.includes("Indicative quote prepared") &&
    !/Reservation hold|refundable reservation|currency reserve|demo|commission|Priya|Vaidya|Kaveri|Sanjeevani|10% fee|6% handling/i.test(newPortalText),
  newPortalText.slice(0, 500),
);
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
const staffLoginText = await sp.locator("body").innerText();
check(
  "staff login page is minimal with no demo accounts, credentials or internal role explanations",
  staffLoginText.includes("Staff sign in.") &&
    !/Demo accounts|ops@nexura|admin@nexura|finance@nexura|NexuraDemo|Enter the console|permanent ledger|password-hashing|signed session|role separation/i.test(staffLoginText),
  staffLoginText.slice(0, 400),
);
await sp.fill("#email", "ops@nexura.health");
await sp.fill("#password", "NexuraDemo#2026");
await sp.getByRole("button", { name: /^Sign in$/ }).click();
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
await sp.getByRole("button", { name: /^Sign in$/ }).click();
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
await ap.fill("#email", "admin@nexura.health");
await ap.fill("#password", "NexuraDemo#2026");
await ap.getByRole("button", { name: /^Sign in$/ }).click();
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
await pp.fill("#email", "partner@demo-clinic.health");
await pp.fill("#password", "NexuraDemo#2026");
await pp.getByRole("button", { name: /^Sign in$/ }).click();
await pp.waitForURL(/\/staff$/, { timeout: 15000 });
await pp.waitForTimeout(1400);
await shot(pp, "31-staff-partner-tenant-dashboard");

// staff mobile
const smctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const smp = await smctx.newPage();
attach(smp, "staff-mobile");
await smp.goto(`${BASE}/staff/login`, { waitUntil: "networkidle" });
await smp.fill("#email", "ops@nexura.health");
await smp.fill("#password", "NexuraDemo#2026");
await smp.getByRole("button", { name: /^Sign in$/ }).click();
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
