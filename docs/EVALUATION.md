# Evaluation methodology

Rider's claims are backed by a reproducible harness, not a screenshot. Run:

```bash
npm run eval          # prints the full report; rewrites docs/eval-report.json; exits non-zero on any failed headline check
npm test              # 48 Vitest tests, including the 35 golden claims
npm run verify        # typecheck + tests + eval + production build (same order as CI)
```

`scripts/eval.ts` recomputes every metric from source data (`src/core/policy.ts`, `bundle.ts`, `claims.ts`, `mutate.ts`, `analyze.ts`, `certificate.ts`, `replay.json`). The committed report is [`eval-report.json`](eval-report.json); CI fails if running the harness changes that file.

## 1. Wording and clause accounting

| Measure | Result | How it is computed |
|---|---|---|
| Forms | 5 (`HR-100`, `E1`, `E2`, `E3`, `CA-1`) | `POLICY_DOCUMENTS` |
| Sections | 31 = 21 operative + 2 definition + 4 procedural + 4 not modeled | `ALL_SECTIONS` by `kind` |
| Operative coverage | 21/21 (100%) | Every `operative` section must be cited by at least one base or decision-armed rule |
| Non-operative dispositions | 10/10 | Every non-operative section must carry a non-empty `dispositionNote` |

A section that disappears from the bundle or a rule that drops its citation fails this check. Out-of-scope coverages (D, E, F, E1 liability, claims-handling conditions) are dispositions, not omissions.

## 2. Citation lock

Every compiled rule carries one or more `{ docId, sectionId, quote }` citations. The evaluator resolves each citation to the exact section text and requires `section.text.includes(quote)` — character-for-character, including punctuation and em dashes.

**Result:** 34/34 verbatim quotes across 18 rules (14 base + 4 decision-armed).

The gate is also part of the independent Verifier and of `verifyBundle()`, so a rule with an altered or paraphrased quote cannot enter a certified bundle.

## 3. Independent verification gates (open bundle)

| Gate | Pass condition | Open-bundle result |
|---|---|---|
| DSL schema | Zod validation of rules, predicates, grants, limits, citations and ambiguities | 18 rules + 2 ambiguities conform |
| Citation lock | Every quote is a verbatim substring of its cited section | 34/34 |
| Clause accounting | 21/21 operative sections cited; 10/10 non-operative disposed | pass |
| Golden claim suite | Every golden case matches its expected decision, payout, caps and anchor rule | 35/35 |
| Mutation score | Golden suite kills every seeded mutant | 27/27 |
| Ambiguity gate | Each contested wording routes matching claims to a human decision; every option is compiled and versioned | 2 ambiguities, 4 options |

The Verifier recomputes these from artifacts. It never reads the Scribe memo and never treats a model prediction as a gate.

## 4. Golden claim suite

35 cases cover grants, exclusions, limits, boundaries, precedence between forms and state amendments, and ambiguity triggers:

- **22 covered**, **10 denied**, **3 needs_review** in the open bundle.
- **6 cases** use recorded decisions to exercise armed resolution rules.
- **3 open-gate cases** pin the ambiguity gate: matching claims must return `needs_review` with $0.

Boundary examples:

- **G17** (scheduled camera stolen from a locked vehicle, E2 attached): unresolved → `needs_review`; with E2 controls → covered, $3,100; with exclusion controls → denied.
- **G21** (business inventory, E1 attached): unresolved → `needs_review`; Replacement pays $2,250; Stacked pays $2,750 on a $4,000 loss.
- **CA-1 interaction**: two-story apartment is capped at $2,500 effective limit, less $500 E3 deductible → $2,000 on a $4,000 loss; three-story apartment is excluded (E3 removed); townhouse is outside CA-1 and pays $3,500. The legacy baseline ignores CA-1.

## 5. Seeded mutation testing

`buildMutants()` derives 27 mutants from the 14 base rules, changing exactly **one** dimension each. Mutation operators:

- zero the deductible;
- widen the grant limit (fixed limits ×1.5; scheduled value becomes a $500 flat payout);
- zero or double a cap;
- disable an exclusion;
- disable an override.

Each mutant is evaluated against the same 35 golden cases. A mutant is **killed** when at least one golden case changes outcome, payout or applied rule/anchor. The harness records the killing case id.

**Result:** 27/27 killed, 0 survived (100%).

Mutation testing is aimed at the rulebook, not at TypeScript syntax: it asks whether the golden suite would notice a silently altered limit, cap, exclusion or override.

## 6. The 120-claim book and the legacy baseline

`BOOK_CLAIMS` contains 120 seeded synthetic claims built from weighted claim templates with `mulberry32(20261231)` and a deterministic shuffle. `evaluateLegacy()` models a typical pre-Rider script with hard-coded assumptions and two historic mapping defects; it is an **illustrative constructed baseline**, not a measured industry benchmark.

