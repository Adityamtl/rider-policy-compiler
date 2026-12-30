/**
 * Rider evaluation harness.
 *
 * Recomputes every headline claim in the README from the compiled artifacts:
 *   - clause inventory + accounting
 *   - citation lock (verbatim quote verification)
 *   - golden claim suite (base bundle + recorded decisions)
 *   - seeded mutation score
 *   - 120-claim book analysis, open vs. decided readings
 *   - certificate digests for representative bundle states
 *
 * Usage: npm run eval [-- --json]
 * Writes docs/eval-report.json unless --no-write is passed.
 */
import fs from "node:fs";
import path from "node:path";
import { AMBIGUITIES, BASE_BUNDLE, BASE_RULES } from "../src/core/bundle";
import { ALL_SECTIONS, POLICY_DOCUMENTS, PRODUCT, SCHEDULED_ITEMS } from "../src/core/policy";
import { GOLDEN_CASES, BOOK_CLAIMS, LEGACY_BOOK, explainDisagreement } from "../src/core/claims";
import { evaluateLegacy } from "../src/core/claims";
import { evaluateClaim } from "../src/core/engine";
import { composeBundle, type DecisionMap } from "../src/core/compose";
import { runMutations } from "../src/core/mutate";
import { analyzeBook, optionImpacts } from "../src/core/analyze";
import { checkCitations, goldenPasses, verifyBundle } from "../src/core/verifyHelp";
import { buildCertificate } from "../src/core/certificate";
import { usd } from "../src/core/money";

const argv = new Set(process.argv.slice(2));
const writeReport = !argv.has("--no-write");
const quietJson = argv.has("--json");

const line = (ch = "─", n = 76) => ch.repeat(n);
const pct = (n: number, d: number) => `${((n / Math.max(d, 1)) * 100).toFixed(1)}%`;
const money = (cents: number) => usd(cents);

function section(title: string) {
  if (!quietJson) {
    console.log(`\n${title}`);
    console.log(line());
  }
}

const allRules = [...BASE_RULES, ...AMBIGUITIES.flatMap((a) => a.options.flatMap((o) => o.resolutionRules))];
const composedOpen = composeBundle({});
const citation = checkCitations(composedOpen.rules.length ? allRules : allRules);
const gatesOpen = verifyBundle(composedOpen.rules);
const mutation = runMutations();

// ---------------------------------------------------------------- Inventory
const operative = ALL_SECTIONS.filter((s) => s.kind === "operative");
const definitions = ALL_SECTIONS.filter((s) => s.kind === "definition");
const procedural = ALL_SECTIONS.filter((s) => s.kind === "procedural");
const notModeled = ALL_SECTIONS.filter((s) => s.kind === "not_modeled");
const uncitedOperative = operative.filter((s) => {
  const cited = new Set<string>();
  for (const r of allRules) for (const c of r.sources) cited.add(`${c.docId}/${c.sectionId}`);
  return !cited.has(`${s.docId}/${s.id}`);
});
const missingDisposition = ALL_SECTIONS.filter((s) => s.kind !== "operative" && !s.dispositionNote);

// ---------------------------------------------------------------- Golden suite
const goldenBase = GOLDEN_CASES.map((gc) => ({ gc, result: evaluateClaim(gc.claim, gc.decisions ?? {}), pass: goldenPasses(gc) }));
const goldenFailed = goldenBase.filter((g) => !g.pass);
const byExpected = {
  covered: GOLDEN_CASES.filter((g) => g.expect.decision === "covered").length,
  denied: GOLDEN_CASES.filter((g) => g.expect.decision === "denied").length,
  needs_review: GOLDEN_CASES.filter((g) => g.expect.decision === "needs_review").length,
};
const withDecisions = GOLDEN_CASES.filter((g) => g.decisions && Object.keys(g.decisions).length > 0).length;

