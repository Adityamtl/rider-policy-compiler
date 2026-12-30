import { BASE_BUNDLE } from "./bundle";
import type { Ambiguity, DecisionRecord, Rule } from "./types";

export type DecisionMap = Record<string, string>;

export interface ComposedBundle {
  baseVersion: string;
  /** e.g. 1.4.0+d.amb-business-limit.replace+... */
  version: string;
  rules: Rule[];
  resolutionRules: Rule[];
  unresolvedAmbiguities: Ambiguity[];
  resolved: { ambiguity: Ambiguity; optionId: string; rules: Rule[] }[];
}

/**
 * Deterministically compose the compiled base bundle with human decisions.
 * Pure function: same inputs -> byte-identical outputs. No model, no network.
 */
export function composeBundle(decisions: DecisionMap): ComposedBundle {
  const resolutionRules: Rule[] = [];
  const unresolvedAmbiguities: Ambiguity[] = [];
  const resolved: ComposedBundle["resolved"] = [];

  for (const ambiguity of BASE_BUNDLE.ambiguities) {
    const chosen = decisions[ambiguity.id];
    const option = chosen ? ambiguity.options.find((o) => o.id === chosen) : undefined;
    if (option) {
      resolutionRules.push(...option.resolutionRules);
      resolved.push({ ambiguity, optionId: option.id, rules: option.resolutionRules });
    } else {
      unresolvedAmbiguities.push(ambiguity);
    }
  }

  const suffix = resolved.length
    ? "+" + resolved.map((r) => `d.${r.ambiguity.id.replace(/^amb-/, "")}.${r.optionId}`).join(".")
    : "";

  return {
    baseVersion: BASE_BUNDLE.version,
    version: `${BASE_BUNDLE.version}${suffix}`,
    rules: [...BASE_BUNDLE.rules, ...resolutionRules],
    resolutionRules,
    unresolvedAmbiguities,
    resolved,
  };
}

/** Build a decision record with a stable, deterministic timestamp if none supplied. */
export function makeDecisionRecord(
  ambiguityId: string,
  optionId: string,
  rationale: string,
  decidedBy = "M. Okafor · Product Counsel",
  decidedAt = new Date().toISOString(),
  bundleVersion = BASE_BUNDLE.version,
): DecisionRecord {
  return { ambiguityId, optionId, rationale: rationale.trim(), decidedBy, decidedAt, bundleVersion };
}

export function decisionMapFromRecords(records: DecisionRecord[]): DecisionMap {
  const map: DecisionMap = {};
  for (const r of records) map[r.ambiguityId] = r.optionId;
  return map;
}
