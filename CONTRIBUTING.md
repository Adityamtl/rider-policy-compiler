# Contributing to Rider

Thanks for taking a look. Rider is a hackathon reference implementation of an auditable policy compiler, so contributions are judged first on **correctness and traceability**, then on surface area.

## Ground rules

1. **No rule without a citation.** Every new or edited rule must cite a verbatim span of a section in `src/core/policy.ts`. If a clause is not modeled, give it an explicit disposition instead.
2. **No model in the decision path.** `src/core/` must stay free of LLM SDKs, network calls and nondeterminism. Claim evaluation has zero model calls; keep it that way.
3. **Gates are independent.** The Verifier recomputes every gate from artifacts. Never let a model output, a UI preference or a cached value bypass a gate.
4. **Ambiguity is not a bug to hide.** If wording supports two readings, add a bounded ambiguity with pre-compiled options and a `needs_review` trigger; do not pick a side silently.
5. **Synthetic data only.** Do not add real carrier wording, claimant PII, policy numbers or credentials.
6. **Money is integer cents.** Never use floating point for payouts, limits, caps or deductibles.

## Local setup

Requires Node 20.9+ (Node 24 recommended).

```bash
npm ci
npm run verify        # typecheck + 48 tests + evaluation report + production build
npm run dev           # http://localhost:3000
```

Live compile is optional. Copy `.env.example` to `.env.local` and add `GROQ_API_KEY` to run the model-backed agents. Without a key the pipeline uses deterministic fallbacks and the UI replays the recorded run.

Browser E2E (needs a local Chrome or Edge and a running app):

```bash
npm run build && npm start
npm run test:e2e      # 40 assertions against http://localhost:3000
```

## What to run before opening a PR

- `npm run verify` passes.
- If you touched UI or routes: `npm run test:e2e` passes and no route logs hydration or console errors.
- If you changed rules, claims or wording: the golden suite and mutation score must stay at 35/35 and 27/27, or you must explain and update the synthetic benchmark intentionally in the same PR.
- If you changed the evaluation harness: commit the regenerated `docs/eval-report.json` and note the delta in the PR.

## Where things live

| Path | Purpose |
|---|---|
| `src/core/policy.ts` | Synthetic Harbor Renters 2026 wording and section dispositions |
| `src/core/bundle.ts` | 14 base rules, 4 decision-armed resolution rules, 2 ambiguities |
| `src/core/engine.ts` | Deterministic claim kernel (ambiguity gate, grants, exclusions, limits, overrides, caps) |
| `src/core/verify.ts`, `verifyHelp.ts`, `certificate.ts` | Gates, clause accounting, mutation score, SHA-256 certificate |
| `src/core/claims.ts` | 35 golden cases, 120 seeded claims, illustrative legacy baseline |
| `src/core/analyze.ts`, `levers.ts` | Book analysis, option impacts, sandbox re-pricing |
| `src/agents/pipeline.ts`, `llm.ts`, `types.ts` | Six-agent orchestrator, Groq client, artifacts and deterministic fallbacks |
| `src/app/` | Landing page, nine workspace views, API route handlers |
| `tests/core.test.ts` | Golden claims + verification invariants |
| `scripts/eval.ts`, `e2e.mjs`, `compile-replay.ts` | Evaluation harness, browser E2E, replay recorder |
| `docs/` | Architecture, ADRs, evaluation methodology, runbook, submission dossier |

## Adding a new coverage scenario (contributor recipe)

1. Add synthetic wording + a section disposition in `src/core/policy.ts`.
2. Add rules in `src/core/bundle.ts` with verbatim citations and a typed predicate; add a bounded ambiguity if the wording is contested.
3. Add golden cases in `src/core/claims.ts` covering grant, exclusion, boundary and ambiguity triggers.
4. If the rule adds a mutable dimension, add mutants in `src/core/mutate.ts`.
5. Update any reason labels in `src/components/workspace/RulesView.tsx` if a new issuance/reason kind is introduced.
6. Run `npm run eval`; it fails loudly if clause accounting, citations, golden claims, mutants or gates regress.

## Style

- TypeScript strict mode; no `any` in new production code.
- Match the existing visual language: light zinc theme with white surfaces, zinc borders, a single emerald accent and semantic amber/rose/blue tones (`src/app/globals.css` variables). Prefer the shadcn/ui-style primitives in `src/components/ui/` (Button, Card, Badge) and `cn()` from `src/lib/utils.ts` for new UI.
- Use integer cents (`usd()` only at display boundaries).
- Format timestamps deterministically in UTC when a value can be server-rendered.
- Keep changes scoped; avoid unrelated refactors in the same PR.

## Reporting security or scope issues

Do not open a public issue for a suspected secret leak or vulnerability; follow [`SECURITY.md`](SECURITY.md). For wording or legal-scope questions, remember Rider is a synthetic demo and does not provide legal advice.
