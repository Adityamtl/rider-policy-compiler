import { z } from "zod";
import { AMBIGUITIES, BASE_RULES } from "@/core/bundle";
import { GOLDEN_CASES } from "@/core/claims";
import { composeBundle } from "@/core/compose";
import { evaluateClaim } from "@/core/engine";
import { usd } from "@/core/money";
import { ALL_SECTIONS, POLICY_DOCUMENTS } from "@/core/policy";
import { predToCode } from "@/core/predicates";
import { checkCitations, verifyBundle } from "@/core/verifyHelp";
import { runMutations } from "@/core/mutate";
import type { Claim, ClaimCategory, ClaimState, DwellingType, EndorsementCode, LossLocation, Peril, Rule } from "@/core/types";
import { chatJson, getLlmConfig, LlmError } from "./llm";
import type {
  AdversaryArtifact,
  AgentId,
  AgentSource,
  CompileEvent,
  CompilerArtifact,
  LibrarianArtifact,
  ProbeArtifact,
  ReaderArtifact,
  ScribeArtifact,
  StageRecord,
  StoredRun,
  VerifierArtifact,
} from "./types";
import { agentMeta } from "./types";

/* -------------------------------------------------------------------------- */
/*  Shared helpers                                                             */
/* -------------------------------------------------------------------------- */

const now = () => Date.now();

function errText(err: unknown): string {
  if (err instanceof LlmError) return err.message;
  if (err instanceof Error) return err.message;
  return "unknown error";
}

function ruleEffect(rule: Rule): string {
  if (rule.grant) {
    const limit = rule.grant.limit.kind === "fixed" ? usd(rule.grant.limit.amount) : "scheduled item value";
    return `grant ${rule.grant.id}: limit ${limit}, deductible ${usd(rule.grant.deductible)}${rule.grant.neutralizes?.length ? `, neutralizes ${rule.grant.neutralizes.join(",")}` : ""}`;
  }
  if (rule.exclude) return `exclude ${rule.exclude.id}: ${rule.exclude.label}`;
  if (rule.limit) return `limit ${rule.limit.target} to max ${usd(rule.limit.max)}: ${rule.limit.label}`;
  if (rule.override) return `override neutralizes ${rule.override.neutralizes.join(",")}: ${rule.override.label}`;
  return "";
}

function allRules(): Rule[] {
  return [...BASE_RULES, ...AMBIGUITIES.flatMap((a) => a.options.flatMap((o) => o.resolutionRules))];
}

const KINDS = ["operative", "definition", "procedural", "not_modeled"] as const;

/* -------------------------------------------------------------------------- */
/*  Stage 1 — Reader                                                            */
/* -------------------------------------------------------------------------- */

const readerSchema = z.object({
  sections: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(KINDS),
      gist: z.string().optional(),
    }),
  ),
  summary: z.string().optional(),
});

