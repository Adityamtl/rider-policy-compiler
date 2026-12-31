import { describe, expect, it } from "vitest";
import { AMBIGUITIES, BASE_RULES } from "../src/core/bundle";
import { buildCertificate, canonicalJson, sha256Hex } from "../src/core/certificate";
import { BOOK_CLAIMS } from "../src/core/claims";
import { composeBundle, type DecisionMap } from "../src/core/compose";
import { evaluateClaim } from "../src/core/engine";
import { ALL_SECTIONS, POLICY_DOCUMENTS } from "../src/core/policy";

const ALL_RULES = [...BASE_RULES, ...AMBIGUITIES.flatMap((a) => a.options.flatMap((o) => o.resolutionRules))];
const SECTION_BY_ID = new Map(ALL_SECTIONS.map((s) => [s.id, s]));

const BUSINESS_OPTIONS = ["replace", "stack"] as const;
const THEFT_OPTIONS = ["e2_controls", "exclusion_controls"] as const;
const DECIDED_COMBOS: DecisionMap[] = BUSINESS_OPTIONS.flatMap((business) =>
  THEFT_OPTIONS.map((theft) => ({ "amb-business-limit": business, "amb-vehicle-theft": theft })),
);
const ALL_MAPS: DecisionMap[] = [
  {},
  ...BUSINESS_OPTIONS.map((business) => ({ "amb-business-limit": business })),
  ...THEFT_OPTIONS.map((theft) => ({ "amb-vehicle-theft": theft })),
  ...DECIDED_COMBOS,
];

describe("rulebook invariants", () => {
  it("uses globally unique rule, section and document ids", () => {
    expect(new Set(ALL_RULES.map((r) => r.id)).size).toBe(ALL_RULES.length);
    expect(new Set(ALL_SECTIONS.map((s) => s.id)).size).toBe(ALL_SECTIONS.length);
    expect(new Set(POLICY_DOCUMENTS.map((d) => d.id)).size).toBe(POLICY_DOCUMENTS.length);
    expect(ALL_RULES).toHaveLength(18);
    expect(BASE_RULES).toHaveLength(14);
  });

  it("resolves every citation to a real section in the right document and verbatim text", () => {
    for (const rule of ALL_RULES) {
      expect(rule.sources.length, `${rule.id} has no citations`).toBeGreaterThan(0);
      for (const cite of rule.sources) {
        const section = SECTION_BY_ID.get(cite.sectionId);
        expect(section, `${rule.id} cites missing section ${cite.sectionId}`).toBeDefined();
        expect(section!.docId, `${rule.id} cites ${cite.sectionId} under the wrong document`).toBe(cite.docId);
        expect(cite.quote.length, `${rule.id} has an empty quote`).toBeGreaterThan(0);
        expect(section!.text.includes(cite.quote), `${rule.id} quote is not verbatim in ${cite.sectionId}`).toBe(true);
      }
    }
  });

  it("composes bundles and certificates independent of decision-map key order", () => {
    const a: DecisionMap = { "amb-business-limit": "replace", "amb-vehicle-theft": "exclusion_controls" };
    const b: DecisionMap = { "amb-vehicle-theft": "exclusion_controls", "amb-business-limit": "replace" };
    expect(composeBundle(a).version).toBe(composeBundle(b).version);
    expect(composeBundle(a).version).toContain("d.business-limit.replace");
    expect(composeBundle(a).version).toContain("d.vehicle-theft.exclusion_controls");
    expect(JSON.stringify(composeBundle(a).rules)).toBe(JSON.stringify(composeBundle(b).rules));
    expect(buildCertificate(a, []).digest).toBe(buildCertificate(b, []).digest);
  });
});

