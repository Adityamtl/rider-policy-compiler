import { AMBIGUITIES, BASE_RULES } from "./bundle";
import { GOLDEN_CASES, evaluateLegacy, explainDisagreement, type DeltaExplanation } from "./claims";
import type { DecisionMap } from "./compose";
import { evaluateClaim } from "./engine";
import type { Claim, EvaluationResult, GoldenCase, MutantResult, MutationReport, Rule } from "./types";

function passesExpectation(result: EvaluationResult, gc: GoldenCase): boolean {
  const e = gc.expect;
  if (result.decision !== e.decision) return false;
  if (e.payout !== undefined && result.payout !== e.payout) return false;
  if (e.grantId && result.appliedGrant?.grantId !== e.grantId) return false;
  if (e.exclusions) {
    const active = new Set(result.activeExclusions.map((x) => x.ruleId));
    for (const id of e.exclusions) if (!active.has(id)) return false;
  }
  if (e.via) {
    const seen = result.trace.some((t) => t.ruleId === e.via && (t.role === "override" || t.role === "neutralized"));
    if (!seen) return false;
  }
  return true;
}

function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

interface MutantSeed {
  id: string;
  description: string;
  rule: Rule;
}

function seedsFor(original: Rule): MutantSeed[] {
  const seeds: MutantSeed[] = [];
  if (original.stage === "grant" && original.grant) {
    const zero = clone(original);
    zero.grant!.deductible = 0;
    seeds.push({ id: `${original.id}__deductible_zero`, description: `${original.id}: zero out the deductible`, rule: zero });

    const widen = clone(original);
    if (widen.grant!.limit.kind === "fixed") {
      widen.grant!.limit.amount = Math.round(widen.grant!.limit.amount * 1.5);
    } else {
      widen.grant!.limit = { kind: "fixed", amount: 50_000 };
    }
    seeds.push({ id: `${original.id}__limit_widen`, description: `${original.id}: widen the grant limit (fixed limits ×1.5; scheduled value → $500 flat)`, rule: widen });
  }
  if (original.stage === "limit" && original.limit) {
    const disabled = clone(original);
    disabled.when = { op: "false" };
    seeds.push({ id: `${original.id}__disabled`, description: `${original.id}: disable the limit rule`, rule: disabled });
    const widen = clone(original);
    widen.limit!.max = widen.limit!.max * 2;
    seeds.push({ id: `${original.id}__cap_doubled`, description: `${original.id}: double the cap amount`, rule: widen });
  }
  if (original.stage === "exclude" && original.exclude) {
    const disabled = clone(original);
    disabled.when = { op: "false" };
    seeds.push({ id: `${original.id}__disabled`, description: `${original.id}: disable the exclusion`, rule: disabled });
  }
  if (original.stage === "override" && original.override) {
    const disabled = clone(original);
    disabled.when = { op: "false" };
    seeds.push({ id: `${original.id}__disabled`, description: `${original.id}: disable the override`, rule: disabled });
  }
  return seeds;
}

/**
 * Seeded mutation testing over the compiled rule bundle and every decision
 * resolution rule. Each mutant changes exactly one rule dimension and is run
 * against the full golden suite. A mutant is "killed" when any golden claim
 * changes decision, payout, grant, or governing exclusion.
 */
export function runMutations(goldenCases: GoldenCase[] = GOLDEN_CASES): MutationReport {
  const allRules: Rule[] = [
    ...BASE_RULES,
    ...AMBIGUITIES.flatMap((a) => a.options.flatMap((o) => o.resolutionRules)),
  ];
  const mutants: MutantResult[] = [];

  for (const original of allRules) {
    for (const seed of seedsFor(original)) {
      const rules = allRules.map((r) => (r.id === original.id ? seed.rule : r));
      let killedBy: string | undefined;
      for (const gc of goldenCases) {
        const result = evaluateClaim(gc.claim, gc.decisions ?? {}, rules, { version: "mutant" });
        if (!passesExpectation(result, gc)) {
          killedBy = gc.id;
          break;
        }
      }
      mutants.push({
        id: seed.id,
        ruleId: original.id,
        description: seed.description,
        status: killedBy ? "killed" : "survived",
        killedBy,
      });
    }
  }

  const killed = mutants.filter((m) => m.status === "killed").length;
  return {
    total: mutants.length,
    killed,
    survived: mutants.length - killed,
    score: mutants.length ? killed / mutants.length : 1,
    mutants,
  };
}

/** Evaluate one book claim and explain any delta vs the deterministic legacy baseline. */
export function triage(claim: Claim, decisions: DecisionMap): { result: EvaluationResult; legacy: ReturnType<typeof evaluateLegacy>; explanation: DeltaExplanation } {
  const result = evaluateClaim(claim, decisions);
  const legacy = evaluateLegacy(claim);
  const explanation = explainDisagreement(claim, result.decision, result.payout, legacy, decisions);
  return { result, legacy, explanation };
}