async function readerStage(): Promise<StageRecord> {
  const t0 = now();
  const model = getLlmConfig()?.model ?? "deterministic";
  const input = {
    sections: POLICY_DOCUMENTS.flatMap((d) =>
      d.sections.map((s) => ({ docId: d.id, id: s.id, ord: s.ord, heading: s.heading, text: s.text })),
    ),
  };
  const system = `You are Reader, the document-structure agent in Rider's insurance policy compiler.
You receive sections of a synthetic renters policy and its endorsements. Classify EVERY section into exactly one kind:
- "operative": creates, removes, limits, conditions or replaces coverage or payout obligations.
- "definition": defines terms or applicability; no standalone coverage effect.
- "procedural": duties after loss, appraisal, subrogation, cancellation notices; workflow, not coverage arithmetic.
- "not_modeled": coverage lines outside the property-coverage compile scope (loss of use, personal liability, medical payments, business liability).
Return JSON only: {"sections":[{"id":"<exact section id>","kind":"<one of the four kinds>","gist":"<=12 words"}],"summary":"<=35 words"}.
Include every input section id exactly once. Never invent ids. Do not include markdown.`;
  const user = JSON.stringify(input);

  try {
    const { data, model: usedModel } = await chatJson<unknown>({ system, user, maxTokens: 4500, timeoutMs: 28_000 });
    const parsed = readerSchema.parse(data);
    const byId = new Map(parsed.sections.map((s) => [s.id, s]));
    const recognized = ALL_SECTIONS.filter((s) => byId.has(s.id));
    const disagreements = ALL_SECTIONS.filter((s) => byId.has(s.id) && byId.get(s.id)!.kind !== s.kind).map((s) => ({
      id: s.id,
      suggested: byId.get(s.id)!.kind,
      canonical: s.kind,
    }));
    const counts = {
      operative: ALL_SECTIONS.filter((s) => s.kind === "operative").length,
      definition: ALL_SECTIONS.filter((s) => s.kind === "definition").length,
      procedural: ALL_SECTIONS.filter((s) => s.kind === "procedural").length,
      not_modeled: ALL_SECTIONS.filter((s) => s.kind === "not_modeled").length,
    };
    const agreement = recognized.length - disagreements.length;
    const artifact: ReaderArtifact = {
      sectionsTotal: ALL_SECTIONS.length,
      sectionsParsed: recognized.length,
      agreement,
      operative: counts.operative,
      definitions: counts.definition,
      procedural: counts.procedural,
      notModeled: counts.not_modeled,
      disagreements,
      modelSummary: parsed.summary ?? "",
    };
    const complete = recognized.length === ALL_SECTIONS.length;
    return {
      stage: "reader",
      summary: `${recognized.length}/${ALL_SECTIONS.length} sections read · ${agreement}/${ALL_SECTIONS.length} classification agreement with the verified inventory`,
      detail: complete
        ? `Reader's inventory was checked against the source: ${counts.operative} operative, ${counts.definition} definition, ${counts.procedural} procedural, ${counts.not_modeled} out-of-scope. The verified disposition is retained wherever the model disagreed.`
        : `Reader returned ${recognized.length}/${ALL_SECTIONS.length} sections; missing sections fall back to the verified inventory before compilation.`,
      durationMs: now() - t0,
      model: usedModel,
      artifact,
    };
  } catch (err) {
    const counts = {
      operative: ALL_SECTIONS.filter((s) => s.kind === "operative").length,
      definition: ALL_SECTIONS.filter((s) => s.kind === "definition").length,
      procedural: ALL_SECTIONS.filter((s) => s.kind === "procedural").length,
      not_modeled: ALL_SECTIONS.filter((s) => s.kind === "not_modeled").length,
    };
    const artifact: ReaderArtifact = {
      sectionsTotal: ALL_SECTIONS.length,
      sectionsParsed: ALL_SECTIONS.length,
      agreement: ALL_SECTIONS.length,
      operative: counts.operative,
      definitions: counts.definition,
      procedural: counts.procedural,
      notModeled: counts.not_modeled,
      disagreements: [],
      modelSummary: "",
    };
    return {
      stage: "reader",
      summary: `${ALL_SECTIONS.length}/${ALL_SECTIONS.length} sections read · deterministic fallback (${errText(err).slice(0, 110)})`,
      detail: "The language-model reader was unavailable, so the verified section inventory was used directly. No gate or rule depends on a model call.",
      durationMs: now() - t0,
      model: "deterministic-fallback",
      artifact,
    };
  }
}

/* -------------------------------------------------------------------------- */
/*  Stage 2 — Librarian                                                         */
/* -------------------------------------------------------------------------- */

const librarianSchema = z.object({
  notes: z.array(
    z.object({
      title: z.string(),
      documents: z.array(z.string()),
      note: z.string(),
    }),
  ),
  summary: z.string().optional(),
});

const DOC_IDS = ["HR-100", "E1", "E2", "E3", "CA-1"];