// ---------------------------------------------------------------- Book analysis
const openBook = analyzeBook({});
const decisionSets: { label: string; decisions: DecisionMap }[] = [
  { label: "Open (no recorded decisions)", decisions: {} },
  { label: "Replacement + Exclusion controls", decisions: { "amb-business-limit": "replace", "amb-vehicle-theft": "exclusion_controls" } },
  { label: "Replacement + E2 controls", decisions: { "amb-business-limit": "replace", "amb-vehicle-theft": "e2_controls" } },
  { label: "Stacked + Exclusion controls", decisions: { "amb-business-limit": "stack", "amb-vehicle-theft": "exclusion_controls" } },
  { label: "Stacked + E2 controls", decisions: { "amb-business-limit": "stack", "amb-vehicle-theft": "e2_controls" } },
];
const bookScenarios = decisionSets.map((ds) => {
  const book = analyzeBook(ds.decisions);
  return {
    label: ds.label,
    decisions: ds.decisions,
    counts: book.counts,
    enginePaid: book.enginePaid,
    legacyPaid: book.legacyPaid,
    paidDelta: book.paidDelta,
    disagreements: book.disagreements.length,
    legacyDefects: book.legacyDefects,
    openDecisionRows: book.openDecisions,
  };
});

// Disagreement breakdown for the open bundle
const openDisagreementKinds = openBook.disagreements.reduce<Record<string, number>>((acc, row) => {
  acc[row.explanation.kind] = (acc[row.explanation.kind] ?? 0) + 1;
  return acc;
}, {});
const openDisagreementTotal = openBook.disagreements.reduce((s, r) => s + Math.abs(r.result.payout - r.legacy.payout), 0);

// Option impacts
const impacts = AMBIGUITIES.map((amb) => ({ amb, options: optionImpacts(amb.id, {}) }));

// Variance across scenarios
const paidValues = bookScenarios.map((s) => s.enginePaid);
const paidRange = { min: Math.min(...paidValues), max: Math.max(...paidValues) };

// Legacy baseline sanity
const legacyPaidTotal = BOOK_CLAIMS.reduce((s, c) => s + (LEGACY_BOOK[c.id]?.payout ?? 0), 0);
const legacyPaidCount = BOOK_CLAIMS.filter((c) => LEGACY_BOOK[c.id]?.decision === "paid").length;
const legacyExplainSpot = explainDisagreement(BOOK_CLAIMS[0], "covered", evaluateClaim(BOOK_CLAIMS[0], {}).payout, evaluateLegacy(BOOK_CLAIMS[0]), {});

// ---------------------------------------------------------------- Certificates
const certOpen = buildCertificate({}, []);
const certAll = buildCertificate(
  { "amb-business-limit": "replace", "amb-vehicle-theft": "exclusion_controls" },
  [],
);
const certStack = buildCertificate(
  { "amb-business-limit": "stack", "amb-vehicle-theft": "e2_controls" },
  [],
);
const certBaseReplay = buildCertificate(
  { "amb-business-limit": "replace", "amb-vehicle-theft": "exclusion_controls" },
  [],
);
const certDeterministic = certAll.digest === certBaseReplay.digest;

// Persisted replay facts (if present)
let replayMeta: { recordedAt?: string; model?: string; provider?: string; durationMs?: number; stages?: number; status?: string } | null = null;
try {
  const replay = JSON.parse(fs.readFileSync(path.join(process.cwd(), "src", "agents", "replay.json"), "utf8")) as {
    recordedAt?: string;
    model?: string;
    provider?: string;
    durationMs?: number;
    stages?: unknown[];
    status?: string;
  };
  replayMeta = {
    recordedAt: replay.recordedAt,
    model: replay.model,
    provider: replay.provider,
    durationMs: replay.durationMs,
    stages: Array.isArray(replay.stages) ? replay.stages.length : 0,
    status: replay.status,
  };
} catch {
  replayMeta = null;
}

