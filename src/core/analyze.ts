import { BOOK_CLAIMS, LEGACY_BOOK, explainDisagreement, type DeltaExplanation } from "./claims";
import { composeBundle, type DecisionMap } from "./compose";
import { evaluateClaim } from "./engine";
import { BASE_BUNDLE, cite } from "./bundle";
import { applyLevers, changedLevers, DEFAULT_LEVERS, type Levers } from "./levers";
import type { Claim, EvaluationResult, Finding, LegacyOutcome, MutationReport } from "./types";
import { runMutations } from "./mutate";

export interface DisagreementRow {
  claim: Claim;
  result: EvaluationResult;
  legacy: LegacyOutcome;
  explanation: DeltaExplanation;
}

export interface BookAnalysis {
  total: number;
  counts: { covered: number; denied: number; needs_review: number };
  legacyCounts: { paid: number; denied: number };
  enginePaid: number;
  legacyPaid: number;
  /** Claims where Rider pays less than legacy (including $0 on review). */
  paidDelta: number;
  totalClaimed: number;
  needsReviewClaimed: number;
  disagreements: DisagreementRow[];
  legacyDefects: number;
  openDecisions: number;
  rows: DisagreementRow[];
}

export function analyzeBook(decisions: DecisionMap = {}): BookAnalysis {
  const counts = { covered: 0, denied: 0, needs_review: 0 };
  const legacyCounts = { paid: 0, denied: 0 };
  const rows: DisagreementRow[] = [];
  const disagreements: DisagreementRow[] = [];
  let enginePaid = 0;
  let legacyPaid = 0;
  let totalClaimed = 0;
  let needsReviewClaimed = 0;

  for (const claim of BOOK_CLAIMS) {
    const result = evaluateClaim(claim, decisions);
    const legacy = LEGACY_BOOK[claim.id];
    const explanation = explainDisagreement(claim, result.decision, result.payout, legacy, decisions);
    counts[result.decision]++;
    legacyCounts[legacy.decision]++;
    enginePaid += result.payout;
    legacyPaid += legacy.payout;
    totalClaimed += claim.amount;
    if (result.decision === "needs_review") needsReviewClaimed += claim.amount;
    const row: DisagreementRow = { claim, result, legacy, explanation };
    rows.push(row);
    if (explanation.kind !== "none") disagreements.push(row);
  }

  return {
    total: BOOK_CLAIMS.length,
    counts,
    legacyCounts,
    enginePaid,
    legacyPaid,
    paidDelta: enginePaid - legacyPaid,
    totalClaimed,
    needsReviewClaimed,
    disagreements,
    legacyDefects: rows.filter((r) => r.explanation.kind === "legacy_defect").length,
    openDecisions: rows.filter((r) => r.explanation.kind === "open_decision").length,
    rows,
  };
}

export interface AdversaryReport {
  findings: Finding[];
  mutation: MutationReport;
}