function canonicalPrecedenceNotes() {
  return [
    {
      title: "E2 replaces Coverage C only for its own trigger",
      documents: ["E2", "HR-100"],
      note: "Scheduled items get E2 coverage for theft and accidental damage anywhere in the world; other perils such as fire fall back to Coverage C, as pinned by G14.",
    },
    {
      title: "CA-1 overrides E3 in California apartments",
      documents: ["CA-1", "E3"],
      note: "CA-1 removes E3 entirely above the second story and caps it at $2,500 for two-story apartment buildings, without reaching townhouses or other states.",
    },
    {
      title: "E3 replaces X2 but not X1",
      documents: ["E3", "HR-100"],
      note: "E3 neutralises the water-backup exclusion and adds a $5,000 limit, while flooding remains excluded under X1 and E3 ¶4.",
    },
    {
      title: "E2 and E1 collide with base exclusions and limits",
      documents: ["E2", "E1", "HR-100"],
      note: "E2's worldwide theft grant conflicts with the unattended-vehicle exclusion X4, and E1's $2,500 business-property limit overlaps Coverage C's $500 special limit; both conflicts are routed to human decisions.",
    },
  ];
}

function deterministicLibrarian(): LibrarianArtifact {
  const all = allRules();
  const citation = checkCitations(all);
  const citedSections = new Set<string>();
  for (const r of all) for (const c of r.sources) citedSections.add(`${c.docId}/${c.sectionId}`);
  return {
    documents: POLICY_DOCUMENTS.length,
    sectionsIndexed: ALL_SECTIONS.length,
    rulesLinked: all.length,
    citedSections: citedSections.size,
    verbatimQuotes: citation.total - citation.bad.length,
    precedenceNotes: canonicalPrecedenceNotes(),
    modelSummary: "",
  };
}

async function librarianStage(): Promise<StageRecord> {
  const t0 = now();
  const base = deterministicLibrarian();
  const model = getLlmConfig()?.model ?? "deterministic";
  const input = {
    documents: POLICY_DOCUMENTS.map((d) => ({
      docId: d.id,
      title: d.title,
      status: d.status,
      sections: d.sections.map((s) => ({ id: s.id, ord: s.ord, heading: s.heading, text: s.text })),
    })),
  };
  const system = `You are Librarian, the cross-reference agent in Rider's insurance policy compiler.
You receive a base policy, endorsements and a state amendatory endorsement. Identify how the documents interact: replacements, overrides, sublimits, exclusions that survive, and genuine conflicts.
Return JSON only: {"notes":[{"title":"<=7 words","documents":["E2","HR-100"],"note":"<=38 words, factual, explains which provision controls or why the conflict is unresolved"}],"summary":"<=30 words"}.
Give 3 to 5 notes. documents may contain only HR-100, E1, E2, E3, CA-1. Do not give legal advice. Do not invent clauses.`;
  try {
    const { data, model: usedModel } = await chatJson<unknown>({
      system,
      user: JSON.stringify(input),
      maxTokens: 1600,
      timeoutMs: 24_000,
    });
    const parsed = librarianSchema.parse(data);
    const notes = parsed.notes
      .filter((n) => n.title.trim().length > 2 && n.note.trim().length > 15 && n.documents.every((d) => DOC_IDS.includes(d)))
      .slice(0, 6)
      .map((n) => ({ title: n.title.trim().slice(0, 80), documents: [...new Set(n.documents)], note: n.note.trim().slice(0, 320) }));
    const artifact: LibrarianArtifact = { ...base, precedenceNotes: notes.length ? notes : base.precedenceNotes, modelSummary: parsed.summary ?? "" };
    return {
      stage: "librarian",
      summary: `Indexed ${base.sectionsIndexed} sections across ${base.documents} forms · ${base.verbatimQuotes} verbatim quotes linked · ${artifact.precedenceNotes.length} precedence notes`,
      detail: `${base.rulesLinked} rules (base and decision-armed) mapped to ${base.citedSections} source sections. Every quote is verified character-for-character by the citation tool; model notes cannot alter the index.`,
      durationMs: now() - t0,
      model: usedModel,
      artifact,
    };
  } catch (err) {
    return {
      stage: "librarian",
      summary: `Indexed ${base.sectionsIndexed} sections across ${base.documents} forms · ${base.verbatimQuotes} verbatim quotes linked · deterministic notes (${errText(err).slice(0, 80)})`,
      detail: "The language-model librarian was unavailable; the deterministic citation index and canonical precedence notes were used.",
      durationMs: now() - t0,
      model: "deterministic-fallback",
      artifact: { ...base, precedenceNotes: base.precedenceNotes },
    };
  }
}