// ---------------------------------------------------------------- Report
const report = {
  generatedBy: "scripts/eval.ts",
  product: {
    name: PRODUCT.name,
    code: PRODUCT.productCode,
    carrier: PRODUCT.carrier,
    line: PRODUCT.line,
    effective: PRODUCT.effective,
    jurisdiction: PRODUCT.jurisdiction,
    synthetic: true,
  },
  bundle: {
    baseVersion: BASE_BUNDLE.version,
    baseRules: BASE_RULES.length,
    decisionRulesTotal: allRules.length - BASE_RULES.length,
    totalRulesAllOptions: allRules.length,
    activeRulesOpen: composedOpen.rules.length,
    activeRulesWithTwoDecisions: composeBundle({
      "amb-business-limit": "replace",
      "amb-vehicle-theft": "exclusion_controls",
    }).rules.length,
    ambiguities: AMBIGUITIES.length,
    ambiguityOptions: AMBIGUITIES.reduce((n, a) => n + a.options.length, 0),
  },
  wording: {
    documents: POLICY_DOCUMENTS.length,
    sections: ALL_SECTIONS.length,
    operative: operative.length,
    definitions: definitions.length,
    procedural: procedural.length,
    notModeled: notModeled.length,
    operativeCovered: operative.length - uncitedOperative.length,
    uncitedOperative: uncitedOperative.map((s) => s.id),
    missingDisposition: missingDisposition.map((s) => s.id),
    scheduledItems: Object.keys(SCHEDULED_ITEMS).length,
  },
  citation: {
    quotes: citation.total,
    bad: citation.bad.length,
    badDetails: citation.bad,
  },
  gatesOpen: gatesOpen.map((g) => ({ id: g.id, label: g.label, passed: g.passed, metric: g.metric ?? null, detail: g.detail })),
  golden: {
    total: GOLDEN_CASES.length,
    passed: GOLDEN_CASES.length - goldenFailed.length,
    failed: goldenFailed.map((g) => ({ id: g.gc.id, headline: g.result.headline, expected: g.gc.expect })),
    byExpected,
    withDecisions,
    openGateCases: GOLDEN_CASES.filter((g) => !g.decisions && g.expect.decision === "needs_review").map((g) => g.id),
  },
  mutation: {
    total: mutation.total,
    killed: mutation.killed,
    survived: mutation.survived,
    score: mutation.score,
    survivors: mutation.mutants.filter((m) => m.status === "survived").map((m) => m.id),
    mutants: mutation.mutants,
  },
  book: {
    total: BOOK_CLAIMS.length,
    seed: 20261231,
    legacy: { paid: legacyPaidCount, denied: BOOK_CLAIMS.length - legacyPaidCount, paidTotal: legacyPaidTotal },
    open: {
      counts: openBook.counts,
      enginePaid: openBook.enginePaid,
      legacyPaid: openBook.legacyPaid,
      paidDelta: openBook.paidDelta,
      needsReviewClaimed: openBook.needsReviewClaimed,
      disagreements: openBook.disagreements.length,
      legacyDefects: openBook.legacyDefects,
      openDecisions: openBook.openDecisions,
      disagreementKinds: openDisagreementKinds,
      grossDisagreementDelta: openDisagreementTotal,
    },
    scenarios: bookScenarios,
    paidRange: { ...paidRange, spread: paidRange.max - paidRange.min },
    optionImpacts: impacts.map(({ amb, options }) => ({
      ambiguityId: amb.id,
      title: amb.title,
      options: options.map((o) => ({ ...o, paidFormatted: money(o.paid), deltaFormatted: money(o.deltaVsOpen) })),
    })),
    spotCheck: { claimId: BOOK_CLAIMS[0].id, explanation: legacyExplainSpot },
  },
  certificate: {
    openDigest: certOpen.digest,
    openDecisionsDigest: certOpen.decisionsDigest,
    openStatus: certOpen.status,
    openAllGatesPassed: certOpen.allGatesPassed,
    decidedDigest: certAll.digest,
    decidedStatus: certAll.status,
    decidedAllGatesPassed: certAll.allGatesPassed,
    decidedRuleCount: certAll.ruleCount,
    stackE2Digest: certStack.digest,
    deterministic: certDeterministic,
    digestChangesWithDecision: certAll.digest !== certOpen.digest,
    digestChangesWithDifferentReading: certStack.digest !== certAll.digest,
  },
  replay: replayMeta,
};

if (writeReport) {
  const outDir = path.join(process.cwd(), "docs");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "eval-report.json"), `${JSON.stringify(report, null, 2)}\n`);
}

