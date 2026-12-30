// Core domain types shared by the kernel, agents, UI and tests.
// Nothing in this file imports a framework or an LLM SDK.

export type EndorsementCode = "E1" | "E2" | "E3";

export type DocId = "HR-100" | "E1" | "E2" | "E3" | "CA-1";

export type SectionId = string;

export interface PolicySection {
  id: SectionId;
  docId: DocId;
  ord: string; // e.g. "I.C.3.c"
  heading: string;
  text: string;
  /** operative = should compile to rules; definition/procedural/not_modeled are explicitly accounted for. */
  kind: "operative" | "definition" | "procedural" | "not_modeled";
  dispositionNote?: string;
}

export interface PolicyDocument {
  id: DocId;
  code: string;
  title: string;
  subtitle: string;
  formNumber: string;
  edition: string;
  status: "base" | "endorsement" | "state_amendment";
  sections: PolicySection[];
}

export interface ScheduledItemDef {
  id: string;
  kind: string;
  label: string;
  value: number; // cents
}

// ---------------------------------------------------------------------------
// Predicate DSL (total, side-effect free, serialisable)
// ---------------------------------------------------------------------------

export type ClaimField =
  | "state"
  | "dwellingType"
  | "stories"
  | "location"
  | "businessUse"
  | "category"
  | "peril"
  | "amount"
  | "scheduledItem.kind"
  | "scheduledItem.value";

export type Pred =
  | { op: "true" }
  | { op: "false" }
  | { op: "has"; code: EndorsementCode }
  | { op: "scheduled" }
  | { op: "eq"; field: ClaimField; value: string | number | boolean }
  | { op: "neq"; field: ClaimField; value: string | number | boolean }
  | { op: "gt" | "gte" | "lt" | "lte"; field: ClaimField; value: number }
  | { op: "in"; field: ClaimField; values: (string | number)[] }
  | { op: "nin"; field: ClaimField; values: (string | number)[] }
  | { op: "and"; args: Pred[] }
  | { op: "or"; args: Pred[] }
  | { op: "not"; arg: Pred };

export interface Citation {
  docId: DocId;
  sectionId: SectionId;
  quote: string;
}

export type LimitValue = { kind: "fixed"; amount: number } | { kind: "scheduled" };

export interface GrantSpec {
  id: string;
  label: string;
  limit: LimitValue;
  deductible: number; // cents
  neutralizes?: string[];
}

export interface Rule {
  id: string;
  title: string;
  stage: "grant" | "exclude" | "limit" | "override";
  when: Pred;
  grant?: GrantSpec;
  exclude?: { id: string; label: string };
  limit?: { target: string | "all"; max: number; label: string };
  override?: { neutralizes: string[]; label: string };
  sources: Citation[];
  origin: "base" | "endorsement" | "state_amendment" | "decision";
  decisionId?: string;
  tags?: string[];
}

// ---------------------------------------------------------------------------
// Ambiguities, decisions, bundle
// ---------------------------------------------------------------------------

export interface AmbiguityOption {
  id: string;
  label: string;
  summary: string;
  detail: string;
  resolutionRules: Rule[];
}

export interface Ambiguity {
  id: string;
  title: string;
  question: string;
  trigger: Pred;
  triggerLabel: string;
  clauses: Citation[];
  whyItMatters: string;
  options: AmbiguityOption[];
  precedentScope: string;
}

export interface DecisionRecord {
  ambiguityId: string;
  optionId: string;
  rationale: string;
  decidedBy: string;
  decidedAt: string;
  bundleVersion: string;
}

export interface PolicyBundle {
  id: string;
  productId: string;
  version: string;
  name: string;
  status: string;
  compiledAt: string;
  rules: Rule[];
  ambiguities: Ambiguity[];
  checks: BundleCheck[];
}

export interface BundleCheck {
  id: string;
  label: string;
  detail: string;
  kind: "citation" | "coverage" | "test" | "mutation" | "ambiguity" | "schema";
}

