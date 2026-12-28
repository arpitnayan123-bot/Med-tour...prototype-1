import test from "node:test";
import assert from "node:assert/strict";
import {
  MARKET_BENCHMARKS,
  MARKET_BENCHMARK_CHECKED,
  MARKET_BENCHMARK_COUNTRIES,
  formatBenchmarkMoney,
  getMarketBenchmark,
  isFromPrice,
  type BenchmarkCountryCode,
} from "../lib/market-benchmarks.ts";

const EXPECTED_IDS = ["knee-replacement", "hip-replacement", "cabg", "angioplasty"];
const COUNTRY_CURRENCY: Record<BenchmarkCountryCode, string> = { UK: "GBP", TR: "EUR", IN: "INR" };

test("market benchmarks cover four procedures across three markets with real positive figures", () => {
  assert.equal(MARKET_BENCHMARK_CHECKED, "28 December 2026");
  assert.deepEqual(MARKET_BENCHMARK_COUNTRIES.map((c) => [c.code, c.currency]), [
    ["UK", "GBP"],
    ["TR", "EUR"],
    ["IN", "INR"],
  ]);
  assert.deepEqual(MARKET_BENCHMARKS.map((b) => b.id), EXPECTED_IDS);
  assert.equal(MARKET_BENCHMARKS.length * MARKET_BENCHMARK_COUNTRIES.length, 12);
  assert.equal(new Set(MARKET_BENCHMARKS.map((b) => b.id)).size, EXPECTED_IDS.length);

  for (const benchmark of MARKET_BENCHMARKS) {
    assert.ok(benchmark.name.trim() && benchmark.shortName.trim() && benchmark.detail.trim(), `${benchmark.id} copy`);
    for (const country of MARKET_BENCHMARK_COUNTRIES) {
      const cell = benchmark.cells[country.code];
      assert.ok(cell, `${benchmark.id} missing ${country.code}`);
      assert.equal(cell.country, country.code);
      assert.equal(cell.currency, COUNTRY_CURRENCY[country.code]);
      assert.ok(cell.basisLabel.trim().length > 0, `${benchmark.id}/${country.code} needs a basis label`);
      assert.ok(cell.scopeNote.trim().length > 0, `${benchmark.id}/${country.code} needs a scope note`);
      if (cell.amount.kind === "single") {
        assert.ok(cell.amount.amount > 0, `${benchmark.id}/${country.code} must be positive`);
      } else {
        assert.ok(cell.amount.min > 0 && cell.amount.max > cell.amount.min, `${benchmark.id}/${country.code} range`);
      }
    }
  }
});

test("benchmark basis labels stay honest about 'from', estimated and range figures", () => {
  for (const benchmark of MARKET_BENCHMARKS) {
    assert.equal(benchmark.cells.TR.basis, "from_package");
    assert.equal(isFromPrice(benchmark.cells.TR), true);
    assert.match(benchmark.cells.TR.basisLabel, /^From\b/);
    assert.equal(benchmark.cells.IN.basis, "published_range");
    assert.equal(benchmark.cells.IN.amount.kind, "range");
    assert.equal(isFromPrice(benchmark.cells.IN), false);
  }
  const uk = Object.fromEntries(MARKET_BENCHMARKS.map((b) => [b.id, b.cells.UK]));
  assert.equal(uk["knee-replacement"].basis, "average_guide");
  assert.equal(uk["hip-replacement"].basis, "average_guide");
  assert.equal(uk["cabg"].basis, "estimated_package");
  assert.equal(uk["angioplasty"].basis, "from_guide");
  assert.equal(isFromPrice(uk["angioplasty"]), true);
  assert.equal(isFromPrice(uk["knee-replacement"]), false);
});

test("benchmark formatting keeps the original currency without converting", () => {
  assert.equal(formatBenchmarkMoney(16914, "GBP"), "£16,914");
  assert.equal(formatBenchmarkMoney(12000, "EUR"), "€12,000");
  assert.equal(formatBenchmarkMoney(150000, "INR"), "₹1,50,000");
  assert.equal(formatBenchmarkMoney(230000, "INR"), "₹2,30,000");
  assert.equal(formatBenchmarkMoney(28510, "GBP"), "£28,510");
});

test("public benchmark data carries no source names, URLs or zero placeholders", () => {
  const json = JSON.stringify(MARKET_BENCHMARKS);
  assert.doesNotMatch(
    json,
    /Nuffield|Ramsay|Cleveland|Acibadem|Acıbadem|Yashoda|Pristyn|Spire|Bupa|Circle|http|www\.|\.com|\.co\.uk/i,
  );
  assert.doesNotMatch(json, /"amount":0\b|"min":0\b|"max":0\b/);
  assert.equal(getMarketBenchmark("knee-replacement")?.name, "Knee replacement");
  assert.equal(getMarketBenchmark("missing"), undefined);
});