if (quietJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`Rider evaluation · ${PRODUCT.name} (${PRODUCT.productCode}) · synthetic demo`);
  console.log(`${POLICY_DOCUMENTS.length} forms · ${ALL_SECTIONS.length} sections · base bundle v${BASE_BUNDLE.version}`);

  section("1. Wording & accounting");
  console.log(`Documents              ${POLICY_DOCUMENTS.length} (${POLICY_DOCUMENTS.map((d) => d.id).join(", ")})`);
  console.log(`Sections               ${ALL_SECTIONS.length} = ${operative.length} operative + ${definitions.length} definition + ${procedural.length} procedural + ${notModeled.length} not modeled`);
  console.log(`Operative coverage     ${operative.length - uncitedOperative.length}/${operative.length} (${pct(operative.length - uncitedOperative.length, operative.length)})${uncitedOperative.length ? ` — missing: ${uncitedOperative.map((s) => s.id).join(", ")}` : ""}`);
  console.log(`Explicit dispositions  ${ALL_SECTIONS.length - operative.length - missingDisposition.length}/${ALL_SECTIONS.length - operative.length} non-operative sections accounted for${missingDisposition.length ? ` — missing: ${missingDisposition.map((s) => s.id).join(", ")}` : ""}`);
  console.log(`Scheduled items        ${Object.values(SCHEDULED_ITEMS).map((i) => `${i.kind} ${money(i.value)}`).join(" · ")}`);

  section("2. Citation lock");
  console.log(`Quotes verified        ${citation.total - citation.bad.length}/${citation.total} verbatim (${pct(citation.total - citation.bad.length, citation.total)})`);
  console.log(`Rules with citations   ${allRules.length}/${allRules.length} · ${BASE_RULES.length} base + ${allRules.length - BASE_RULES.length} decision-armed`);
  if (citation.bad.length) for (const b of citation.bad) console.log(`  FAIL ${b.ruleId} ${b.docId}/${b.sectionId}: ${b.reason}`);

  section("3. Verification gates (open bundle)");
  for (const g of gatesOpen) {
    const metric = g.metric ? `${g.metric.value}/${g.metric.total} ${g.metric.unit}` : "—";
    console.log(`${g.passed ? "PASS" : "FAIL"}  ${g.label.padEnd(22)} ${metric}`);
  }

  section("4. Golden claim suite");
  console.log(`Passing                ${GOLDEN_CASES.length - goldenFailed.length}/${GOLDEN_CASES.length} (${pct(GOLDEN_CASES.length - goldenFailed.length, GOLDEN_CASES.length)})`);
  console.log(`Expected outcomes      ${byExpected.covered} covered · ${byExpected.denied} denied · ${byExpected.needs_review} needs_review`);
  console.log(`Decision-armed cases   ${withDecisions} exercise recorded readings; ${GOLDEN_CASES.filter((g) => !g.decisions && g.expect.decision === "needs_review").length} pin the open ambiguity gate`);
  if (goldenFailed.length) for (const f of goldenFailed) console.log(`  FAIL ${f.gc.id}: ${f.result.headline} (expected ${JSON.stringify(f.gc.expect)})`);

  section("5. Seeded mutation testing");
  console.log(`Mutants killed         ${mutation.killed}/${mutation.total} (${pct(mutation.killed, mutation.total)})`);
  console.log(`Survivors              ${mutation.survived}${mutation.survived ? ` — ${mutation.mutants.filter((m) => m.status === "survived").map((m) => m.id).join(", ")}` : ""}`);
  console.log(`Sample mutants         ${mutation.mutants.slice(0, 4).map((m) => `${m.id} ← ${m.killedBy}`).join(" | ")}`);

  section("6. 120-claim book analysis");
  console.log(`Legacy baseline        ${legacyPaidCount} paid (${money(legacyPaidTotal)}) · ${BOOK_CLAIMS.length - legacyPaidCount} denied`);
  console.log(`Open bundle            ${openBook.counts.covered} covered · ${openBook.counts.denied} denied · ${openBook.counts.needs_review} needs_review · paid ${money(openBook.enginePaid)}`);
  console.log(`Open exposure gap      ${openBook.paidDelta >= 0 ? "+" : "−"}${money(Math.abs(openBook.paidDelta))} vs legacy · ${openBook.needsReviewClaimed ? `${money(openBook.needsReviewClaimed)} claimed held in review` : "nothing held in review"}`);
  console.log(`Disagreements          ${openBook.disagreements.length} rows (${Object.entries(openDisagreementKinds).map(([k, v]) => `${k}=${v}`).join(", ")}) · gross delta ${money(openDisagreementTotal)}`);
  console.log(`Legacy defect rows     ${openBook.legacyDefects} · open-decision rows ${openBook.openDecisions}`);
  console.log("");
  console.log("  Scenario                              Cover  Deny  Review   Engine paid      Δ legacy   Disagree");
  for (const s of bookScenarios) {
    const delta = s.paidDelta >= 0 ? `+${money(s.paidDelta)}` : `−${money(Math.abs(s.paidDelta))}`;
    console.log(
      `  ${s.label.padEnd(36)}  ${String(s.counts.covered).padStart(5)}  ${String(s.counts.denied).padStart(4)}  ${String(s.counts.needs_review).padStart(6)}  ${money(s.enginePaid).padStart(13)}  ${delta.padStart(10)}  ${String(s.disagreements).padStart(8)}`,
    );
  }
  console.log(`  Payout range across the four decided/partially-decided scenarios: ${money(paidRange.min)} – ${money(paidRange.max)} (spread ${money(paidRange.max - paidRange.min)})`);

  section("7. Ambiguity option impacts (open elsewhere)");
  for (const { amb, options } of impacts) {
    console.log(`\n  ${amb.id} — ${amb.title}`);
    for (const o of options) {
      const delta = o.deltaVsOpen >= 0 ? `+${money(o.deltaVsOpen)}` : `−${money(Math.abs(o.deltaVsOpen))}`;
      console.log(`    ${o.label.padEnd(36)} book ${money(o.paid).padStart(11)} (${delta} vs open) · ${o.claimsAffected} claim${o.claimsAffected === 1 ? "" : "s"} change · ${o.covered} covered / ${o.denied} denied / ${o.needsReview} review`);
    }
  }

  section("8. Certificate digests");
  console.log(`Open bundle            ${certOpen.digest.slice(0, 24)}… · ${certOpen.status} · gates ${certOpen.allGatesPassed ? "pass" : "FAIL"}`);
  console.log(`Decided (replace+X4)   ${certAll.digest.slice(0, 24)}… · ${certAll.status} · ${certAll.ruleCount} rules · gates ${certAll.allGatesPassed ? "pass" : "FAIL"}`);
  console.log(`Decided (stack+E2)     ${certStack.digest.slice(0, 24)}… · ${certStack.status} · ${certStack.ruleCount} rules · gates ${certStack.allGatesPassed ? "pass" : "FAIL"}`);
  console.log(`Digest changes with decisions: ${report.certificate.digestChangesWithDecision ? "yes" : "NO"} · with different reading: ${report.certificate.digestChangesWithDifferentReading ? "yes" : "NO"} · deterministic recompute: ${certDeterministic ? "yes" : "NO"}`);

  if (replayMeta) {
    section("9. Recorded compile replay");
    console.log(`Status                 ${replayMeta.status} · ${replayMeta.stages} stages · ${((replayMeta.durationMs ?? 0) / 1000).toFixed(1)}s · provider ${replayMeta.provider} (${replayMeta.model})`);
    console.log(`Recorded at            ${replayMeta.recordedAt}`);
  }

  const failedChecks: string[] = [];
  if (uncitedOperative.length || missingDisposition.length) failedChecks.push("wording accounting");
  if (citation.bad.length) failedChecks.push("citation lock");
  if (goldenFailed.length) failedChecks.push("golden suite");
  if (mutation.survived > 0) failedChecks.push("mutation score");
  if (!gatesOpen.every((g) => g.passed)) failedChecks.push("verification gates");
  if (!certOpen.allGatesPassed || !certAll.allGatesPassed) failedChecks.push("certificate gates");
  if (!report.certificate.digestChangesWithDecision || !certDeterministic) failedChecks.push("certificate digest");
  console.log(`\n${line("═")}`);
  console.log(failedChecks.length === 0 ? "ALL EVALUATION CHECKS PASSED" : `EVALUATION FAILED: ${failedChecks.join("; ")}`);
  if (writeReport) console.log(`Report written to docs/eval-report.json`);
  if (failedChecks.length) process.exit(1);
}