export interface GateResult {
  id: string;
  label: string;
  kind: BundleCheck["kind"];
  passed: boolean;
  detail: string;
  /** Numerator / denominator where meaningful, for UI metrics. */
  metric?: { value: number; total: number; unit: string };
}

// ---------------------------------------------------------------------------
// Claims
// ---------------------------------------------------------------------------

export type Peril =
  | "fire"
  | "lightning"
  | "windstorm"
  | "hail"
  | "explosion"
  | "riot"
  | "vandalism"
  | "theft"
  | "accidental_water"
  | "accidental_damage"
  | "water_backup"
  | "flood"
  | "mysterious_disappearance"
  | "intentional";

export type ClaimCategory = "general" | "electronics" | "jewelry" | "money" | "furniture" | "documents";

export type ClaimState = "CA" | "TX" | "WA" | "NY" | "IL";
export type DwellingType = "house" | "apartment" | "townhouse";
export type LossLocation = "residence" | "away" | "in_vehicle";

export interface ClaimScheduledItem {
  id: string;
  kind: string;
  value: number; // cents
  businessUse?: boolean;
}

export interface Claim {
  id: string;
  policyNo: string;
  claimant: string;
  lossDate: string;
  reportedDate: string;
  description: string;
  state: ClaimState;
  dwellingType: DwellingType;
  stories: number;
  endorsements: EndorsementCode[];
  peril: Peril;
  location: LossLocation;
  businessUse: boolean;
  category: ClaimCategory;
  scheduledItem?: ClaimScheduledItem;
  amount: number; // cents claimed
  source?: "book" | "golden" | "manual";
}

export interface RuleTrace {
  ruleId: string;
  ruleTitle: string;
  stage: Rule["stage"];
  matched: boolean;
  role: "grant" | "exclude" | "limit" | "override" | "neutralized" | "not_applicable";
  effect: string;
  sources: Citation[];
  decisionId?: string;
}

export interface EvaluationResult {
  claimId: string;
  decision: "covered" | "denied" | "needs_review";
  headline: string;
  payout: number; // cents
  claimed: number;
  bundleVersion: string;
  appliedGrant?: {
    ruleId: string;
    grantId: string;
    label: string;
    limit: number;
    capLimit: number;
    deductible: number;
  };
  capsApplied: { ruleId: string; label: string; max: number }[];
  activeExclusions: { ruleId: string; label: string }[];
  neutralizedExclusions: { ruleId: string; label: string; by: string }[];
  ambiguity?: { id: string; title: string; question: string };
  trace: RuleTrace[];
  citations: Citation[];
  gates: string[];
}

export interface LegacyOutcome {
  claimId: string;
  decision: "paid" | "denied";
  payout: number;
  note: string;
  error?: string;
}

// ---------------------------------------------------------------------------
// Findings / analysis
// ---------------------------------------------------------------------------

export interface Finding {
  id: string;
  kind: "ambiguity" | "boundary" | "precedence" | "mutation" | "gap";
  severity: "high" | "medium" | "low";
  title: string;
  detail: string;
  status: "open" | "resolved" | "decision_required";
  witnessClaimId?: string;
  ruleIds: string[];
  citations: Citation[];
}

export interface MutantResult {
  id: string;
  ruleId: string;
  description: string;
  status: "killed" | "survived";
  killedBy?: string;
}

export interface MutationReport {
  total: number;
  killed: number;
  survived: number;
  score: number; // 0..1
  mutants: MutantResult[];
}

export interface GoldenCase {
  id: string;
  claim: Claim;
  expect: {
    decision: "covered" | "denied" | "needs_review";
    payout?: number;
    grantId?: string;
    via?: string;
    /** Active exclusion rule IDs that must appear in the result. */
    exclusions?: string[];
  };
  note: string;
  /** Human decisions applied before evaluating this case. Empty = base bundle. */
  decisions?: Record<string, string>;
}
