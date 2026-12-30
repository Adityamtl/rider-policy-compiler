import { AMBIGUITIES, BASE_RULES } from "./bundle";
import { GOLDEN_CASES, type DeltaExplanation } from "./claims";
import { checkCitations, goldenPasses, verifyBundle } from "./verifyHelp";
import type { DecisionMap } from "./compose";

// Re-exported so callers can import the whole verification surface from one module.
export { checkCitations, verifyBundle, goldenPasses };
export type { CitationCheck, CitationIssue, GateResult } from "./verifyHelp";
export { runMutations, triage } from "./mutate";

/** Lightweight shape guard used by API routes before trusting a client-supplied decision map. */
export function validDecisions(input: unknown): input is DecisionMap {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  const map = input as Record<string, unknown>;
  for (const ambiguity of AMBIGUITIES) {
    const value = map[ambiguity.id];
    if (value === undefined) continue;
    if (typeof value !== "string") return false;
    if (!ambiguity.options.some((o) => o.id === value)) return false;
  }
  return true;
}

export { BASE_RULES, GOLDEN_CASES, AMBIGUITIES };
export type { DeltaExplanation };
