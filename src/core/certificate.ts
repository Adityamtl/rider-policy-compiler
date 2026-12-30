import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { BASE_BUNDLE } from "./bundle";
import { PRODUCT } from "./policy";
import { composeBundle, type DecisionMap } from "./compose";
import { verifyBundle } from "./verifyHelp";
import type { DecisionRecord, GateResult, Rule } from "./types";

/** Deterministic JSON serialisation: object keys sorted recursively, no whitespace. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).filter((k) => obj[k] !== undefined).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`).join(",")}}`;
}

export function sha256Hex(text: string): string {
  return bytesToHex(sha256(utf8ToBytes(text)));
}

export interface CertificateGate {
  id: string;
  label: string;
  kind: GateResult["kind"];
  passed: boolean;
  detail: string;
  metric?: GateResult["metric"];
}

export interface CertificateData {
  title: string;
  product: {
    carrier: string;
    name: string;
    code: string;
    line: string;
    effective: string;
    jurisdiction: string;
  };
  version: string;
  baseVersion: string;
  issuedAt: string;
  status: "certified" | "certified_with_open_decisions";
  statusLabel: string;
  digest: string;
  decisionsDigest: string;
  ruleCount: number;
  baseRuleCount: number;
  decisionRuleCount: number;
  gates: CertificateGate[];
  allGatesPassed: boolean;
  openAmbiguities: { id: string; title: string; question: string; scope: string }[];
  decisions: (DecisionRecord & { ambiguityTitle: string; optionLabel: string })[];
  scope: {
    inScope: string[];
    outOfScope: string[];
    modeledPerils: string[];
  };
  rules: Rule[];
  decisionsMap: DecisionMap;
}

export function buildCertificate(decisions: DecisionMap, records: DecisionRecord[]): CertificateData {
  const composed = composeBundle(decisions);
  const gates = verifyBundle(composed.rules).map<CertificateGate>((g) => ({
    id: g.id,
    label: g.label,
    kind: g.kind,
    passed: g.passed,
    detail: g.detail,
    metric: g.metric,
  }));
  const digestInput = {
    productId: BASE_BUNDLE.productId,
    version: composed.version,
    decisions,
    rules: composed.rules,
    gates: gates.map((g) => ({ id: g.id, passed: g.passed, metric: g.metric ?? null })),
  };
  const digest = sha256Hex(canonicalJson(digestInput));
  const decisionsDigest = sha256Hex(canonicalJson(decisions));
  const openAmbiguities = composed.unresolvedAmbiguities.map((a) => ({
    id: a.id,
    title: a.title,
    question: a.question,
    scope: a.precedentScope,
  }));

  const decisionRows: CertificateData["decisions"] = [];
  for (const r of composed.resolved) {
    const opt = r.ambiguity.options.find((o) => o.id === r.optionId);
    const record = records.find((x) => x.ambiguityId === r.ambiguity.id && x.optionId === r.optionId);
    decisionRows.push({
      ambiguityId: r.ambiguity.id,
      ambiguityTitle: r.ambiguity.title,
      optionId: r.optionId,
      optionLabel: opt?.label ?? r.optionId,
      rationale: record?.rationale ?? "",
      decidedBy: record?.decidedBy ?? "Reviewer (record not supplied)",
      decidedAt: record?.decidedAt ?? "",
      bundleVersion: record?.bundleVersion ?? composed.baseVersion,
    });
  }

  const allPassed = gates.every((g) => g.passed);
  return {
    title: "Certificate of Coverage Logic",
    product: {
      carrier: PRODUCT.carrier,
      name: PRODUCT.name,
      code: PRODUCT.productCode,
      line: PRODUCT.line,
      effective: PRODUCT.effective,
      jurisdiction: PRODUCT.jurisdiction,
    },
    version: composed.version,
    baseVersion: composed.baseVersion,
    issuedAt: BASE_BUNDLE.compiledAt,
    status: composed.unresolvedAmbiguities.length === 0 && allPassed ? "certified" : "certified_with_open_decisions",
    statusLabel:
      !allPassed
        ? "Verification failed — not certifiable"
        : composed.unresolvedAmbiguities.length === 0
          ? "Implementation certified · all decisions recorded"
          : `Implementation certified · ${composed.unresolvedAmbiguities.length} decision${composed.unresolvedAmbiguities.length === 1 ? "" : "s"} open`,
    digest,
    decisionsDigest,
    ruleCount: composed.rules.length,
    baseRuleCount: BASE_BUNDLE.rules.length,
    decisionRuleCount: composed.resolutionRules.length,
    gates,
    allGatesPassed: allPassed,
    openAmbiguities,
    decisions: decisionRows,
    scope: {
      inScope: [
        "Harbor Renters 2026 — Coverage C, Personal Property (HR-100 I.C)",
        "Exclusions X1–X5 (HR-100 I.X)",
        "Home Business Endorsement (E1) — property effect only",
        "Scheduled Electronics Endorsement (E2), including Schedule and exclusions clause",
        "Water Backup and Sump Overflow Endorsement (E3)",
        "California Amendatory Endorsement (CA-1)",
      ],
      outOfScope: [
        "Coverage D — Loss of Use (HR-100 I.D)",
        "Coverage E — Personal Liability (HR-100 II.E)",
        "Coverage F — Medical Payments to Others (HR-100 II.F)",
        "Business Liability in E1 ¶2",
        "Claims-handling conditions: duties after loss, appraisal, subrogation, cancellation notice",
        "Any real insurance policy, legal advice, or regulatory filing",
      ],
      modeledPerils: [
        "fire",
        "lightning",
        "windstorm",
        "hail",
        "explosion",
        "riot",
        "vandalism",
        "theft",
        "accidental_water",
        "accidental_damage",
        "water_backup",
        "flood (excluded)",
        "mysterious_disappearance (excluded)",
        "intentional (excluded)",
      ],
    },
    rules: composed.rules,
    decisionsMap: decisions,
  };
}
