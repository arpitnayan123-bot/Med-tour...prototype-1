import test from "node:test";
import assert from "node:assert/strict";
import {
  CARE_PATHWAYS,
  CARE_PRINCIPLES,
  EXCEPTION_PATHS,
  PATHWAY_STATUS_LABEL,
  getCarePathway,
} from "../lib/care-pathways.ts";
import { EXPANSION_GATES } from "../lib/care-governance.ts";

test("four care pathways exist with explicit build statuses", () => {
  assert.deepEqual(
    CARE_PATHWAYS.map((p) => p.id),
    ["surgical", "recovery", "chronic", "child"],
  );
  assert.equal(new Set(CARE_PATHWAYS.map((p) => p.id)).size, 4);

  for (const pathway of CARE_PATHWAYS) {
    assert.ok(pathway.name && pathway.kicker && pathway.summary);
    assert.ok(pathway.onlineFirst.length > 20);
    assert.ok(pathway.inCountry.length > 20);
    assert.ok(pathway.beforeOpening.length > 20);
    assert.ok(pathway.status in PATHWAY_STATUS_LABEL);
    assert.ok(pathway.statusLabel.length > 0);
    assert.ok(pathway.steps.length >= 6, `${pathway.id} needs its full pathway`);
    for (const step of pathway.steps) {
      assert.ok(step.title.trim().length > 0);
      assert.ok(step.owner.trim().length > 0, `${pathway.id} step ${step.title} needs an owner`);
      assert.ok(step.detail.trim().length > 0);
    }
  }

  assert.equal(getCarePathway("surgical")?.status, "prototype");
  assert.equal(getCarePathway("recovery")?.status, "prototype");
  assert.equal(getCarePathway("chronic")?.status, "planned");
  assert.equal(getCarePathway("child")?.status, "planned");
  assert.equal(getCarePathway("missing"), undefined);
});

test("surgical pathway includes partner-confirmed admission, recovery milestones, clinician-signed fit-to-fly and home follow-up", () => {
  const surgical = getCarePathway("surgical")!;
  const text = JSON.stringify(surgical);
  for (const needle of [
    "Enquiry received",
    "Documents",
    "Local review",
    "Specialist plan",
    "Three options",
    "Consent",
    "Visa file",
    "Travel plan",
    "Admission & treatment",
    "Recovery milestones",
    "Fit-to-fly",
    "Home follow-up",
    "Outcome review",
  ]) {
    assert.ok(surgical.steps.some((s) => s.title === needle), `surgical pathway missing ${needle}`);
  }
  assert.match(text, /Partner-confirmed dates and discharge summary only/);
  assert.match(text, /credentialed clinician/i);
  assert.match(text, /ppo/);
  assert.match(text, /never invents clinical details/i);
});

test("recovery pathway uses verified partners with licensed observations, escalation and insurance-only complication cover", () => {
  const recovery = getCarePathway("recovery")!;
  const text = JSON.stringify(recovery);
  assert.match(text, /Named recovery partner/i);
  assert.match(text, /verified recovery partner/i);
  assert.match(text, /only a credentialed, privileged clinician can sign/i);
  assert.match(text, /unsigned case never shows/i);
  assert.match(text, /licensed insurer or TPA/);
  assert.match(text, /trigger a human check/i);
  assert.match(text, /emergency guidance first/i);
  assert.ok(recovery.steps.some((s) => s.title === "Fit-to-fly sign-off"));
  assert.ok(recovery.steps.some((s) => s.title === "Complication support"));
});

test("chronic care starts with one validated condition and never delegates prescribing or decisions to automation", () => {
  const chronic = getCarePathway("chronic")!;
  const text = JSON.stringify(chronic);
  assert.match(chronic.beforeOpening, /one validated condition/i);
  assert.match(text, /Only the prescriber changes medication/i);
  assert.match(text, /never generates a prescription/i);
  assert.match(text, /human clinician — never an automated decision/i);
  assert.match(text, /subscription clarity|Subscription clarity/i);
});

test("child development and mental health require a verified partner, guardian consent, child assent and safeguarding", () => {
  const child = getCarePathway("child")!;
  const text = JSON.stringify(child);
  assert.match(child.beforeOpening, /verified multidisciplinary partner/i);
  assert.match(child.summary, /verified multidisciplinary partner/i);
  assert.match(child.summary, /guardian consent/i);
  assert.match(child.summary, /age-appropriate child assent/i);
  assert.match(child.summary, /safeguarding/i);
  assert.match(text, /Two separate records/i);
  assert.match(text, /Only with specific consent/i);
  assert.match(text, /every sharing event records recipient, content and date/i);
  assert.match(text, /Named safeguarding lead/i);
  assert.ok(child.steps.some((s) => s.title === "Guardian consent + child assent"));
  assert.ok(child.steps.some((s) => s.title === "Safeguarding & crisis escalation"));
});

test("care principles encode the non-negotiable safety and trust rules", () => {
  const principles = CARE_PRINCIPLES.map((p) => `${p.title} ${p.detail}`).join("\n");
  assert.ok(CARE_PRINCIPLES.length >= 8);
  for (const pattern of [
    /care-first, online where appropriate/i,
    /coordinator is not a clinician/i,
    /fit-to-fly is signed by a clinician/i,
    /No AI diagnosis, prescription or automated decisions/i,
    /Complication cover only through a licensed insurer or TPA/i,
    /Care delivered by licensed partners/i,
    /One validated thing at a time/i,
    /Guardians and children are protected/i,
    /Evidence before claims/i,
  ]) {
    assert.match(principles, pattern);
  }
  for (const principle of CARE_PRINCIPLES) {
    assert.ok(principle.title.trim() && principle.detail.trim());
  }
});

test("internal expansion gates stay in the staff governance module and exception paths use plain patient language", () => {
  assert.equal(EXPANSION_GATES.length, 5);
  for (const gate of EXPANSION_GATES) {
    assert.ok(gate.gate && gate.green && gate.amber && gate.red, `gate ${gate.gate} incomplete`);
  }
  assert.deepEqual(EXPANSION_GATES.map((g) => g.gate), ["Demand", "Partner quality", "Clinical readiness", "Patient experience", "Unit economics"]);

  assert.equal(EXCEPTION_PATHS.length, 7);
  const byTrigger = new Map(EXCEPTION_PATHS.map((e) => [e.trigger, e]));
  assert.match(byTrigger.get("Worsening symptoms or red flags")!.action, /Emergency guidance is shown first/i);
  assert.match(byTrigger.get("Worsening symptoms or red flags")!.action, /a clinician is alerted/i);
  assert.match(byTrigger.get("Safeguarding concern")!.action, /safeguarding lead/i);
  assert.match(byTrigger.get("Complication")!.action, /licensed clinician/i);
  assert.match(byTrigger.get("Complication")!.action, /insurer or TPA/i);
  assert.match(byTrigger.get("Consent withdrawal")!.action, /Future processing/i);
  assert.match(byTrigger.get("Refund request")!.action, /refund decision|itemised quote/i);
  for (const path of EXCEPTION_PATHS) {
    assert.ok(path.action && path.patientSees);
  }
});
