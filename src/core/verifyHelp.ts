import { BASE_RULES, BASE_BUNDLE, AMBIGUITIES } from "./bundle";
import { GOLDEN_CASES } from "./claims";
import { ruleSchema, ambiguitySchema, predSchema } from "./schema";
import { ALL_SECTIONS, POLICY_DOCUMENTS, getSection } from "./policy";
import { runMutations } from "./mutate";
import { evaluateClaim } from "./engine";
import type { GateResult, GoldenCase, Rule } from "./types";

export type { GateResult } from "./types";

export interface CitationIssue {
  ruleId: string;
  docId: string;
  sectionId: string;
  quote: string;
  reason: "unknown_section" | "quote_not_verbatim" | "no_citations";
}

export interface CitationCheck {
  total: number;
  bad: CitationIssue[];
}

export function checkCitations(rules: Rule[]): CitationCheck {
  let total = 0;
  const bad: CitationIssue[] = [];
  for (const rule of rules) {
    if (rule.sources.length === 0) {
      bad.push({ ruleId: rule.id, docId: "-", sectionId: "-", quote: "-", reason: "no_citations" });
      continue;
    }
    for (const c of rule.sources) {
      total++;
      const section = getSection(c.docId, c.sectionId);
      if (!section) {
        bad.push({ ruleId: rule.id, docId: c.docId, sectionId: c.sectionId, quote: c.quote, reason: "unknown_section" });
      } else if (!section.text.includes(c.quote)) {
        bad.push({ ruleId: rule.id, docId: c.docId, sectionId: c.sectionId, quote: c.quote, reason: "quote_not_verbatim" });
      }
    }
  }
  return { total, bad };
}

export function goldenPasses(gc: GoldenCase): boolean {
  const result = evaluateClaim(gc.claim, gc.decisions ?? {});
  const e = gc.expect;
  if (result.decision !== e.decision) return false;
  if (e.payout !== undefined && result.payout !== e.payout) return false;
  if (e.grantId && result.appliedGrant?.grantId !== e.grantId) return false;
  if (e.exclusions) {
    const active = new Set(result.activeExclusions.map((x) => x.ruleId));
    for (const id of e.exclusions) if (!active.has(id)) return false;
  }
  return true;
}

export interface VerifyOptions {
  includeMutation?: boolean;
  includeTests?: boolean;
}

/**
 * Deterministic verification pipeline over a compiled rule set.
 * Gates are computed, never asserted: every number in the UI comes from here.
 */
