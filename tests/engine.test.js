import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { evaluateProgram, evaluateAll, profileLevels } from "../src/engine.js";

const here = dirname(fileURLToPath(import.meta.url));
const programs = JSON.parse(readFileSync(join(here, "..", "data", "programs.json"), "utf8"));
const byId = (id) => programs.find((p) => p.id === id);

const baseProfile = {
  eu: true, nato: true, associated: false, france: true,
  size: "sme", euControlled: true, sector: "dual-use",
  projectType: "r&d", trl: 5, partners: 1, countries: 1, needs: ["grant"],
};

test("database is valid and complete", () => {
  assert.equal(programs.length, 23);
  for (const p of programs) {
    assert.ok(p.id && p.name && p.eligibility && p.eligibility.levels.length, `program ${p.id} missing fields`);
    assert.ok(p.eligibility.needs.length, `program ${p.id} has no needs`);
  }
});

test("every program has a full presentation block", () => {
  const ids = new Set(programs.map((p) => p.id));
  for (const p of programs) {
    assert.ok(typeof p.objective === "string" && p.objective.length > 20, `${p.id} missing objective`);
    assert.ok(Array.isArray(p.conditions) && p.conditions.length > 0, `${p.id} missing conditions`);
    assert.ok(Array.isArray(p.exclusions) && p.exclusions.length > 0, `${p.id} missing exclusions`);
    assert.ok(Array.isArray(p.related) && p.related.length > 0, `${p.id} missing related programs`);
    for (const r of p.related) assert.ok(ids.has(r), `${p.id} references unknown program ${r}`);
  }
});

test("profileLevels maps country flags", () => {
  assert.deepEqual(profileLevels({ eu: true, nato: true, france: true }), ["eu", "nato", "france"]);
  assert.deepEqual(profileLevels({ nato: true, associated: true }), ["nato", "associated"]);
});

test("EDF matches a French EU-controlled SME consortium with grant need", () => {
  const profile = { ...baseProfile, partners: 3, countries: 3 };
  const r = evaluateProgram(byId("edf"), profile);
  assert.equal(r.eligible, true);
  assert.ok(r.score > 0);
});

test("EDF rejects small consortia, non-EU-controlled firms and high TRL", () => {
  const small = evaluateProgram(byId("edf"), { ...baseProfile, partners: 2, countries: 2 });
  assert.equal(small.eligible, false);
  assert.ok(small.failed.some((f) => f.field === "partners"));
  assert.ok(small.failed.some((f) => f.field === "countries"));

  const notControlled = evaluateProgram(byId("edf"), { ...baseProfile, euControlled: false, partners: 3, countries: 3 });
  assert.equal(notControlled.eligible, false);
  assert.ok(notControlled.failed.some((f) => f.field === "ownership"));

  const highTrl = evaluateProgram(byId("edf"), { ...baseProfile, trl: 9, partners: 3, countries: 3 });
  assert.equal(highTrl.eligible, false);
  assert.ok(highTrl.failed.some((f) => f.field === "trl"));
});

test("EDF is not available to a NATO-only country", () => {
  const r = evaluateProgram(byId("edf"), { ...baseProfile, eu: false, france: false, nato: true, partners: 3, countries: 3 });
  assert.equal(r.eligible, false);
  assert.ok(r.failed.some((f) => f.field === "geography"));
});

test("DIANA matches a NATO dual-use startup seeking acceleration", () => {
  const profile = { eu: false, nato: true, associated: false, france: false, size: "micro", euControlled: false,
    sector: "dual-use", projectType: "innovation", trl: 5, partners: 1, countries: 1, needs: ["acceleration", "grant"] };
  const r = evaluateProgram(byId("diana"), profile);
  assert.equal(r.eligible, true);
});

test("DIANA is not available to an EU-only country", () => {
  const profile = { ...baseProfile, nato: false, needs: ["grant"] };
  const r = evaluateProgram(byId("diana"), profile);
  assert.equal(r.eligible, false);
});

test("NSPA is a channel-only match for market access, not a grant", () => {
  const profile = { ...baseProfile, needs: ["market_access"], projectType: "procurement" };
  const r = evaluateProgram(byId("nspa"), profile);
  assert.equal(r.eligible, true);
  assert.equal(byId("nspa").channelOnly, true);
});

test("SAFE is indirect and requires a loan need", () => {
  const r = evaluateProgram(byId("safe"), { ...baseProfile, needs: ["loan"], projectType: "production" });
  assert.equal(r.eligible, true);
  assert.equal(byId("safe").indirect, true);
  const noLoan = evaluateProgram(byId("safe"), { ...baseProfile, needs: ["grant"], projectType: "production" });
  assert.equal(noLoan.eligible, false);
});

test("CEF military mobility matches infrastructure projects", () => {
  const r = evaluateProgram(byId("cef-military-mobility"), { ...baseProfile, projectType: "infrastructure" });
  assert.equal(r.eligible, true);
});

test("NSIP matches NATO infrastructure / host nation support", () => {
  const r = evaluateProgram(byId("nsip"), { ...baseProfile, sector: "defense", projectType: "infrastructure", needs: ["market_access", "grant"] });
  assert.equal(r.eligible, true);
});

test("French national schemes require France", () => {
  const r = evaluateProgram(byId("france-rapid"), { ...baseProfile, france: false, eu: true, nato: true });
  assert.equal(r.eligible, false);
  const ok = evaluateProgram(byId("france-rapid"), baseProfile);
  assert.equal(ok.eligible, true);
});

test("evaluateAll ranks matches and separates near misses", () => {
  const profile = { ...baseProfile, partners: 3, countries: 3, needs: ["grant", "loan"] };
  const { matches, nearMisses, excluded } = evaluateAll(programs, profile);
  assert.ok(matches.length > 0);
  for (let i = 1; i < matches.length; i++) assert.ok(matches[i - 1].score >= matches[i].score);
  assert.ok(nearMisses.every((r) => r.failed.length <= 2));
  assert.ok(excluded.every((r) => r.failed.length > 2));
  assert.equal(matches.length + nearMisses.length + excluded.length, programs.length);
});