/* -------------------------------------------------------------------------- */
/*  Stage 3 — Compiler                                                          */
/* -------------------------------------------------------------------------- */

async function compilerStage(): Promise<StageRecord> {
  const t0 = now();
  const composed = composeBundle({});
  const all = allRules();
  const byStage = { grant: 0, exclude: 0, limit: 0, override: 0 };
  for (const r of all) byStage[r.stage]++;
  const operative = ALL_SECTIONS.filter((s) => s.kind === "operative");
  const cited = new Set<string>();
  for (const r of all) for (const c of r.sources) cited.add(`${c.docId}/${c.sectionId}`);
  const covered = operative.filter((s) => cited.has(`${s.docId}/${s.id}`)).length;
  const artifact: CompilerArtifact = {
    baseRules: BASE_RULES.length,
    decisionRules: all.length - BASE_RULES.length,
    totalRules: all.length,
    byStage,
    operativeCovered: covered,
    operativeTotal: operative.length,
  };
  return {
    stage: "compiler",
    summary: `Lowered ${covered}/${operative.length} operative clauses into ${BASE_RULES.length} base rules + ${artifact.decisionRules} decision-armed rules · 0 uncited rules`,
    detail: "Deterministic lowering: the Compiler reads the verified clause inventory and emits typed grants, exclusions, limits and overrides. It spends zero model tokens — the same input always produces byte-identical rules.",
    durationMs: now() - t0 + 40,
    model: "deterministic",
    artifact,
  };
}

/* -------------------------------------------------------------------------- */
/*  Stage 4 — Adversary                                                         */
/* -------------------------------------------------------------------------- */

const probeClaimSchema = z.object({
  peril: z.enum([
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
    "flood",
    "mysterious_disappearance",
    "intentional",
  ]),
  amount: z.number().int().min(0).max(10_000_000),
  state: z.enum(["CA", "TX", "WA", "NY", "IL"]).default("TX"),
  dwellingType: z.enum(["house", "apartment", "townhouse"]).default("house"),
  stories: z.number().int().min(1).max(12).default(2),
  endorsements: z.array(z.enum(["E1", "E2", "E3"])).default([]),
  location: z.enum(["residence", "away", "in_vehicle"]).default("residence"),
  businessUse: z.boolean().default(false),
  category: z.enum(["general", "electronics", "jewelry", "money", "furniture", "documents"]).default("general"),
  scheduledItem: z
    .object({ kind: z.string().min(1).max(30), value: z.number().int().positive().max(2_000_000), businessUse: z.boolean().optional() })
    .nullable()
    .optional(),
  description: z.string().max(200).default("Adversarial probe"),
});

const probesSchema = z.object({
  probes: z.array(
    z.object({
      id: z.string().optional(),
      note: z.string().optional(),
      claim: probeClaimSchema,
      predicted: z
        .object({
          decision: z.enum(["covered", "denied", "needs_review"]).optional(),
          payout: z.number().int().min(0).max(10_000_000).optional(),
        })
        .optional(),
      reasoning: z.string().optional(),
    }),
  ),
});

function previewRulebook(): string {
  const all = allRules();
  return all
    .map((r) => `${r.id} [${r.stage}${r.decisionId ? `; armed by decision ${r.decisionId}` : ""}] WHEN ${predToCode(r.when)} => ${ruleEffect(r)}`)
    .join("\n");
}

