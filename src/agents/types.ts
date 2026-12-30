export type AgentId = "reader" | "librarian" | "compiler" | "adversary" | "verifier" | "scribe";

export type AgentSource = "live" | "replay" | "deterministic";

export const AGENTS: {
  id: AgentId;
  name: string;
  role: string;
  mode: "LLM + tools" | "Tools only" | "Hybrid";
  blurb: string;
  tools: string[];
}[] = [
  {
    id: "reader",
    name: "Reader",
    role: "Clause inventory",
    mode: "LLM + tools",
    blurb: "Reads every form and endorsement, classifies each section, and proposes the inventory that downstream agents compile against.",
    tools: ["segment_sections", "classify_clause", "compare_inventory"],
  },
  {
    id: "librarian",
    name: "Librarian",
    role: "Cross-reference map",
    mode: "Hybrid",
    blurb: "Indexes citations, verifies verbatim quotes, and writes precedence notes where endorsements and state amendments collide.",
    tools: ["build_citation_index", "check_verbatim_quotes", "precedence_notes"],
  },
  {
    id: "compiler",
    name: "Compiler",
    role: "Rule lowering",
    mode: "Tools only",
    blurb: "Lowers operative clauses into the typed rule DSL. Deterministic by design: no model tokens where proof is required.",
    tools: ["lower_clauses", "compose_ambiguity_options", "attach_citations"],
  },
  {
    id: "adversary",
    name: "Adversary",
    role: "Counterexamples",
    mode: "LLM + tools",
    blurb: "Mutates every rule and proposes adversarial claim probes. Its job is to break the bundle before a claimant does.",
    tools: ["run_mutation_suite", "propose_probe_claims", "evaluate_probe"],
  },
  {
    id: "verifier",
    name: "Verifier",
    role: "Independent gates",
    mode: "Tools only",
    blurb: "Independently audits the compiler: schema, citation lock, clause accounting, golden claims, mutation score and ambiguity routing.",
    tools: ["verify_schema", "verify_citations", "verify_coverage", "run_golden_suite", "verify_ambiguity_gate"],
  },
  {
    id: "scribe",
    name: "Scribe",
    role: "Implementation memo",
    mode: "LLM + tools",
    blurb: "Writes a plain-language implementation memo for counsel. It can describe the proof; it cannot change a rule or a gate.",
    tools: ["write_memo", "attach_certificate_digest"],
  },
];

export function agentMeta(id: AgentId) {
  return AGENTS.find((a) => a.id === id)!;
}

export interface ReaderArtifact {
  sectionsTotal: number;
  sectionsParsed: number;
  agreement: number;
  operative: number;
  definitions: number;
  procedural: number;
  notModeled: number;
  disagreements: { id: string; suggested: string; canonical: string }[];
  modelSummary: string;
}

export interface LibrarianArtifact {
  documents: number;
  sectionsIndexed: number;
  rulesLinked: number;
  citedSections: number;
  verbatimQuotes: number;
  precedenceNotes: { title: string; documents: string[]; note: string }[];
  modelSummary: string;
}

export interface CompilerArtifact {
  baseRules: number;
  decisionRules: number;
  totalRules: number;
  byStage: { grant: number; exclude: number; limit: number; override: number };
  operativeCovered: number;
  operativeTotal: number;
}

export interface ProbeArtifact {
  id: string;
  note: string;
  claimSummary: string;
  claim: unknown;
  predicted?: { decision?: string; payout?: number };
  verdict: { decision: string; payout: number; headline: string };
  predictionCorrect?: boolean;
  origin: "model" | "canonical";
}

export interface AdversaryArtifact {
  mutantsTotal: number;
  mutantsKilled: number;
  mutationScore: number;
  probes: ProbeArtifact[];
  modelPredictionsCorrect: number;
  modelPredictionsTotal: number;
}

export interface VerifierArtifact {
  passed: number;
  total: number;
  gates: {
    id: string;
    label: string;
    kind: string;
    passed: boolean;
    detail: string;
    metric?: { value: number; total: number; unit: string };
  }[];
}

export interface ScribeArtifact {
  memo: string;
  caveats: string[];
}

export type StageArtifact =
  | ReaderArtifact
  | LibrarianArtifact
  | CompilerArtifact
  | AdversaryArtifact
  | VerifierArtifact
  | ScribeArtifact;

export interface StageRecord {
  stage: AgentId;
  summary: string;
  detail?: string;
  durationMs: number;
  model?: string;
  artifact: StageArtifact;
}

export interface CompileEvent {
  type: "run_start" | "stage_start" | "stage_done" | "run_done" | "run_error";
  runId: string;
  source: AgentSource;
  stage?: AgentId;
  summary?: string;
  detail?: string;
  durationMs?: number;
  model?: string;
  artifact?: StageArtifact;
  error?: string;
}

export interface StoredRun {
  id: string;
  createdAt: string;
  source: AgentSource;
  provider: string;
  model: string;
  status: "passed" | "failed";
  durationMs: number;
  productVersion: string;
  stages: StageRecord[];
  gates: VerifierArtifact["gates"];
  memo: string;
  caveats: string[];
}

export interface RunSummary {
  id: string;
  createdAt: string;
  source: AgentSource;
  provider: string;
  model: string;
  status: "passed" | "failed";
  durationMs: number;
  gatesPassed: number;
  gatesTotal: number;
  memo: string;
}