/** Build the adversarial review findings deterministically from the compiled bundle. */
export function runAdversary(): AdversaryReport {
  const mutation = runMutations();
  const findings: Finding[] = [];

  for (const amb of BASE_BUNDLE.ambiguities) {
    findings.push({
      id: `F-${amb.id}`,
      kind: "ambiguity",
      severity: "high",
      title: amb.title,
      detail: amb.whyItMatters,
      status: "decision_required",
      ruleIds: [],
      citations: amb.clauses,
    });
  }

  // Each ambiguity should have a real witness in the golden suite.
  findings[0].witnessClaimId = "G21";
  findings[1].witnessClaimId = "G17";

  findings.push({
    id: "F-precedence-ca1",
    kind: "precedence",
    severity: "medium",
    title: "State amendatory endorsement narrows an endorsement in two opposing directions",
    detail:
      "CA-1 removes E3 coverage entirely for apartments above the second story (G08) but only caps it at $2,500 for two-story apartment buildings (G09). A single amendment therefore produces both an exclusion and a limit. The compiled bundle models both, and neither reaches a three-story townhouse (G10) or Washington (G30).",
    status: "resolved",
    witnessClaimId: "G09",
    ruleIds: ["ca1_backup_apartment_exclusion", "ca1_backup_two_story_cap"],
    citations: [
      cite("CA-1", "CA-1-II", "For policies in California, Endorsement E3 does not apply to an apartment unit located above the second story of a building."),
      cite("CA-1", "CA-1-III", "For an apartment unit in a two-story building, the most we will pay under Endorsement E3 is $2,500 per loss."),
    ],
  });

  findings.push({
    id: "F-boundary-e1",
    kind: "boundary",
    severity: "medium",
    title: "E1 limit ambiguity switches on only above $2,500 claimed",
    detail:
      "At exactly $2,500 claimed with E1 attached (G24), replacement and stacking produce the same $2,250 payout, so the kernel needs no interpretation. At $2,500.01 or more (G21), payouts diverge by $500 and Rider routes to review. G20 pins the below-threshold case.",
    status: "decision_required",
    witnessClaimId: "G24",
    ruleIds: ["res_business_cap_2500", "res_business_cap_3000"],
    citations: BASE_BUNDLE.ambiguities[0]?.clauses ?? [],
  });

  findings.push({
    id: "F-deductible-ordering",
    kind: "boundary",
    severity: "medium",
    title: "Money special limit ($200) sits below the $250 deductible",
    detail:
      "A $500 cash loss in a fire is covered (G04) but pays $0 because the $200 special limit is exhausted by the $250 deductible. The kernel reports this as covered at $0 rather than denied, keeping the distinction between coverage and payment.",
    status: "resolved",
    witnessClaimId: "G04",
    ruleIds: ["base_money_cap"],
    citations: [
      cite("HR-100", "HR-C-3", "(a) $200 for money, bullion, and securities;"),
      cite("HR-100", "HR-C-4", "A deductible of $250 applies to each loss covered under Coverage C."),
    ],
  });

  findings.push({
    id: "F-e3-replaces-x2",
    kind: "precedence",
    severity: "medium",
    title: "E3 replaces Exclusion X2 only for water backup, not for flood",
    detail:
      "E3 neutralises X2 for water backup and adds a separate flood exclusion (¶4). The kernel confirms G07 pays under E3, G11 remains denied for flood even with E3 attached, and CA-1 then overrides E3 for California apartment risks.",
    status: "resolved",
    witnessClaimId: "G11",
    ruleIds: ["e3_water_backup", "e3_excl_flood", "ca1_backup_apartment_exclusion"],
    citations: [
      cite("E3", "E3-I", "This coverage replaces Exclusion X2 of the Base Form."),
      cite("E3", "E3-IV", "We do not cover loss caused by flood, surface water, or water entering from outside the building."),
      cite("CA-1", "CA-1-II", "For policies in California, Endorsement E3 does not apply to an apartment unit located above the second story of a building."),
    ],
  });

  findings.push({
    id: "F-mutation",
    kind: "mutation",
    severity: mutation.survived > 0 ? "high" : "low",
    title: mutation.survived === 0 ? `All ${mutation.total} seeded rule mutants killed` : `${mutation.survived} rule mutants survived`,
    detail:
      mutation.survived === 0
        ? `Deductibles, limits, exclusions, overrides and every human-decision resolution rule were mutated one at a time. The ${BOOK_CLAIMS.length}-claim book is not used for mutation — only the golden suite is.`
        : mutation.mutants.filter((m) => m.status === "survived").map((m) => m.id).join(", "),
    status: mutation.survived === 0 ? "resolved" : "open",
    ruleIds: [],
    citations: [],
  });

  return { findings, mutation };
}

export interface OptionImpact {
  optionId: string;
  label: string;
  claimsAffected: number;
  covered: number;
  denied: number;
  needsReview: number;
  paid: number;
  deltaVsOpen: number;
}

/** Compare each resolution option for one ambiguity against leaving it undecided. */
export function optionImpacts(ambiguityId: string, currentDecisions: DecisionMap = {}): OptionImpact[] {
  const amb = BASE_BUNDLE.ambiguities.find((a) => a.id === ambiguityId);
  if (!amb) return [];
  const open = analyzeBook(currentDecisions);
  const openById = new Map(open.rows.map((r) => [r.claim.id, r.result]));
  return amb.options.map((option) => {
    const proposed: DecisionMap = { ...currentDecisions, [ambiguityId]: option.id };
    const impact = analyzeBook(proposed);
    let claimsAffected = 0;
    for (const row of impact.rows) {
      const prev = openById.get(row.claim.id);
      if (!prev) continue;
      if (prev.decision !== row.result.decision || prev.payout !== row.result.payout) claimsAffected++;
    }
    return {
      optionId: option.id,
      label: option.label,
      claimsAffected,
      covered: impact.counts.covered,
      denied: impact.counts.denied,
      needsReview: impact.counts.needs_review,
      paid: impact.enginePaid,
      deltaVsOpen: impact.enginePaid - open.enginePaid,
    };
  });
}