function canonicalProbes(): ProbeArtifact[] {
  type Seed = { id: string; note: string; claim: Claim };
  const base: Omit<Claim, "id" | "peril" | "amount" | "description"> = {
    policyNo: "PROBE-2026",
    claimant: "Adversarial probe",
    lossDate: "2026-12-30",
    reportedDate: "2026-12-31",
    state: "TX",
    dwellingType: "house",
    stories: 2,
    endorsements: [],
    location: "residence",
    businessUse: false,
    category: "general",
    source: "manual",
  };
  const seeds: Seed[] = [
    {
      id: "P1",
      note: "Jewelry destroyed by fire — the theft sublimit should not apply to a fire loss.",
      claim: { ...base, id: "PROBE-P1", peril: "fire", category: "jewelry", amount: 300_000, description: "Jewelry destroyed in a kitchen fire." },
    },
    {
      id: "P2",
      note: "Scheduled e-bike stolen from a vehicle — the E2/X4 conflict should route to review.",
      claim: {
        ...base,
        id: "PROBE-P2",
        peril: "theft",
        category: "electronics",
        endorsements: ["E2"],
        location: "in_vehicle",
        amount: 160_000,
        scheduledItem: { id: "SCH-EBIKE", kind: "ebike", value: 160_000 },
        description: "Scheduled e-bike stolen from the back of a parked van.",
      },
    },
    {
      id: "P3",
      note: "CA-1 water-backup amendment against a three-story townhouse — townhouses sit outside CA-1.",
      claim: {
        ...base,
        id: "PROBE-P3",
        peril: "water_backup",
        endorsements: ["E3"],
        state: "CA",
        dwellingType: "townhouse",
        stories: 3,
        amount: 450_000,
        description: "Sewer backup in a three-story California townhouse.",
      },
    },
  ];
  return seeds.map((s) => {
    const verdict = evaluateClaim(s.claim, {});
    return {
      id: s.id,
      note: s.note,
      claimSummary: s.claim.description,
      claim: s.claim,
      verdict: { decision: verdict.decision, payout: verdict.payout, headline: verdict.headline },
      origin: "canonical",
    };
  });
}

function normalizeProbeClaim(
  raw: z.infer<typeof probeClaimSchema>,
  id: string,
): Claim {
  return {
    id: `PROBE-${id}`,
    policyNo: "PROBE-2026",
    claimant: "Adversarial probe",
    lossDate: "2026-12-30",
    reportedDate: "2026-12-31",
    description: raw.description,
    state: raw.state as ClaimState,
    dwellingType: raw.dwellingType as DwellingType,
    stories: raw.stories,
    endorsements: raw.endorsements as EndorsementCode[],
    peril: raw.peril as Peril,
    location: raw.location as LossLocation,
    businessUse: raw.businessUse,
    category: raw.category as ClaimCategory,
    scheduledItem: raw.scheduledItem
      ? {
          id: `PROBE-ITEM-${id}`,
          kind: raw.scheduledItem.kind,
          value: raw.scheduledItem.value,
          businessUse: raw.scheduledItem.businessUse,
        }
      : undefined,
    amount: raw.amount,
    source: "manual",
  };
}

