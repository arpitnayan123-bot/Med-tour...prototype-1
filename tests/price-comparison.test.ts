import test from "node:test";
import assert from "node:assert/strict";
import {
  CONDITION_STATUS_LABEL,
  CONDITION_STATUS_NOTE,
  PRICE_CONDITIONS,
  PRICE_COUNTRIES,
  PRICE_COUNTRY_CODES,
  PRICE_DATA_REVIEWED,
  PRICE_DISCLAIMER,
  PRICE_RULES,
  PRICE_SPECIALTIES,
  PRICE_TYPE_LABEL,
  REQUEST_QUOTE_LABEL,
  formatVerifiedAmount,
  getPriceCondition,
  isVerifiedPrice,
  parseAmountInput,
  pricePublicationStats,
  type PriceCell,
} from "../lib/price-comparison.ts";
import { PRICE_APPROVAL_STEPS, SOURCE_REGISTER_FIELDS, VERIFICATION_REGISTER } from "../lib/pricing-governance.ts";

test("catalogue covers 13 procedures across UK, Turkey and India", () => {
  assert.equal(PRICE_CONDITIONS.length, 13);
  assert.equal(PRICE_COUNTRIES.length, 3);
  assert.deepEqual(PRICE_COUNTRY_CODES, ["UK", "TR", "IN"]);
  assert.deepEqual(
    PRICE_COUNTRIES.map((c) => [c.code, c.currency]),
    [
      ["UK", "GBP"],
      ["TR", "TRY"],
      ["IN", "INR"],
    ],
  );
  assert.equal(new Set(PRICE_CONDITIONS.map((c) => c.id)).size, 13);
  assert.equal(PRICE_CONDITIONS.length * PRICE_COUNTRY_CODES.length, 39);

  for (const condition of PRICE_CONDITIONS) {
    assert.ok(condition.name.trim().length > 0, `${condition.id} needs a name`);
    assert.ok(condition.shortName.trim().length > 0, `${condition.id} needs a short name`);
    assert.ok(PRICE_SPECIALTIES.includes(condition.specialty), `${condition.id} specialty must be listed`);
    assert.ok(condition.summary.trim().length > 0, `${condition.id} needs a summary`);
    assert.ok(condition.scopeRequirements.length >= 3, `${condition.id} needs comparability requirements`);
    assert.ok(condition.candidateIncludes.length >= 2, `${condition.id} needs candidate inclusions`);
    assert.ok(condition.candidateExcludes.length >= 2, `${condition.id} needs candidate exclusions`);
    assert.ok(condition.status in CONDITION_STATUS_LABEL);
    assert.ok(CONDITION_STATUS_NOTE[condition.status].length > 0);
    for (const code of PRICE_COUNTRY_CODES) {
      assert.equal(condition.cells[code].country, code, `${condition.id} cell country must match column`);
    }
  }
});

test("no public price is published yet: every cell is an explicit request state, never zero or guessed", () => {
  const stats = pricePublicationStats();
  assert.equal(stats.procedures, 13);
  assert.equal(stats.totalCells, 39);
  assert.equal(stats.publishedCells, 0);
  assert.equal(stats.pendingCells, 39);

  const cells: PriceCell[] = PRICE_CONDITIONS.flatMap((c) =>
    PRICE_COUNTRY_CODES.map((code) => c.cells[code]),
  );
  assert.equal(cells.length, 39);

  for (const cell of cells) {
    assert.equal(cell.amount, null, "missing prices must stay null, never 0");
    assert.equal(cell.verification, "unverified");
    assert.equal(cell.priceType, "final_quote");
    assert.equal(cell.sourceId, null);
    assert.equal(cell.priceDate, null);
    assert.equal(isVerifiedPrice(cell), false);
    assert.ok(cell.note.includes("No verified public price yet"));
  }

  // Serializing the catalogue for a public page must not leak a numeric amount.
  const serialized = JSON.stringify(PRICE_CONDITIONS);
  assert.ok(!/"amount":\s*\d/.test(serialized), "no numeric amount may exist in the public catalogue");
  assert.ok(!/TMTC|Med Tour to Cure|3,399|13,999|4,599/.test(serialized), "competitor reference prices must not be embedded");
});

test("future verified cells require a verified flag and a positive amount", () => {
  const base: PriceCell = {
    country: "UK",
    amount: 3399,
    priceType: "starting_from",
    verification: "verified",
    likeForLike: "yes",
    sourceId: "REG-UK-01",
    priceDate: "2026-12-26",
    note: "Test fixture",
  };
  assert.equal(isVerifiedPrice(base), true);
  assert.equal(isVerifiedPrice({ ...base, verification: "unverified" }), false);
  assert.equal(isVerifiedPrice({ ...base, amount: null }), false);
  assert.equal(isVerifiedPrice({ ...base, amount: 0 }), false);
  assert.equal(isVerifiedPrice({ ...base, amount: -10 }), false);
});

