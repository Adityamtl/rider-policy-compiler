# Changelog

All notable changes to Rider are recorded here. Rider uses the **bundle version** shown in the workspace and certificate (`1.4.0` plus any armed human decisions) as its product version for the synthetic Harbor Renters 2026 policy.

## Submission release — 2026-12-31

### Added

- **Policy compiler kernel** (`src/core/`): typed predicate DSL, deterministic evaluator, grant/exclusion/limit/override staging, ambiguity gate and fail-closed overlap guard. Zero LLM SDK or network imports.
- **Synthetic Harbor Renters 2026 product**: 5 forms (`HR-100`, `E1`, `E2`, `E3`, `CA-1`), 31 sections (21 operative, 2 definitions, 4 procedural, 4 out of scope) and a written disposition for every non-operative section.
- **Rulebook**: 14 base rules + 4 decision-armed resolution rules, with 34 verbatim citations checked character-for-character against their cited sections.
- **Ambiguity register**: two contested wordings (`amb-business-limit`, `amb-vehicle-theft`) compiled into bounded, versioned options. Unresolved triggers route matching claims to `needs_review` with $0 paid and no coverage rules executed.
- **Six-agent compile pipeline**: Reader, Librarian, Compiler, Adversary, Verifier and Scribe, streamed over NDJSON. Four agents use Groq-hosted `openai/gpt-oss-120b` / `openai/gpt-oss-20b` at compile time; Compiler and Verifier are deterministic. Every stage validates output with Zod and has a deterministic fallback.
- **Counterexample suite**: 35 golden claims (35/35 passing), 27 seeded mutants (27/27 killed), ambiguity/counterexample findings, and a 120-claim seeded book with an illustrative legacy baseline.
- **Verification and certificate**: six independent gates recomputed from artifacts; SHA-256 digest over canonical rules, decisions and gates; print-ready certificate page with JSON download.
- **Workspace**: landing page with live ruling toggle plus nine connected views — Overview, Wording, Rules, Counterexamples, Compile run, Decisions, Claims simulator, Impact Studio, Certificate.
- **API**: `GET /api/health`, `POST /api/compile`, `POST /api/evaluate`, `GET /api/runs` with schema validation and bounded concurrency.
- **Tests and evaluation**: 41 Vitest tests, a 40-assertion Playwright E2E script, and `npm run eval` writing the reproducible `docs/eval-report.json`.
- **Optional persistence**: compile-run checkpoints via Turso/libSQL when credentials are configured; in-memory otherwise.
- **Documentation**: architecture deep-dive, submission dossier, demo script, synthetic-policy notice, MIT license and third-party disclosures.
- **Walkthrough video**: 5:35 narrated technical walkthrough at <https://youtu.be/oCL3c8ALx5I>, recorded against production.

### Fixed

- Hydration mismatch (React #418) on the compile, decisions and certificate views caused by locale-dependent timestamp formatting. All server-rendered timestamps now format deterministically in UTC.
- Manual duplication issue where verifying a bundle containing selected resolution rules appended the option rules again; verification now deduplicates rules already present while still rejecting true duplicate ids.

### Repository engineering

- GitHub Actions CI workflow (`typecheck`, tests, evaluation harness, reproducibility check, production build).
- `npm run verify` aggregate gate.
- Contributing guide, security policy, issue and pull request templates, editor configuration.
- Architecture decision records, evaluation methodology, glossary, operator runbook and production roadmap.
- Route metadata: sitemap, robots, web manifest, JSON-LD and branded error/not-found states.

## Initial public build — 2026-12-30

- First public repository commit: deterministic policy compiler kernel, synthetic policy, six-agent pipeline, workspace, certificate and deployment to Vercel (<https://rider-phi-ebon.vercel.app>).