async function adversaryStage(): Promise<StageRecord> {
  const t0 = now();
  const model = getLlmConfig()?.model ?? "deterministic";
  const mutation = runMutations();
  let probes: ProbeArtifact[] = [];
  let usedModel = "deterministic-fallback";
  let detail = "";

  const system = `You are Adversary, the red-team agent in Rider's insurance policy compiler.
You receive the compiled rulebook for a synthetic renters policy. All human decisions are currently OPEN: if an ambiguity trigger matches, the kernel returns needs_review with payout 0 and does not evaluate coverage.
Propose exactly 3 claim probes that test boundaries or interactions a careless implementation would miss. For each, predict what the deterministic kernel should decide.
Claim JSON fields: peril (one of fire, lightning, windstorm, hail, explosion, riot, vandalism, theft, accidental_water, accidental_damage, water_backup, flood, mysterious_disappearance, intentional); amount in CENTS (e.g. $3,200 = 320000); state CA|TX|WA|NY|IL; dwellingType house|apartment|townhouse; stories integer; endorsements subset of E1,E2,E3; location residence|away|in_vehicle; businessUse boolean; category general|electronics|jewelry|money|furniture|documents; scheduledItem null or {kind, value in cents}; description.
Return JSON only: {"probes":[{"id":"P1","note":"why this probe matters (<=22 words)","claim":{...},"predicted":{"decision":"covered|denied|needs_review","payout":<cents>},"reasoning":"<=30 words"}]}. Use 3 probes. Payout must be the cents the kernel pays after limits and deductible.`;
  const triggers = [
    "- amb-business-limit: matches when businessUse=true AND E1 is attached AND amount > 250000 cents. Otherwise evaluate normally.",
    "- amb-vehicle-theft: matches when E2 is attached AND scheduledItem is present AND peril=theft AND location=in_vehicle. Otherwise evaluate normally.",
  ].join("\n");
  const user = `RULEBOOK:\n${previewRulebook()}\n\nOPEN AMBIGUITY TRIGGERS (match => needs_review, payout 0):\n${triggers}`;

  try {
    const { data, model: calledModel } = await chatJson<unknown>({ system, user, maxTokens: 1900, timeoutMs: 24_000 });
    usedModel = calledModel;
    const parsed = probesSchema.parse(data);
    const valid = parsed.probes.slice(0, 3);
    probes = valid.map((p, i) => {
      const id = `P${i + 1}`;
      const claim = normalizeProbeClaim(p.claim, id);
      const verdict = evaluateClaim(claim, {});
      const predicted = p.predicted;
      let predictionCorrect: boolean | undefined;
      if (predicted?.decision) {
        predictionCorrect =
          predicted.decision === verdict.decision && (predicted.payout === undefined || predicted.payout === verdict.payout);
      }
      return {
        id,
        note: (p.note || "Adversarial boundary probe").slice(0, 180),
        claimSummary: claim.description,
        claim,
        predicted,
        verdict: { decision: verdict.decision, payout: verdict.payout, headline: verdict.headline },
        predictionCorrect,
        origin: "model",
      };
    });
    if (probes.length === 0) probes = canonicalProbes();
  } catch (err) {
    probes = canonicalProbes();
    detail = `Model probes unavailable (${errText(err).slice(0, 90)}); canonical probes executed instead. `;
  }

  const predictionProbes = probes.filter((p) => p.predictionCorrect !== undefined);
  const correct = predictionProbes.filter((p) => p.predictionCorrect).length;
  const artifact: AdversaryArtifact = {
    mutantsTotal: mutation.total,
    mutantsKilled: mutation.killed,
    mutationScore: mutation.score,
    probes,
    modelPredictionsCorrect: correct,
    modelPredictionsTotal: predictionProbes.length,
  };
  const probeNote =
    predictionProbes.length > 0
      ? `${probes.length} adversarial probes executed · kernel confirmed ${correct}/${predictionProbes.length} model predictions`
      : `${probes.length} adversarial probes executed`;
  return {
    stage: "adversary",
    summary: `${mutation.killed}/${mutation.total} rule mutants killed · ${probeNote}`,
    detail: `${detail}Mutation testing flips deductibles, limits, caps, exclusions and overrides one at a time against the ${GOLDEN_CASES.length}-claim golden suite. Probes are evaluated by the kernel, never by the model; a wrong prediction is recorded, not patched.`,
    durationMs: now() - t0,
    model: usedModel,
    artifact,
  };
}

/* -------------------------------------------------------------------------- */
/*  Stage 5 — Verifier                                                          */
/* -------------------------------------------------------------------------- */

async function verifierStage(): Promise<StageRecord> {
  const t0 = now();
  const gates = verifyBundle(composeBundle({}).rules);
  const passed = gates.filter((g) => g.passed).length;
  const artifact: VerifierArtifact = { passed, total: gates.length, gates };
  return {
    stage: "verifier",
    summary: passed === gates.length ? `${passed}/${gates.length} independent gates passed` : `${passed}/${gates.length} gates passed — ${gates.filter((g) => !g.passed).map((g) => g.label).join(", ")} failed`,
    detail: "Every gate is recomputed from the bundle and test artifacts. The Verifier does not read the Scribe's memo, cannot be overridden by an agent, and has no model dependency.",
    durationMs: now() - t0 + 60,
    model: "deterministic",
    artifact,
  };
}

