import test from "node:test";
import assert from "node:assert/strict";
import { publicPatientView } from "../lib/patient-portal.ts";

const raw = {
  case: {
    ref: "NX-2612-999",
    patientName: "Test Patient",
    corridor: "East Africa",
    procedureId: "knee",
    procedureName: "Total knee replacement",
    hospitalId: "kaveri-ortho",
    hospitalName: "Kaveri Orthopaedic Centre",
    hospitalCity: "Chennai",
    travelTier: "essential",
    companions: 1,
    departureCity: "Nairobi, Kenya",
    stage: "quote_shared",
    coordinator: "Priya Nair",
    createdAt: "2026-12-26T10:00:00.000Z",
    priority: "normal",
    tariffUsd: 4200,
    platformFeeUsd: 420,
    travelUsd: 1786.64,
    visaUsd: 240,
    fxUsd: 63,
    totalUsd: 6709.64,
    fxCapPct: 1.5,
    commissionUsd: 420,
  },
  documents: [
    {
      id: 1,
      name: "Passport bio page",
      category: "Identity",
      status: "verified",
      required: 1,
      uploaded_at: "2026-12-26T10:05:00.000Z",
      verified_at: "2026-12-26T10:10:00.000Z",
      verified_by: "Priya Nair",
      rejection_reason: null,
    },
  ],
  events: [
    { id: 5, type: "payment_hold", title: "Refundable reservation hold authorised (demo)", detail: "$500 via licensed payment partner (demo) — no real charge", actor: "Patient", created_at: "2026-12-26T10:01:00.000Z" },
    { id: 4, type: "note_added", title: "Coordinator note added", detail: "Internal note visible to the care team only", actor: "Priya Nair", created_at: "2026-12-26T10:02:00.000Z" },
    { id: 3, type: "quote_shared", title: "Itemised quote issued", detail: "$6,709 · platform fee $420 · currency reserve capped at 1.5%", actor: "Nexura", created_at: "2026-12-26T10:00:00.000Z" },
    { id: 2, type: "refund_failed", title: "Refund payout failed", detail: "$250.00 · Cancelled · Beneficiary name mismatch at the aggregator", actor: "Priya Nair", created_at: "2026-12-26T10:03:00.000Z" },
    { id: 1, type: "privacy_requested", title: "Erasure of personal data requested", detail: "Requested from the patient portal; an admin must review and process it.", actor: "Patient", created_at: "2026-12-26T10:04:00.000Z" },
  ],
  messages: [
    { id: 1, sender_role: "patient", sender_name: "Test Patient", body: "Hello", created_at: "2026-12-26T10:05:00.000Z" },
    { id: 2, sender_role: "care_team", sender_name: "Priya Nair", body: "We have your reports.", created_at: "2026-12-26T10:06:00.000Z" },
  ],
  refunds: [
    { id: 1, amount_usd: 250, reason: "Cancelled", status: "failed", requested_at: "2026-12-26T10:03:00.000Z", updated_at: "2026-12-26T10:04:00.000Z", failure_reason: "Beneficiary name mismatch at the aggregator" },
  ],
  consents: [{ id: 1, version: "v2.0-demo", purposes: "Care coordination; Clinical review", granted_at: "2026-12-26T10:00:00.000Z" }],
  visa: { required: true, type: "e-Medical visa", validity: "1 year from grant" },
};

test("patient portal view strips internal provider, coordinator, payment and margin data", () => {
  const view = publicPatientView(raw);
  const json = JSON.stringify(view);
  assert.doesNotMatch(json, /Kaveri|Priya|commission|hospitalName|"coordinator":|payments|ledger|reservation hold|currency reserve|v2\.0-demo|Beneficiary|aggregator|Internal note|privacy admin/i);
  assert.equal(view.case.hospitalCity, "Chennai");
  assert.equal(view.case.totalUsd, 6709.64);
  assert.equal(view.case.visaRequired, true);
  assert.deepEqual(Object.keys(view.case).sort(), [
    "companions", "corridor", "createdAt", "departureCity", "hospitalCity", "patientName",
    "platformFeeUsd", "procedureId", "procedureName", "ref", "stage", "tariffUsd", "totalUsd",
    "travelTier", "travelUsd", "visaRequired", "visaUsd",
  ]);
});

test("patient portal timeline and thread use plain-language, patient-facing labels", () => {
  const view = publicPatientView(raw);
  assert.deepEqual(view.events.map((e) => e.type), ["quote_shared", "refund_failed", "privacy_requested"]);
  assert.equal(view.events[0].title, "Indicative quote prepared");
  assert.match(view.events[0].detail, /\$6,647 indicative total/);
  assert.equal(view.events[0].actor, "Nexura");
  assert.equal(view.events[1].detail, "We could not complete this refund automatically. Our care team will contact you.");
  assert.equal(view.events[2].actor, "You");
  assert.equal(view.messages[1].sender_name, "Care coordinator");
  assert.equal(view.messages[0].sender_name, "Test Patient");
  assert.equal(view.documents[0].verified_by, "Care team");
  assert.equal(view.consents[0].purposes, "Care coordination; Clinical review");
  assert.equal("version" in view.consents[0], false);
  assert.equal(view.refunds[0].status, "failed");
  assert.equal("failure_reason" in view.refunds[0], false);
});
