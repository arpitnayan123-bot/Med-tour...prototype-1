import test from "node:test";
import assert from "node:assert/strict";
import { computeQuote } from "../lib/pricing.ts";
import { CORRIDORS, HOSPITALS, PROCEDURES, getOffering } from "../lib/catalog.ts";

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

test("canonical example quote is reproducible to the cent", () => {
  const q = computeQuote({
    corridorId: "east-africa",
    procedureId: "cabg",
    hospitalId: "vaidya-cardiac",
    travelTier: "essential",
    companions: 1,
    departureCity: "Nairobi, Kenya",
  });
  assert.equal(q.tariffUsd, 5400);
  assert.equal(q.platformFeeUsd, 540);
  assert.equal(q.commissionUsd, 540);
  assert.equal(q.travelCostUsd, 1685.6);
  assert.equal(q.travelHandlingUsd, 101.14);
  assert.equal(q.travelTotalUsd, 1786.74);
  assert.equal(q.visaUsd, 240);
  assert.equal(q.fxReserveUsd, 119.5);
  assert.equal(q.totalUsd, 8086.24);
  assert.equal(q.dueNowUsd, 500);
});

test("pricing invariants hold across every bookable combination", () => {
  let combos = 0;
  for (const corridor of CORRIDORS) {
    for (const procedure of PROCEDURES) {
      for (const hospital of HOSPITALS) {
        if (!getOffering(hospital.id, procedure.id)) continue;
        for (const travelTier of ["essential", "comfort"] as const) {
          for (let companions = 0; companions <= 2; companions++) {
            const input = { corridorId: corridor.id, procedureId: procedure.id, hospitalId: hospital.id, travelTier, companions };
            const q = computeQuote(input);
            combos++;

            // 10% patient platform fee on tariff; 10% hospital commission disclosed, never added.
            assert.equal(q.platformFeeUsd, round2(q.tariffUsd * 0.1), "platform fee = 10% of tariff");
            assert.equal(q.commissionUsd, round2(q.tariffUsd * 0.1), "commission = 10% of tariff");
            const commissionLine = q.lines.find((l) => l.key === "commission");
            assert.equal(commissionLine?.kind, "info", "commission is informational, not a charge line");

            // Travel at cost + 6% handling.
            assert.equal(q.travelHandlingUsd, round2(q.travelCostUsd * 0.06));
            assert.equal(q.travelTotalUsd, round2(q.travelCostUsd + q.travelHandlingUsd));

            // Visa fee scales with travellers only when a visa is required.
            if (corridor.visa.required) assert.equal(q.visaUsd, round2(corridor.visaFeeUsd * (1 + companions)));
            else assert.equal(q.visaUsd, 0);

            // FX reserve is capped at the corridor ceiling and never exceeds it.
            const subtotal = round2(q.tariffUsd + q.platformFeeUsd + q.travelTotalUsd + q.visaUsd);
            assert.equal(q.fxReserveUsd, round2(subtotal * (corridor.fxCapPct / 100)), "FX reserve on subtotal");
            assert.ok(q.fxReserveUsd <= round2(subtotal * 0.015) + 0.005, "FX reserve never above 1.5%");
            assert.ok(q.fxEffectivePct <= q.fxCapPct + 0.005, "effective FX pct within cap");

            // Total identity: exactly tariff + fee + travel + visa + FX (commission not added).
            assert.equal(q.totalUsd, round2(subtotal + q.fxReserveUsd));
            assert.equal(q.totalUsd, round2(q.tariffUsd + q.platformFeeUsd + q.travelTotalUsd + q.visaUsd + q.fxReserveUsd + 0));
            assert.ok(q.totalUsd > q.tariffUsd);
            // The only percentage markups on the patient are the 10% fee, 6% travel handling and FX ≤ 1.5%,
            // and the commission is never added — so total ≤ (tariff + travel + visa) * 1.20.
            assert.ok(
              q.totalUsd <= round2((q.tariffUsd + q.travelCostUsd + q.visaUsd) * 1.175) + 0.01,
              `no hidden markup: ${q.totalUsd} vs base ${q.tariffUsd + q.travelCostUsd + q.visaUsd}`,
            );

            // Reservation hold never exceeds $500 and never exceeds the total.
            assert.equal(q.dueNowUsd, Math.min(500, q.totalUsd));

            // Contribution = fee + commission + travel handling + FX reserve - variable cost.
            assert.equal(q.contributionUsd, round2(q.platformFeeUsd + q.commissionUsd + q.travelHandlingUsd + q.fxReserveUsd - q.variableCostUsd));

            // Deterministic: same input, same quote.
            assert.deepEqual(computeQuote(input), q);
          }
        }
      }
    }
  }
  assert.ok(combos >= 100, `expected a broad matrix, got ${combos}`);
});

test("companions are clamped to 0..2 and unknown inputs are rejected", () => {
  const base = { corridorId: "gulf", procedureId: "valve", hospitalId: "chennai-heart", travelTier: "comfort" as const };
  const two = computeQuote({ ...base, companions: 2 });
  const many = computeQuote({ ...base, companions: 9 });
  assert.equal(many.totalUsd, two.totalUsd);
  assert.equal(many.input.companions, 2);
  assert.throws(() => computeQuote({ ...base, companions: 0, corridorId: "atlantis" }), /Unknown corridor/);
  assert.throws(() => computeQuote({ ...base, companions: 0, procedureId: "nope" }), /Unknown procedure/);
  assert.throws(() => computeQuote({ ...base, companions: 0, hospitalId: "vaidya-cardiac", procedureId: "knee" }), /does not offer/);
});
