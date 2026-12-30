import { cite } from "./bundle";
import { composeBundle, type DecisionMap } from "./compose";
import { usd } from "./money";
import { describePred, evalPred } from "./predicates";
import type {
  Citation,
  Claim,
  EvaluationResult,
  GrantSpec,
  PolicyBundle,
  Rule,
  RuleTrace,
} from "./types";

/**
 * Rider deterministic decision kernel.
 *
 * No model calls, no network, no randomness, no wall-clock reads.
 * Semantics:
 *   1. Any unresolved ambiguity whose trigger matches routes the claim to a
 *      named human decision. The kernel never guesses.
 *   2. Matching exclusions defeat coverage unless neutralised by a matching
 *      override or a grant that explicitly replaces that exclusion.
 *   3. Exactly one grant must be active. Overlapping grants fail closed to
 *      needs_review rather than double-paying.
 *   4. The grant's limit is reduced by every matching cap rule that targets it.
 *   5. payout = max(0, min(claimed, effective limit) - deductible).
 */

function dedupeCitations(citations: Citation[]): Citation[] {
  const seen = new Set<string>();
  const out: Citation[] = [];
  for (const c of citations) {
    const key = `${c.docId}|${c.sectionId}|${c.quote}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(c);
    }
  }
  return out;
}

function grantLimit(grant: GrantSpec, claim: Claim): number {
  return grant.limit.kind === "fixed" ? grant.limit.amount : claim.scheduledItem?.value ?? 0;
}

export function evaluateClaim(
  claim: Claim,
  decisions: DecisionMap = {},
  bundle: PolicyBundle["rules"] | null = null,
  bundleMeta?: { version?: string },
): EvaluationResult {
  const composed = composeBundle(decisions);
  const rules = bundle ?? composed.rules;
  const version = bundleMeta?.version ?? composed.version;
  const trace: RuleTrace[] = [];

  const baseResult = {
    claimId: claim.id,
    claimed: claim.amount,
    bundleVersion: version,
  } as const;

  // 1. Ambiguity gate — before any rule can dispose of the claim.
  for (const ambiguity of composed.unresolvedAmbiguities) {
    const check = evalPred(ambiguity.trigger, claim);
    if (check.value) {
      const clauses = dedupeCitations(ambiguity.clauses);
      return {
        ...baseResult,
        decision: "needs_review",
        headline: `Needs review — ${ambiguity.title}`,
        payout: 0,
        capsApplied: [],
        activeExclusions: [],
        neutralizedExclusions: [],
        ambiguity: { id: ambiguity.id, title: ambiguity.title, question: ambiguity.question },
        trace,
        citations: clauses,
        gates: ["Ambiguity routed to a named human decision", "No payout computed before interpretation is recorded"],
      };
    }
  }

  // Evaluate every rule once.
  const evaluated = rules.map((rule) => ({ rule, matched: evalPred(rule.when, claim).value }));
  const matched = evaluated.filter((e) => e.matched).map((e) => e.rule);

  const grantRules = matched.filter((r) => r.stage === "grant" && r.grant);
  const overrideRules = matched.filter((r) => r.stage === "override" && r.override);
  const excludeRules = matched.filter((r) => r.stage === "exclude" && r.exclude);
  const limitRules = matched.filter((r) => r.stage === "limit" && r.limit);

  const neutralizedBy = new Map<string, string>(); // exclusion id -> rule id that neutralized it
  for (const r of grantRules) {
    for (const exId of r.grant?.neutralizes ?? []) neutralizedBy.set(exId, r.id);
  }
  for (const r of overrideRules) {
    for (const exId of r.override?.neutralizes ?? []) neutralizedBy.set(exId, r.id);
  }

  // Trace: grants first, then overrides and limits, then exclusions.
  for (const r of grantRules) {
    trace.push({
      ruleId: r.id,
      ruleTitle: r.title,
      stage: r.stage,
      matched: true,
      role: "grant",
      effect: describeGrant(r),
      sources: r.sources,
      decisionId: r.decisionId,
    });
  }
  for (const r of overrideRules) {
    trace.push({
      ruleId: r.id,
      ruleTitle: r.title,
      stage: r.stage,
      matched: true,
      role: "override",
      effect: r.override?.label ?? "Overrides exclusions",
      sources: r.sources,
      decisionId: r.decisionId,
    });
  }
  for (const r of limitRules) {
    const targetsActive = grantRules.some((g) => r.limit?.target === g.grant?.id || r.limit?.target === "all");
    trace.push({
      ruleId: r.id,
      ruleTitle: r.title,
      stage: r.stage,
      matched: true,
      role: targetsActive ? "limit" : "not_applicable",
      effect: targetsActive
        ? `${r.limit?.label ?? "Cap"} — limit capped at ${usd(r.limit?.max ?? 0)}`
        : "Condition matched, but no active grant to cap",
      sources: r.sources,
      decisionId: r.decisionId,
    });
  }
  for (const r of excludeRules) {
    const exId = r.exclude?.id ?? r.id;
    const by = neutralizedBy.get(exId);
    trace.push({
      ruleId: r.id,
      ruleTitle: r.title,
      stage: r.stage,
      matched: true,
      role: by ? "neutralized" : "exclude",
      effect: by
        ? `${r.exclude?.label ?? "Exclusion"} — neutralised by ${by}`
        : `Excludes the loss — ${r.exclude?.label ?? r.title}`,
      sources: r.sources,
      decisionId: r.decisionId,
    });
  }

  const activeExclusions = excludeRules
    .filter((r) => !neutralizedBy.has(r.exclude?.id ?? r.id))
    .map((r) => ({ ruleId: r.id, label: r.exclude?.label ?? r.title }));
  const neutralizedExclusions = excludeRules
    .filter((r) => neutralizedBy.has(r.exclude?.id ?? r.id))
    .map((r) => ({ ruleId: r.id, label: r.exclude?.label ?? r.title, by: neutralizedBy.get(r.exclude?.id ?? r.id) ?? "" }));

  const firingTrace = trace;
  const firingSources = dedupeCitations(
    evaluated.filter((e) => e.matched).flatMap((e) => e.rule.sources),
  );

  // 2. No grant? Denied. Cite exclusions if they explain why.
  if (grantRules.length === 0) {
    const deniedBy = activeExclusions[0];
    return {
      ...baseResult,
      decision: "denied",
      headline: deniedBy ? `Denied — ${deniedBy.label}` : "Denied — no coverage grant applies",
      payout: 0,
      capsApplied: [],
      activeExclusions,
      neutralizedExclusions,
      trace: firingTrace,
      citations: firingSources,
      gates: ["No active grant", "Payout = 0", "Exclusion / no-grant reason recorded"],
    };
  }

  // 3. Exclusions defeat an otherwise active grant.
  if (activeExclusions.length > 0) {
    return {
      ...baseResult,
      decision: "denied",
      headline: `Denied — ${activeExclusions[0].label}`,
      payout: 0,
      capsApplied: [],
      activeExclusions,
      neutralizedExclusions,
      trace: firingTrace,
      citations: firingSources,
      gates: ["Exclusion controls over active grant", "Payout = 0", "Decision trace and citations attached"],
    };
  }

  // 4. Multiple grants fail closed.
  if (grantRules.length > 1) {
    return {
      ...baseResult,
      decision: "needs_review",
      headline: `Needs review — ${grantRules.length} overlapping grants apply`,
      payout: 0,
      capsApplied: [],
      activeExclusions: [],
      neutralizedExclusions,
      trace: firingTrace,
      citations: firingSources,
      gates: ["Overlapping grants fail closed", "No payout computed"],
    };
  }

  // 5. Single grant. Apply caps, then deductible.
  const grantRule = grantRules[0];
  const grant = grantRule.grant as GrantSpec;
  const baseLimit = grantLimit(grant, claim);
  const grantId = grant.id;
  const caps = limitRules
    .filter((r) => r.limit && (r.limit.target === grantId || r.limit.target === "all"))
    .map((r) => ({ ruleId: r.id, label: r.limit?.label ?? r.title, max: r.limit?.max ?? Number.MAX_SAFE_INTEGER }));
  const effectiveLimit = Math.min(baseLimit, ...caps.map((c) => c.max));
  const payout = Math.max(0, Math.min(claim.amount, effectiveLimit) - grant.deductible);

  return {
    ...baseResult,
    decision: "covered",
    headline:
      payout > 0
        ? `Covered — ${usd(payout)} payable under ${grant.label}`
        : `Covered — ${usd(0)} payable (loss is within the deductible or limit)`,
    payout,
    appliedGrant: {
      ruleId: grantRule.id,
      grantId,
      label: grant.label,
      limit: baseLimit,
      capLimit: effectiveLimit,
      deductible: grant.deductible,
    },
    capsApplied: caps,
    activeExclusions: [],
    neutralizedExclusions,
    trace: firingTrace,
    citations: firingSources,
    gates: [
      "Exactly one active grant",
      "Payout = max(0, min(claimed, effective limit) − deductible)",
      "Deductible applied before payment",
      "Payout ≥ 0 and payout ≤ claimed amount",
    ],
  };
}

export function describeGrant(rule: Rule): string {
  const g = rule.grant;
  if (!g) return "";
  const limit = g.limit.kind === "fixed" ? usd(g.limit.amount) : "scheduled item value";
  const neutral = g.neutralizes?.length ? `; replaces ${g.neutralizes.join(", ")}` : "";
  return `Grant ${g.label} — limit ${limit}, deductible ${usd(g.deductible)}${neutral}`;
}

export function describeWhen(rule: Rule): string {
  return describePred(rule.when);
}

export interface BatchRow {
  claim: Claim;
  result: EvaluationResult;
}

export function evaluateBatch(claims: Claim[], decisions: DecisionMap = {}): BatchRow[] {
  return claims.map((claim) => ({ claim, result: evaluateClaim(claim, decisions) }));
}

/** Shared bundle-level citation used by helper modules to keep imports tidy. */
export const RULE_CITE = cite;
