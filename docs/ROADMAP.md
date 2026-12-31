# Production roadmap

Rider today is a working proof of concept on a synthetic renters product. This roadmap describes what it would take to run it on real policy wording in a regulated carrier, MGA, TPA or policy-administration environment. It is organized by risk retired, not by feature count.

## What ships today (v1.4.0)

- Deterministic kernel, 14 base rules + 4 decision-armed rules, two ambiguities with pre-compiled options.
- Citation lock, clause accounting, 35 golden claims, 27 mutants, six independent gates, SHA-256 certificate.
- Six-agent compile pipeline with a live Groq path, recorded replay, Zod validation and deterministic fallbacks.
- Interactive workspace, decision register (browser-local), simulator, Impact Studio and certificate.
- 48 unit/verification tests, 40-assertion browser E2E, reproducible evaluation harness.

## Horizon 1 — Audit-grade single-tenant pilot (0–3 months)

**Goal:** one product line, one state, real reviewers, fully auditable.

| Workstream | Deliverable | Why it matters |
|---|---|---|
| Durable decision register | libSQL/Postgres schema for decisions, options, rationale, reviewer identity, timestamps, bundle version; append-only audit events | Browser `localStorage` is a demo boundary, not an audit record |
| Reviewer identity | SSO/OIDC, role checks (reviewer vs viewer vs admin), signed decision records | A named human must be attributable and authorized |
| Signed certificates | Sign the canonical certificate digest with a server key; publish verification endpoint and offline verifier | SHA-256 detects accidental drift; a signature binds an issuer |
| Real compile persistence | Durable run history and artifact retention when Turso/libSQL is configured; explicit retention policy | In-memory checkpoints vanish on cold starts |
| Security baseline | Rate limits, request size limits, CSP and security headers, provider spend caps, secret rotation runbook | Public route handlers need abuse controls before real use |
| CI and release | CI required on `main`, preview deployments, tagged releases, migration checks | Changes to rules or gates must be reviewable |

**Exit criteria:** a reviewer can record a reading, see it attributed and signed, and an auditor can replay the certificate and every decision from durable storage.

## Horizon 2 — Real wording and carrier workflow (3–9 months)

**Goal:** compile an actual filed product and keep it synchronized through filing changes.

| Workstream | Deliverable | Why it matters |
|---|---|---|
| Form ingestion | PDF/ACORD ingestion to frozen, versioned wording editions with stable section ids; OCR confidence surfaced | Rules must cite an immutable text artifact |
| Assisted rule authoring | Model proposes candidate rules and citations; deterministic citation/overlap/mutation tools reject or accept; human approves | Scales the compile step without surrendering authority |
| Verification depth | SMT/SAT checks for trigger overlap, unreachable rules, exclusion gaps and cap interactions; exhaustive numeric-domain checks around boundaries | Mutation testing finds golden-suite gaps, not all logical gaps |
| Golden-case studio | Carrier-maintained regression cases exported from historical claims and underwriting intent, with coverage reports by rule/stage | The suite must evolve with the product |
| Export adapters | Compile to carrier admin/rating engines (e.g. guidewire/duck-creek-style rule exports) or a documented intermediate representation | Proof must connect to the system that actually pays claims |
| Filing diff review | Compare two wording editions and show rule, citation, decision and book-impact deltas before filing | Form changes are where silent drift enters |

**Exit criteria:** one real renters or homeowners form version compiled, verified and diffed against its successor, with a reviewer-approved rulebook and a reproducible certificate.

## Horizon 3 — Multi-line assurance platform (9–18 months)

**Goal:** Rider as the implementation-assurance layer across products and states.

- **Line expansion:** homeowners, auto physical damage and BOP, with multi-state amendatory matrices and shared clause libraries.
- **Portfolio simulation:** test levers and proposed wording changes against realistic books with explainable movers, reserving/actuarial handoff and scenario comparison.
- **Decision governance:** precedent library across states and products, escalation paths, expiry/review dates for interpretations, conflict-of-interest separation.
- **Observability and evaluation:** model-judgment quality dashboards (Reader agreement, Adversary confirmation), drift alerts when prompts/models change, per-run cost budgets.
- **Tenancy and scale:** multi-tenant workspaces, row-level isolation, regional storage, batch claim evaluation APIs and queue-backed compile jobs.
- **Audit ecosystem:** public verifier, exportable evidence packages, SIEM/GRC integrations and retention controls.

## Deliberate non-goals

- **No model-based claim adjudication.** Rider's value depends on deterministic payouts; adding a model to the claim path would erase that guarantee.
- **No legal coverage opinions.** Recorded decisions are implementation interpretations by named reviewers. Legal review remains a separate, human process.
- **No "chat with your policy" feature.** Conversational Q&A is a different product with different failure modes; Rider's claim is auditability.
- **No fully autonomous rule approval.** The pipeline proposes, deterministic tools check, and a named human approves contested readings.

## Key risks and mitigations

| Risk | Mitigation |
|---|---|
| Wording changes silently invalidate rules | Frozen wording editions, citation lock, filing diff review, CI gates |
| Golden suite gives false confidence | Mutation score, planned SMT/overlap checks, human review of coverage by rule and stage |
| Model provider outage, latency or rate limits | Deterministic fallback for every LLM stage, fast-model fallback, replay for offline demos, no model in gates |
| Reviewer decisions lack provenance | Durable signed register, SSO, append-only events, explicit expiry/review |
| Regulatory or legal exposure | Clear scope boundaries on every certificate, synthetic-only demo, separate legal review in production sales |
| Benchmark overclaim | Label the legacy baseline illustrative; report observed metrics; publish methodology and limitations |

## Success measures for a pilot

- **Fidelity:** 100% of operative clauses compiled or explicitly dispositioned; 100% of citations verbatim in verified editions.
- **Change safety:** every wording or reading change produces a new version, digest and diff; no silent payout change.
- **Review latency:** median time from contested-claim flag to recorded, attributable reading.
- **Operational quality:** zero unresolved ambiguity triggers paid without a recorded reading; zero model calls in claim evaluation.
- **Adoption:** number of form versions under certification and percentage of wordings changes routed through the certificate pipeline.