export interface ImpactRange {
  ambiguityId: string;
  minPaid: number;
  maxPaid: number;
  claimsAtStake: number;
  claimsAtStakeAmount: number;
}

/** For each open ambiguity, compute the dollar range between its most and least generous option. */
export function impactRanges(decisions: DecisionMap = {}): ImpactRange[] {
  const open = analyzeBook(decisions);
  const ranges: ImpactRange[] = [];
  for (const amb of BASE_BUNDLE.ambiguities) {
    if (decisions[amb.id]) continue;
    const impacts = optionImpacts(amb.id, decisions);
    if (impacts.length === 0) continue;
    const minPaid = Math.min(...impacts.map((i) => i.paid));
    const maxPaid = Math.max(...impacts.map((i) => i.paid));
    const atStakeRows = open.rows.filter((r) => r.result.ambiguity?.id === amb.id);
    ranges.push({
      ambiguityId: amb.id,
      minPaid,
      maxPaid,
      claimsAtStake: atStakeRows.length,
      claimsAtStakeAmount: atStakeRows.reduce((s, r) => s + r.claim.amount, 0),
    });
  }
  return ranges;
}

export interface SandboxRow {
  claim: Claim;
  before: EvaluationResult;
  after: EvaluationResult;
  changed: boolean;
  delta: number;
}

export interface SandboxAnalysis {
  levers: Levers;
  changedLevers: (keyof Levers)[];
  total: number;
  countsBefore: { covered: number; denied: number; needs_review: number };
  countsAfter: { covered: number; denied: number; needs_review: number };
  paidBefore: number;
  paidAfter: number;
  deltaPaid: number;
  changedCount: number;
  decisionFlips: number;
  changedRows: SandboxRow[];
  topMovers: SandboxRow[];
  allRows: SandboxRow[];
}

/**
 * Re-price the entire 120-claim book under sandbox levers with the same
 * deterministic kernel. Decisions already recorded stay in force.
 */
export function analyzeSandbox(decisions: DecisionMap, levers: Levers): SandboxAnalysis {
  const composed = composeBundle(decisions);
  const baseRules = composed.rules;
  const leverRules = applyLevers(baseRules, levers);
  const countsBefore = { covered: 0, denied: 0, needs_review: 0 };
  const countsAfter = { covered: 0, denied: 0, needs_review: 0 };
  let paidBefore = 0;
  let paidAfter = 0;
  let changedCount = 0;
  let decisionFlips = 0;
  const allRows: SandboxRow[] = [];

  for (const claim of BOOK_CLAIMS) {
    const before = evaluateClaim(claim, decisions, baseRules, { version: composed.version });
    const after = evaluateClaim(claim, decisions, leverRules, { version: `${composed.version}+sandbox` });
    countsBefore[before.decision]++;
    countsAfter[after.decision]++;
    paidBefore += before.payout;
    paidAfter += after.payout;
    const changed = before.decision !== after.decision || before.payout !== after.payout;
    if (changed) changedCount++;
    if (before.decision !== after.decision) decisionFlips++;
    allRows.push({ claim, before, after, changed, delta: after.payout - before.payout });
  }

  const changedRows = allRows.filter((r) => r.changed);
  const topMovers = [...changedRows].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 6);
  return {
    levers,
    changedLevers: changedLevers(levers),
    total: BOOK_CLAIMS.length,
    countsBefore,
    countsAfter,
    paidBefore,
    paidAfter,
    deltaPaid: paidAfter - paidBefore,
    changedCount,
    decisionFlips,
    changedRows,
    topMovers,
    allRows,
  };
}

/** Evaluate one claim under the current decisions and optional sandbox rules. */
export function evaluateSandboxClaim(claim: Claim, decisions: DecisionMap, levers: Levers): EvaluationResult {
  const composed = composeBundle(decisions);
  const rules = changedLevers(levers).length > 0 ? applyLevers(composed.rules, levers) : composed.rules;
  return evaluateClaim(claim, decisions, rules, { version: changedLevers(levers).length ? `${composed.version}+sandbox` : composed.version });
}

export { DEFAULT_LEVERS };
