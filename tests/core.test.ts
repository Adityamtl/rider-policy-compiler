import { describe, expect, it } from "vitest";
import { GOLDEN_CASES, BOOK_CLAIMS, evaluateLegacy, explainDisagreement } from "../src/core/claims";
import { evaluateClaim } from "../src/core/engine";
import { composeBundle } from "../src/core/compose";
import { checkCitations, verifyBundle, goldenPasses } from "../src/core/verify";
import { runMutations } from "../src/core/mutate";
import { analyzeBook } from "../src/core/analyze";
import { buildCertificate } from "../src/core/certificate";

describe("golden claim suite", () => {
  for (const gc of GOLDEN_CASES) {
    it(`${gc.id} — ${gc.note}`, () => {
      const result = evaluateClaim(gc.claim, gc.decisions ?? {});
      expect(goldenPasses(gc), `${result.headline} | exclusions=${result.activeExclusions.map((e) => e.ruleId).join(",")} | payout=${result.payout}`).toBe(true);
      expect(result.decision, result.headline).toBe(gc.expect.decision);
      if (gc.expect.payout !== undefined) expect(result.payout, result.headline).toBe(gc.expect.payout);
      if (gc.expect.grantId) expect(result.appliedGrant?.grantId, result.headline).toBe(gc.expect.grantId);
      if (gc.expect.exclusions) {
        const active = new Set(result.activeExclusions.map((x) => x.ruleId));
        for (const id of gc.expect.exclusions) expect(active.has(id), `${result.headline} missing active exclusion ${id}`).toBe(true);
      }
    });
  }
});

describe("bundle verification", () => {
  it("every citation quotes its cited section verbatim", () => {
    const report = checkCitations(composeBundle({}).rules);
    expect(report.bad).toEqual([]);
    expect(report.total).toBeGreaterThan(20);
  });

  it("every operative section compiles to a rule and every non-operative section is accounted for", () => {
    const checks = verifyBundle(composeBundle({}).rules);
    const coverage = checks.find((c) => c.id === "coverage");
    expect(coverage?.passed, coverage?.detail).toBe(true);
  });

  it("verification stays green when decisions are composed into the bundle", () => {
    const decisions = { "amb-business-limit": "replace", "amb-vehicle-theft": "exclusion_controls" };
    const gates = verifyBundle(composeBundle(decisions).rules);
    expect(gates.every((g) => g.passed), JSON.stringify(gates.filter((g) => !g.passed))).toBe(true);
    const composed = composeBundle(decisions);
    expect(composed.rules.length).toBe(16);
  });

  it("certificate digest changes when a decision changes and covers composed rules", () => {
    const open = buildCertificate({}, []);
    const decided = buildCertificate(
      { "amb-business-limit": "replace", "amb-vehicle-theft": "exclusion_controls" },
      [],
    );
    expect(open.digest).not.toBe(decided.digest);
    expect(open.allGatesPassed).toBe(true);
    expect(decided.allGatesPassed).toBe(true);
    expect(decided.status).toBe("certified");
    expect(decided.ruleCount).toBe(16);
    expect(open.status).toBe("certified_with_open_decisions");
  });

  it("the golden suite kills every seeded mutant", () => {
    const report = runMutations();
    expect(report.survived, JSON.stringify(report.mutants.filter((m) => m.status === "survived"), null, 2)).toBe(0);
    expect(report.score).toBe(1);
  });

  it("book analysis finds legacy disagreements with explanations", () => {
    const analysis = analyzeBook();
    expect(analysis.total).toBe(BOOK_CLAIMS.length);
    expect(analysis.disagreements.length).toBeGreaterThan(10);
    const legacy = evaluateLegacy(BOOK_CLAIMS[0]);
    expect(legacy.claimId).toBe(BOOK_CLAIMS[0].id);
    expect(explainDisagreement(BOOK_CLAIMS[0], "covered", 0, legacy, {}).kind).toBeTruthy();
  });
});