test("formatVerifiedAmount falls back to the request state for anything unusable", () => {
  for (const bad of [null, undefined, 0, -1, -0, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    assert.equal(formatVerifiedAmount(bad, "GBP"), REQUEST_QUOTE_LABEL, `bad amount ${String(bad)}`);
  }
  assert.equal(formatVerifiedAmount(null, "NOT-A-CURRENCY"), REQUEST_QUOTE_LABEL);

  assert.equal(formatVerifiedAmount(3399, "GBP"), "£3,399");
  assert.match(formatVerifiedAmount(75000, "INR"), /75,000/);
  assert.match(formatVerifiedAmount(1200, "TRY"), /1,200/);
  assert.ok(!formatVerifiedAmount(3399, "GBP").includes("Request"));
});

test("parseAmountInput accepts clean positive amounts and rejects bypasses", () => {
  assert.equal(parseAmountInput("£3,399"), 3399);
  assert.equal(parseAmountInput(" 1200.50 "), 1200.5);
  assert.equal(parseAmountInput("₹75,000"), 75000);

  for (const bad of ["", "   ", "0", "0.00", "-50", "£-50", "abc", "12.3.4", "1e5", "12/34", "NaN", "Infinity"]) {
    assert.equal(parseAmountInput(bad), null, `input ${JSON.stringify(bad)} must be rejected`);
  }
});

test("condition stages mark only the knee pathway as the pilot candidate", () => {
  assert.equal(getPriceCondition("knee-replacement")?.status, "pilot");
  assert.equal(getPriceCondition("hip-replacement")?.status, "next");
  assert.equal(getPriceCondition("autism-support")?.status, "future");
  assert.equal(getPriceCondition("adhd-support")?.status, "future");
  assert.equal(getPriceCondition("learning-disability")?.status, "future");
  assert.equal(getPriceCondition("missing"), undefined);
  assert.equal(PRICE_CONDITIONS.filter((c) => c.status === "pilot").length, 1);
});

test("disclaimer, price types, rules, workflow and source register are complete", () => {
  assert.equal(PRICE_DISCLAIMER, "Indicative prices — final quote after clinical review.");
  assert.equal(REQUEST_QUOTE_LABEL, "Request a verified quote");
  assert.equal(PRICE_DATA_REVIEWED, "26 December 2026");

  assert.deepEqual(Object.keys(PRICE_TYPE_LABEL), ["starting_from", "indicative", "package", "final_quote"]);
  for (const label of Object.values(PRICE_TYPE_LABEL)) assert.ok(label.length > 0);

  assert.equal(PRICE_RULES.length, 15);
  const ruleTitles = PRICE_RULES.map((r) => r.title);
  for (const expected of [
    "Same procedure, same scope",
    "Never mix product types",
    "Show currency and date",
    "Missing means request, not zero",
    "Savings need verified comparability",
    "Never rank by price alone",
    "Complex care never implies eligibility",
    "Indicative until confirmed",
  ]) {
    assert.ok(ruleTitles.includes(expected), `missing rule: ${expected}`);
  }
  for (const rule of PRICE_RULES) {
    assert.ok(rule.detail.trim().length > 20, `rule ${rule.title} needs detail`);
  }

  assert.equal(PRICE_APPROVAL_STEPS.length, 8);
  for (const step of PRICE_APPROVAL_STEPS) {
    assert.ok(step.step && step.title && step.owner && step.detail);
  }
  assert.equal(new Set(PRICE_APPROVAL_STEPS.map((s) => s.step)).size, 8);

  for (const field of ["source_id", "date_published", "date_accessed", "currency", "geography", "scope", "verification_status", "verified_by", "next_review_date"]) {
    assert.ok(SOURCE_REGISTER_FIELDS.includes(field), `source register missing ${field}`);
  }

  assert.equal(VERIFICATION_REGISTER.length, 4);
  assert.ok(VERIFICATION_REGISTER.some((s) => s.country === "IN"));
  assert.ok(VERIFICATION_REGISTER.some((s) => s.country === "UK"));
  assert.ok(VERIFICATION_REGISTER.some((s) => s.country === "TR"));
  for (const source of VERIFICATION_REGISTER) {
    assert.equal(source.status, "pending");
    assert.equal(source.accessed, null);
    assert.ok(source.id.startsWith("REG-"));
    assert.ok(source.nextStep.length > 0);
  }
});