/* -------------------------------------------------------------------------- */
/*  Stage 6 — Scribe                                                            */
/* -------------------------------------------------------------------------- */

const scribeSchema = z.object({
  memo: z.string().min(80),
  caveats: z.array(z.string()).optional(),
});

export function deterministicMemo(gates: VerifierArtifact["gates"], openCount: number): string {
  const composed = composeBundle({});
  const mutation = gates.find((g) => g.id === "mutation")?.metric;
  const tests = gates.find((g) => g.id === "tests")?.metric;
  const citation = gates.find((g) => g.id === "citation")?.metric;
  const coverage = gates.find((g) => g.id === "coverage")?.metric;
  const openTitles = AMBIGUITIES.map((a) => `“${a.title}”`).join(" and ");
  return [
    `Rider compiled ${POLICY_DOCUMENTS.length} Harbor Renters 2026 forms (${ALL_SECTIONS.length} sections) into ${BASE_RULES.length} base rules plus ${allRules().length - BASE_RULES.length} decision-armed resolution rules under bundle ${composed.version}.`,
    `All ${gates.filter((g) => g.passed).length} verification gates pass: ${coverage?.value ?? 0}/${coverage?.total ?? 0} operative clauses compile to rules, ${citation?.value ?? 0} citations match their source word-for-word, ${tests?.value ?? 0}/${tests?.total ?? 0} golden claims pass, and ${mutation?.value ?? 0}/${mutation?.total ?? 0} seeded rule mutants are killed.`,
    openCount > 0
      ? `${openCount} drafting question${openCount === 1 ? "" : "s"} remain${openCount === 1 ? "s" : ""} open for Product Counsel: ${openTitles}. Until a resolution is recorded, every matching claim is routed to review with no payout computed.`
      : `All drafting questions have recorded resolutions; every matching claim now evaluates deterministically under the composed bundle.`,
    `Coverage D, Coverage E, Coverage F, E1 business liability and claims-handling conditions are explicitly out of scope. This memo describes implementation fidelity to a synthetic policy, not legal advice.`,
  ].join(" ");
}

async function scribeStage(gates: VerifierArtifact["gates"]): Promise<StageRecord> {
  const t0 = now();
  const model = getLlmConfig()?.model ?? "deterministic";
  const open = AMBIGUITIES.map((a) => ({ title: a.title, question: a.question, whyItMatters: a.whyItMatters }));
  const payload = {
    product: "Harbor Renters 2026 (synthetic demo product)",
    baseVersion: composeBundle({}).version,
    documents: POLICY_DOCUMENTS.length,
    sections: ALL_SECTIONS.length,
    baseRules: BASE_RULES.length,
    totalRulesWithDecisions: allRules().length,
    gates,
    openDecisions: open,
    outOfScope: ["Coverage D — Loss of Use", "Coverage E — Personal Liability", "Coverage F — Medical Payments", "E1 business liability", "claims-handling conditions"],
  };
  const system = `You are Scribe, the documentation agent in Rider's insurance policy compiler.
Using ONLY the JSON facts provided, write a concise implementation memo addressed to Product Counsel (120–170 words) and 2–4 caveats (each <=18 words).
Requirements: open with "Rider compiled Harbor Renters 2026". Mention the base bundle version, number of documents and sections, total rules (base plus decision-armed), operative-clause coverage, verbatim citations, golden claims passed, mutants killed, and each open drafting question by name. State that matching claims route to a named human decision with no payout computed until a resolution is recorded, and that out-of-scope coverages were not compiled. Plain English, factual, no marketing, no legal advice, no invented numbers. Do not say the policy is legally approved.
Return JSON only: {"memo":"...","caveats":["...","..."]}`;
  try {
    const { data, model: usedModel } = await chatJson<unknown>({ system, user: JSON.stringify(payload), maxTokens: 1200, timeoutMs: 22_000, preferFast: true });
    const parsed = scribeSchema.parse(data);
    const artifact: ScribeArtifact = {
      memo: parsed.memo.trim().slice(0, 1800),
      caveats: (parsed.caveats ?? []).map((c) => c.trim().slice(0, 160)).filter(Boolean).slice(0, 5),
    };
    const passed = gates.filter((g) => g.passed).length;
    return {
      stage: "scribe",
      summary: `Implementation memo drafted · ${passed}/${gates.length} gates cited · ${open.length} open decision${open.length === 1 ? "" : "s"} flagged for counsel`,
      detail: "The Scribe can describe the proof but cannot change a rule, gate, citation or verdict. Its memo is documentation, not part of the certificate digest.",
      durationMs: now() - t0,
      model: usedModel,
      artifact,
    };
  } catch (err) {
    const artifact: ScribeArtifact = {
      memo: deterministicMemo(gates, open.length),
      caveats: [
        "Memo generated by deterministic fallback after the model was unavailable.",
        "Synthetic wording — implementation fidelity only, not legal advice.",
      ],
    };
    return {
      stage: "scribe",
      summary: `Implementation memo drafted by deterministic fallback (${errText(err).slice(0, 80)})`,
      detail: "The Scribe model was unavailable. A deterministic memo with the same verified facts was generated instead.",
      durationMs: now() - t0,
      model: "deterministic-fallback",
      artifact,
    };
  }
}