export function verifyBundle(rules: Rule[], options: VerifyOptions = {}): GateResult[] {
  const includeMutation = options.includeMutation ?? true;
  const includeTests = options.includeTests ?? true;
  const gates: GateResult[] = [];

  // 1. Schema gate — the bundle's rules plus every decision-resolution option.
  // If the caller already passed a composed bundle (with the selected resolution
  // rules), do not append those ids a second time; base-bundle duplicates still fail.
  const allRules = [...rules];
  const seenRuleIds = new Set(allRules.map((r) => r.id));
  for (const resolution of AMBIGUITIES.flatMap((a) => a.options.flatMap((o) => o.resolutionRules))) {
    if (!seenRuleIds.has(resolution.id)) {
      allRules.push(resolution);
      seenRuleIds.add(resolution.id);
    }
  }
  const schemaIssues: string[] = [];
  const ids = new Set<string>();
  for (const rule of allRules) {
    const parsed = ruleSchema.safeParse(rule);
    if (!parsed.success) schemaIssues.push(`${rule.id}: ${parsed.error.issues[0]?.message ?? "invalid"}`);
    if (ids.has(rule.id)) schemaIssues.push(`${rule.id}: duplicate rule id`);
    ids.add(rule.id);
  }
  for (const amb of AMBIGUITIES) {
    const parsed = ambiguitySchema.safeParse(amb);
    if (!parsed.success) schemaIssues.push(`${amb.id}: ${parsed.error.issues[0]?.message ?? "invalid ambiguity"}`);
    if (!predSchema.safeParse(amb.trigger).success) schemaIssues.push(`${amb.id}: invalid trigger predicate`);
  }
  gates.push({
    id: "schema",
    label: "DSL schema",
    kind: "schema",
    passed: schemaIssues.length === 0,
    detail: schemaIssues.length === 0 ? `${allRules.length} rules and ${AMBIGUITIES.length} ambiguities conform to the rule schema.` : schemaIssues.join("; "),
    metric: { value: allRules.length - schemaIssues.length, total: allRules.length, unit: "rules" },
  });

  // 2. Citation lock gate.
  const citation = checkCitations(allRules);
  gates.push({
    id: "citation",
    label: "Citation lock",
    kind: "citation",
    passed: citation.bad.length === 0 && citation.total > 0,
    detail:
      citation.bad.length === 0
        ? `${citation.total} verbatim quotes across ${allRules.length} rules resolve to their cited sections.`
        : `${citation.bad.length} of ${citation.total} citations failed verbatim verification.`,
    metric: { value: citation.total - citation.bad.length, total: citation.total, unit: "quotes" },
  });

  // 3. Clause accounting gate.
  const cited = new Set<string>();
  for (const rule of allRules) for (const c of rule.sources) cited.add(`${c.docId}/${c.sectionId}`);
  const operative = ALL_SECTIONS.filter((s) => s.kind === "operative");
  const uncovered = operative.filter((s) => !cited.has(`${s.docId}/${s.id}`));
  const unaccounted = ALL_SECTIONS.filter((s) => s.kind !== "operative" && !s.dispositionNote);
  const citedNonExistent = [...cited].filter((key) => {
    const [docId, sectionId] = key.split("/");
    return !getSection(docId, sectionId);
  });
  const coveredCount = operative.length - uncovered.length;
  gates.push({
    id: "coverage",
    label: "Clause accounting",
    kind: "coverage",
    passed: uncovered.length === 0 && unaccounted.length === 0 && citedNonExistent.length === 0,
    detail:
      uncovered.length === 0 && unaccounted.length === 0
        ? `${coveredCount}/${operative.length} operative sections compile to rules; ${ALL_SECTIONS.length - operative.length} non-operative sections carry an explicit disposition across ${POLICY_DOCUMENTS.length} documents.`
        : [
            uncovered.length ? `uncovered: ${uncovered.map((s) => s.id).join(", ")}` : "",
            unaccounted.length ? `unaccounted: ${unaccounted.map((s) => s.id).join(", ")}` : "",
            citedNonExistent.length ? `dangling citations: ${citedNonExistent.join(", ")}` : "",
          ]
            .filter(Boolean)
            .join(" · "),
    metric: { value: coveredCount, total: operative.length, unit: "operative sections" },
  });

  // 4. Golden claim suite gate.
  if (includeTests) {
    const failed = GOLDEN_CASES.filter((gc) => !goldenPasses(gc));
    const passed = GOLDEN_CASES.length - failed.length;
    gates.push({
      id: "tests",
      label: "Golden claim suite",
      kind: "test",
      passed: failed.length === 0,
      detail:
        failed.length === 0
          ? `${passed}/${GOLDEN_CASES.length} boundary, endorsement and state-precedence claims pass.`
          : `Failing: ${failed.map((f) => f.id).join(", ")}`,
      metric: { value: passed, total: GOLDEN_CASES.length, unit: "claims" },
    });
  }

  // 5. Mutation score gate.
  if (includeMutation) {
    const mutation = runMutations();
    gates.push({
      id: "mutation",
      label: "Mutation score",
      kind: "mutation",
      passed: mutation.survived === 0 && mutation.total > 0,
      detail: `${mutation.killed}/${mutation.total} seeded rule mutants killed by the golden suite (${(mutation.score * 100).toFixed(0)}%).`,
      metric: { value: mutation.killed, total: mutation.total, unit: "mutants" },
    });
  }

  // 6. Ambiguity gate — uncertainty must stay visible.
  const routingOk = GOLDEN_CASES.filter((gc) => !gc.decisions && gc.expect.decision === "needs_review").every(
    (gc) => evaluateClaim(gc.claim, {}).decision === "needs_review",
  );
  const optionsOk = AMBIGUITIES.every((a) => a.options.length >= 2 && a.options.every((o) => o.resolutionRules.length > 0));
  gates.push({
    id: "ambiguity",
    label: "Ambiguity gate",
    kind: "ambiguity",
    passed: routingOk && optionsOk,
    detail: routingOk && optionsOk
      ? `${AMBIGUITIES.length} contested wordings route matching claims to a named human decision; ${AMBIGUITIES.reduce((n, a) => n + a.options.length, 0)} resolution options are pre-compiled as rules and versioned.`
      : "An ambiguity trigger is not routing or lacks a pre-compiled resolution rule.",
    metric: { value: AMBIGUITIES.length, total: AMBIGUITIES.length, unit: "ambiguities held open" },
  });

  return gates;
}