| Scenario | Covered / Denied / Review | Engine paid | Legacy paid | Δ vs legacy | Disagreement rows |
|---|---|---|---|---|---|
| Open (no recorded decisions) | 80 / 24 / 16 | $266,131 | $341,700 | −$75,569 | 28 = 12 defects + 16 open-decision |
| Replacement + Exclusion controls | 90 / 30 / 0 | $288,631 | $341,700 | −$53,069 | 18 = 12 defects + 6 |
| Replacement + E2 controls | 96 / 24 / 0 | $304,708 | $341,700 | −$36,992 | 12 defects |
| Stacked + Exclusion controls | 90 / 30 / 0 | $293,631 | $341,700 | −$48,069 | 28 = 12 defects + 16 |
| Stacked + E2 controls | 96 / 24 / 0 | $309,708 | $341,700 | −$31,992 | 22 = 12 defects + 10 |

- **Decision range:** $266,131–$309,708 (spread **$43,577**) across the open and four decided combinations. The legacy baseline pays $341,700 in every scenario because its readings are baked in.
- **Open-bundle needs-review claims** represent **$58,730** of claimed losses held at $0 until a named human records a reading.
- **Legacy defects** (12 rows) are seeded historic mapping omissions: an E3 water-backup grant is not executed when the claim number is divisible by 29, and the $1,500 jewelry-theft special limit is skipped when it is divisible by 31. Other disagreement rows are decision gaps or baked-in readings: the legacy script ignores CA-1, codes E1 as a $2,500 replacement cap, and lets E2 override X4.

Disagreement rows include a human-readable explanation of the legacy defect or decision gap. The ledger is visible in the workspace under **Counterexamples → Legacy ledger**.

## 7. Ambiguity option impacts

For each open ambiguity, the harness prices each option with all other ambiguities held open:

- **`amb-business-limit`** (open elsewhere): Replacement → $288,631 (+$22,500 vs open), Stacked → $293,631 (+$27,500); 10 claims change outcome in either case.
- **`amb-vehicle-theft`** (open elsewhere): Exclusion controls → $288,631 (+$22,500), E2 controls → $304,708 (+$38,577); 6 claims change outcome.

This is the same computation the decision register shows before a reviewer records anything.

## 8. Certificate digests

Three representative compositions are built with `buildCertificate()`:

| Composition | Status | Rules | Digest (first 24 hex) |
|---|---|---|---|
| Open bundle | `certified_with_open_decisions` | 18 | `cdedd34ff5af391181303f2b…` |
| Replacement + Exclusion controls | `certified` | 16 | `9c6d07f4fae01ed6a6dd7325…` |
| Stacked + E2 controls | `certified` | 16 | `658acedaf594effb2e32a3a2d…` |

Checks that must all hold:

- **Deterministic recompute:** building twice gives the same digest (`sha256` over canonical JSON, keys sorted, no whitespace).
- **Changes with a decision:** open vs decided digests differ.
- **Changes with a different reading:** Replacement vs Stacked vs E2-controls digests differ.
- **Rules bound:** each digest's certificate carries the composed rules and the six gate outcomes; 16 composed rules appear when one option from each ambiguity is armed (14 base + 2 armed resolution rules).

## 9. Recorded compile replay

`src/agents/replay.json` is a real Groq run captured with `npm run compile:replay`:

- 6 stages, 6/6 gates, 6.1 s (`6096 ms`), provider `groq`, primary model `openai/gpt-oss-120b` (Scribe on `openai/gpt-oss-20b`).
- Reader: 31/31 sections parsed, **29/31** classification agreement with the verified inventory; 2 disagreements shown, inventory wins.
- Adversary: 3 model probes, **3/3** predictions confirmed by the kernel.
- Librarian: 5 precedence notes, 18 rules linked, 34 verbatim quotes.

Live runs vary because Reader, Librarian, Adversary and Scribe call a model. The walkthrough video captured a live run with 26/31 agreement and 2/3 predictions confirmed. Neither number affects gates, citations or payouts.

## What each headline check guards

`npm run eval` exits non-zero if any of these fails:

1. wording accounting (missing operative coverage or non-operative disposition);
2. citation lock (any citation not verbatim);
3. golden suite (any case fails);
4. mutation score (any survivor);
5. open-bundle verification gates;
6. certificate gates (open or decided bundle not all passing);
7. certificate digest (not deterministic or does not change with decisions).

Browser E2E (`npm run test:e2e`, 40 assertions) separately guards hydration, routing, the live/replay compile UI, decisions, simulator, Impact Studio, certificate download and mobile overflow. It requires a running app and a local Chrome/Edge.

## Reading the numbers honestly

- **Synthetic policy, constructed benchmark.** The 120-claim book and legacy baseline are designed to exercise failure modes; they are not industry data. The legacy delta demonstrates the mechanism, not an expected market saving.
- **A passing gate means fidelity to the synthetic wording**, not legal correctness. The two contested readings are intentionally left to a human.
- **The golden suite is authored with the rules.** Mutation testing guards against silent rule drift; it does not prove the rulebook complete against all possible wording edits outside the 31 sections.
- **Model judgment is measured, not assumed.** Agreement and confirmation rates are printed and shown in the UI, including misses. No gate depends on them.