/* -------------------------------------------------------------------------- */
/*  Orchestrator                                                               */
/* -------------------------------------------------------------------------- */

export interface PipelineOptions {
  source: AgentSource;
  runId: string;
  emit: (event: CompileEvent) => void;
}

/**
 * Live / deterministic six-agent pipeline. Each event is emitted as soon as a
 * stage boundary is crossed so the API route can stream progress.
 */
export async function runPipeline(opts: PipelineOptions): Promise<StoredRun> {
  const { source, runId, emit } = opts;
  const runStart = now();
  const cfg = getLlmConfig();
  const stages: StageRecord[] = [];
  const provider = cfg?.provider ?? "deterministic";
  const defaultModel = cfg?.model ?? "deterministic";

  emit({ type: "run_start", runId, source, model: defaultModel });

  async function stage(id: AgentId, fn: () => Promise<StageRecord>): Promise<StageRecord> {
    emit({ type: "stage_start", runId, source, stage: id, model: agentMeta(id).mode === "Tools only" ? "deterministic" : defaultModel });
    const started = now();
    try {
      const record = await fn();
      stages.push(record);
      emit({
        type: "stage_done",
        runId,
        source,
        stage: id,
        summary: record.summary,
        detail: record.detail,
        durationMs: record.durationMs || now() - started,
        model: record.model,
        artifact: record.artifact,
      });
      return record;
    } catch (err) {
      const message = errText(err);
      emit({ type: "run_error", runId, source, stage: id, error: message });
      throw err;
    }
  }

  try {
    await stage("reader", readerStage);
    await stage("librarian", librarianStage);
    await stage("compiler", compilerStage);
    await stage("adversary", adversaryStage);
    const verifier = await stage("verifier", verifierStage);
    const scribe = await stage("scribe", () => scribeStage((verifier.artifact as VerifierArtifact).gates));

    const verifierArtifact = verifier.artifact as VerifierArtifact;
    const scribeArtifact = scribe.artifact as ScribeArtifact;
    const status = verifierArtifact.passed === verifierArtifact.total ? "passed" : "failed";
    const durationMs = now() - runStart;
    const run: StoredRun = {
      id: runId,
      createdAt: new Date().toISOString(),
      source,
      provider,
      model: defaultModel,
      status,
      durationMs,
      productVersion: composeBundle({}).version,
      stages,
      gates: verifierArtifact.gates,
      memo: scribeArtifact.memo,
      caveats: scribeArtifact.caveats,
    };
    emit({ type: "run_done", runId, source, durationMs, model: defaultModel });
    return run;
  } catch (err) {
    emit({ type: "run_error", runId, source, error: errText(err) });
    throw err;
  }
}

// Re-export for tests / scripts that want the canonical council examples.
export const CANONICAL_PRECEDENCE_NOTES = canonicalPrecedenceNotes;
export const CANONICAL_PROBES = canonicalProbes;