describe("certificate and canonical hashing", () => {
  it("matches known SHA-256 vectors and canonicalizes object key order", () => {
    expect(sha256Hex("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    expect(sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(canonicalJson({ b: 1, a: { d: 2, c: [3, { z: 0, y: 1 }] } })).toBe(
      canonicalJson({ a: { c: [3, { y: 1, z: 0 }], d: 2 }, b: 1 }),
    );
    expect(sha256Hex(canonicalJson({ b: 1, a: 2 }))).toBe(sha256Hex(canonicalJson({ a: 2, b: 1 })));
  });

  it("issues a stable, unique digest for the open bundle and each of the four decided combinations", () => {
    const open = buildCertificate({}, []);
    expect(open.allGatesPassed).toBe(true);
    expect(open.status).toBe("certified_with_open_decisions");
    expect(open.ruleCount).toBe(14);
    expect(open.baseRuleCount).toBe(14);
    expect(open.decisionRuleCount).toBe(0);
    expect(open.gates).toHaveLength(6);
    expect(buildCertificate({}, []).digest).toBe(open.digest);

    const digests = new Set<string>([open.digest]);
    for (const combo of DECIDED_COMBOS) {
      const cert = buildCertificate(combo, []);
      expect(cert.allGatesPassed, `${JSON.stringify(combo)} should pass all gates`).toBe(true);
      expect(cert.status).toBe("certified");
      expect(cert.ruleCount).toBe(16);
      expect(cert.baseRuleCount).toBe(14);
      expect(cert.decisionRuleCount).toBe(2);
      expect(cert.openAmbiguities).toEqual([]);
      expect(buildCertificate(combo, []).digest, "certificate must be deterministic").toBe(cert.digest);
      expect(digests.has(cert.digest), "distinct readings must produce distinct digests").toBe(false);
      digests.add(cert.digest);
    }
    expect(digests.size).toBe(5);
  });
});

describe("book-wide kernel invariants", () => {
  it("keeps every payout a non-negative integer bounded by the claim across all decision states", () => {
    expect(BOOK_CLAIMS).toHaveLength(120);
    for (const decisions of ALL_MAPS) {
      const composed = composeBundle(decisions);
      const ruleIds = new Set(composed.rules.map((r) => r.id));
      const counts = { covered: 0, denied: 0, needs_review: 0 };

      for (const claim of BOOK_CLAIMS) {
        const result = evaluateClaim(claim, decisions);
        const where = `${claim.id} under ${composed.version}`;
        counts[result.decision] += 1;

        expect(Number.isInteger(result.payout), `${where}: payout must be integer cents`).toBe(true);
        expect(result.payout, `${where}: payout must be non-negative`).toBeGreaterThanOrEqual(0);
        expect(result.payout, `${where}: payout cannot exceed the claimed amount`).toBeLessThanOrEqual(claim.amount);
        expect(result.claimed, `${where}: claimed amount must be preserved`).toBe(claim.amount);
        expect(result.bundleVersion, `${where}: bundle version stamp`).toBe(composed.version);

        for (const step of result.trace) {
          expect(ruleIds.has(step.ruleId), `${where}: trace references rule ${step.ruleId} not in composed bundle`).toBe(true);
        }
        for (const cite of result.citations) {
          const section = SECTION_BY_ID.get(cite.sectionId);
          expect(section, `${where}: citation references missing section ${cite.sectionId}`).toBeDefined();
          expect(section!.text.includes(cite.quote), `${where}: non-verbatim citation in ${cite.sectionId}`).toBe(true);
        }

        if (result.decision === "needs_review") {
          expect(result.payout, `${where}: review must pay $0`).toBe(0);
          expect(result.trace, `${where}: no coverage rules may run before the ambiguity gate`).toEqual([]);
          expect(result.appliedGrant, `${where}: no grant may be applied on review`).toBeUndefined();
          expect(result.capsApplied, `${where}: no caps may apply on review`).toEqual([]);
          expect(result.activeExclusions, `${where}: no exclusions may apply on review`).toEqual([]);
          expect(result.ambiguity, `${where}: review must name the ambiguity`).toBeDefined();
          expect(result.citations.length, `${where}: clauses in tension must be attached`).toBeGreaterThan(0);
        } else if (result.decision === "denied") {
          expect(result.payout, `${where}: denial must pay $0`).toBe(0);
        } else {
          const grant = result.appliedGrant;
          expect(grant, `${where}: covered claim needs applied grant arithmetic`).toBeDefined();
          const expected = Math.max(0, Math.min(claim.amount, grant!.capLimit) - grant!.deductible);
          expect(result.payout, `${where}: payout formula`).toBe(expected);
          expect(grant!.capLimit, `${where}: effective limit cannot exceed grant limit`).toBeLessThanOrEqual(grant!.limit);
        }
      }

      expect(counts.covered + counts.denied + counts.needs_review, `${composed.version}: all claims classified`).toBe(120);
      if (decisions["amb-business-limit"] && decisions["amb-vehicle-theft"]) {
        expect(counts.needs_review, `${composed.version}: no review claims once both decisions are recorded`).toBe(0);
      }
    }
  });

  it("holds exactly the unresolved ambiguity-triggered claims in the open bundle", () => {
    const open = BOOK_CLAIMS.map((c) => evaluateClaim(c, {}));
    const review = open.filter((r) => r.decision === "needs_review");
    expect(review).toHaveLength(16);
    expect(new Set(review.map((r) => r.ambiguity?.id))).toEqual(new Set(["amb-business-limit", "amb-vehicle-theft"]));
    expect(review.reduce((sum, r) => sum + r.claimed, 0)).toBe(5_873_000);
    expect(open.filter((r) => r.decision === "covered")).toHaveLength(80);
    expect(open.filter((r) => r.decision === "denied")).toHaveLength(24);
    expect(open.reduce((sum, r) => sum + r.payout, 0)).toBe(26_613_100);
  });
});
