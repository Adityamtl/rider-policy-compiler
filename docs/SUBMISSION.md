# Rider — Submission dossier

**Hackathon:** Zyrelyx Global AI Hackathon 2026
**Deadline:** December 31, 2026, 8:45 PM IST
**Judging:** January 1–8, 2027 · Winners announced January 9, 2027

| | |
|---|---|
| **Project** | Rider — Policy compiler with proof |
| **Tagline** | Insurance wording, compiled into rules a machine can defend. |
| **Entrant** | Aditya Mittal |
| **Repository** | <https://github.com/Adityamtl/rider-policy-compiler> (public, MIT) |
| **Live deployment** | **<https://rider-phi-ebon.vercel.app>** (Vercel production) |
| **Walkthrough video** | **<https://youtu.be/oCL3c8ALx5I>** (public YouTube, 5:35, 1080p, narrated) |
| **Architecture deep-dive** | [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) |
| **Evaluation report** | [`docs/eval-report.json`](eval-report.json) |

---

## 1. One-line pitch

Rider is a six-agent compiler that turns insurance policy wording, endorsements and state amendments into citation-locked executable rules, attacks them with counterexamples, and certifies the result — so claims can run on a deterministic kernel with zero model calls in the decision path.

## 2. Elevator pitch (short description)

> A policy is software, and carriers run it on assumptions buried in legacy scripts. Rider compiles policy forms into typed coverage rules where every rule quotes its source word-for-word, every rule is mutation-tested, and genuine wording conflicts are held open for a named human instead of silently guessed. The output is a versioned, SHA-256-certified bundle that evaluates claims deterministically — no LLM at claim time.

### Longer description

Insurance wording drifts faster than code. Endorsements amend, replace and contradict each other, and state amendments land on top. When a carrier hard-codes an interpretation into a legacy rating script, the payout becomes unauditable: nobody can say which sentence produced $2,000 instead of $4,500, or whether the script even considered a conflicting clause.

Rider rebuilds that pipeline around a simple loop: **Compile → Counterexample → Certify**.

- **Compile.** Six agents — Reader, Librarian, Compiler, Adversary, Verifier, Scribe — turn a synthetic five-form renters policy (Harbor Renters 2026: base HR-100, endorsements E1/E2/E3, California amendment CA-1) into 14 base rules plus 4 decision-armed rules. Every rule carries its source quote, checked character-for-character against the cited section.
- **Counterexample.** The Adversary mutates one rule dimension at a time (deductibles, limits, caps, exclusions, overrides). A 35-claim golden suite must kill all 27 seeded mutants. Where wording genuinely supports two readings — E1’s $2,500 business-property limit vs Coverage C’s $500 sublimit, or E2’s worldwide theft grant vs Exclusion X4 for unattended vehicles — the kernel refuses to guess: matching claims route to `needs_review` with $0 paid and no coverage rules executed.
- **Certify.** A reviewer picks one of the pre-compiled options, signs a rationale, and those resolution rules become part of a new bundle version. The independent Verifier recomputes six gates, and the certificate binds rules, decisions and gates to a deterministic SHA-256 digest.

On a 120-claim synthetic book, the open bundle pays **$266,131** versus **$341,700** for a legacy baseline with hard-coded assumptions and seeded mapping defects. Recording the two human readings moves the book anywhere from **$266,131 to $309,708** — a **$43,577** range that legacy code silently decided without asking anyone.

The model does language work at compile time. Deterministic TypeScript does proof and payout. Claim evaluation makes **zero model calls**.

## 3. The problem

1. **Interpretation is invisible.** Legacy policy-admin scripts encode a reading of ambiguous clauses as numbers. When the reading is wrong, every matching claim inherits the error, and there is no artifact to audit.
2. **Amendments collide.** State amendatory endorsements narrow or remove coverage from endorsements. For example, CA-1 removes E3 water-backup coverage entirely for California apartments above the second story, caps it at $2,500 for two-story apartment buildings, and does not reach townhouses. A script that ignores this pays $4,500 where the wording requires $0 or $2,000.
3. **LLM chat doesn’t fix it.** A chatbot over a policy PDF adds a second non-deterministic system to the decision path. Regulated payouts need reproducibility, citations and tests.
4. **Nobody accounts for what was skipped.** Excluded coverages, conditions and definitions often vanish into “not implemented”. Auditors cannot distinguish “out of scope by decision” from “forgotten”.

## 4. The solution: what was built

### The six-agent compile pipeline

| Agent | Mode | Responsibility | Guardrail |
|---|---|---|---|
| Reader | LLM + tools (`openai/gpt-oss-120b`) | Classify all 31 sections and summarise | Verified inventory is canonical; disagreements shown (recorded run: 29/31 agree, 2 shown) |
| Librarian | LLM + deterministic index | Precedence notes across documents | Citation index and 34 verbatim quote checks are computed by tools |
| Compiler | Deterministic, zero tokens | Lower operative clauses into typed rules | 14 base + 4 decision-armed rules, byte-identical every run, 0 uncited |
| Adversary | LLM + kernel | Propose probes and predict outcomes; mutate rules | Kernel evaluates every probe and 27 mutants; wrong predictions shown, never patched (recorded run: 3/3 confirmed) |
| Verifier | Deterministic | Recompute six gates | Schema, citation lock, clause accounting, golden claims, mutation score, ambiguity routing |
| Scribe | LLM (fast model) | Implementation memo and caveats | Documentation only; excluded from the certificate digest; deterministic fallback |

`src/core` has no LLM SDK and no network access. Models appear only in `src/agents/llm.ts`, imported by server-side API routes and the replay recording script.

### The workspace (live and interactive)

- **Landing page** with a live hero ruling: toggle how the E2/X4 conflict is read and watch the kernel answer $0 (needs review), $3,100, or denied.
- **Overview** — proof metrics, open-decision cards with pre-recording impact, gate status, book triage vs legacy.
- **Wording** — all five synthetic forms with quoted phrases highlighted and linked to the rules that cite them; dispositions on non-operative sections.
- **Rules** — every rule in plain English and typed predicate code, with verbatim citations and whether a decision-armed rule is armed.
- **Counterexamples** — findings, 35 golden claims, 27 mutants with the case that killed each, and the Rider-vs-legacy ledger for all 120 claims.
- **Compile run** — the real streaming six-agent pipeline (live with a Groq key or recorded replay) with per-agent artifacts and persisted run history.
- **Decisions** — clauses in tension, two pre-compiled options per ambiguity, rationale and reviewer, live book impact, change/reopen.
- **Claims simulator** — edit claim facts and see verdict, payout arithmetic, caps, exclusions, full trace with citations, legacy comparison, and a ready `curl` request.
- **Impact studio** — 8 sandbox levers re-price all 120 claims instantly (limits, caps, deductibles) without touching the certified bundle.
- **Certificate** — print-ready, downloadable implementation certificate with SHA-256 digest and decision register.

### Technical highlights

- **Typed predicate DSL** (`and/or/not/has/scheduled/eq/gt/in/…`) with a deterministic evaluator, human describer and code printer.
- **Ambiguity gate** as step 1 of the kernel: unresolved trigger → `needs_review` with clauses in tension and $0 payout.
- **Fail-closed overlap guard**: if two grants ever match one claim, the kernel routes to review rather than double-paying.
- **Citation lock**: Zod schema plus runtime gate verify every quote is a verbatim substring of its cited section; 34/34 pass.
- **Clause accounting**: 21/21 operative sections cited; 10/10 non-operative sections have written dispositions.
- **Mutation testing**: 27 seeded mutants (zero deductible, widen limit, disable/double cap, disable exclusion/override), 27/27 killed by the 35-case golden suite.
- **Coordinate integrity**: all money is integer cents; no floating point currency.
- **Reproducible certificate**: SHA-256 over canonical JSON (`@noble/hashes`), deterministic across runs, changes when either the decision map or the reading changes.
- **Safe LLM integration**: Zod validation of model output, timeouts, 429 fast-model fallback and deterministic fallbacks at every LLM stage; provider failures degrade to labelled fallbacks, never to broken gates.
- **Optional Turso persistence**: compile-run checkpoints stored via `@libsql/client` when configured, in-memory otherwise; replay bundled for offline demos.
- **Documented, accessible UI**: self-hosted fonts, print A4 stylesheet, mobile drawer, 40-assertion browser E2E passing, no horizontal overflow at 390×844.

## 5. How it was built

- **Dates:** all code, prompts, synthetic wording, datasets and docs were created in December 2026, inside the submission window. This repository was initialized for this project; no prior repo was reused.
- **Process:**
  1. Research into policy compilation, legacy rule-engine failure modes and hackathon landscape; chose insurance policy implementation as a high-depth, under-represented B2B problem.
  2. Authoring **Harbor Renters 2026** — five synthetic forms with deliberate real-world interactions: E1 business limit overlap, E2 worldwide theft vs X4, E3 replacing X2 but not X1, CA-1 narrowing E3 by state, dwelling type and story count.
  3. Building the deterministic kernel, rule DSL, citation/coverage/mutation verifiers, 35 golden cases, 120-claim seeded book and illustrative legacy baseline.
  4. Adding the six-agent compile pipeline with live Groq calls, schema validation and fallbacks; recording the passing replay.
  5. Building the full Next.js workspace and certificate, browser-testing 40 assertions, fuzzing layout at mobile width, and writing the evaluation harness.
- **Stack:** Next.js 16.5 (App Router), React 19.3, TypeScript 7.1 (strict), Tailwind CSS 4.3 with shadcn/ui-style primitives (Radix Slot, class-variance-authority, clsx, tailwind-merge), Zod 4, `@noble/hashes`, `@libsql/client`, lucide-react, Geist, motion; Vitest, tsx, playwright-core; Groq `openai/gpt-oss-120b` and `openai/gpt-oss-20b` at compile time only.
- **AI assistance:** built with OpenCode as an AI coding agent; every artifact is verified by tests, type checks, evaluation harness, production build and browser E2E.

## 6. Challenges and what was learned

- **Making the ambiguity real, not decorative.** Early versions treated ambiguity as a flag. The stronger design makes it a gate with pre-compiled, versioned resolution rules and a live book impact before the reviewer records anything. That changed the UI and the certificate design.
- **Keeping models on a short leash without making them decorative.** Models genuinely contribute (reading, precedence notes, adversarial probes, memo), but every model output is checked against deterministic tools and every stage has a fallback. We learned to show model errors rather than hide them — e.g. the Adversary’s wrong prediction in an earlier run and Reader’s two classification disagreements are displayed honestly.
- **Getting verification gates to compose with decisions.** A subtle bug surfaced during browser E2E: verifying a bundle that already contained selected resolution rules appended all option rules again and produced false duplicate-id failures. Fixed by deduplicating against rules already present while still detecting duplicates in the input bundle; covered by tests and E2E.
- **Determinism vs latency.** Free-tier model calls rate-limit and can be slow or return invalid JSON. Timeouts, fast-model fallback, 429 retry and deterministic per-stage fallbacks keep the pipeline reliable while the recorded replay guarantees an offline judge demo.
- **Designing a financial-grade UI.** The interface had to feel like an audit instrument rather than a generic dashboard: a light shadcn/ui-style zinc system with white surfaces, zinc borders, one emerald accent, Geist typography, real Button/Card/Badge primitives and motion-driven hero transitions. Responsive bugs — including a 436px mobile grid blowout caused by an architecture code block — had to be found with real browser measurements.

## 7. Accomplishments we’re proud of

- A real, complete vertical slice: wording → compiled rules → counterexamples → human decision → deterministic claim → certificate.
- **21/21** operative clauses compiled, **34/34** verbatim quotes verified, **35/35** golden claims, **27/27** mutants killed, **6/6** gates.
- **Zero LLM calls** per claim evaluation, exposed explicitly in the API response and UI.
- **Two genuinely hard wording conflicts** modeled end-to-end with live dollar impact across a 120-claim book ($43,577 spread between readings).
- **Reproducible certificate** whose digest changes with decisions and is stable on recomputation.
- **A real streaming multi-agent pipeline** with recorded artifacts, plus a **40-assertion browser E2E** and **48 unit/integration tests**.
- Honest boundaries: synthetic policy, out-of-scope coverages named on the certificate, deterministic fallback for every model call, legacy baseline labelled illustrative.

## 8. What’s next

1. Durable, authenticated decision register (Postgres/libSQL, reviewer SSO, signatures, Merkle audit chain).
2. Real policy ingestion (PDF/ACORD) feeding the same Reader → Librarian → Compiler loop.
3. SMT/SAT rule-overlap and completeness checks to complement mutation testing at larger rule counts.
4. Export adapters for carrier admin/rating engines and filing-impact review workflows.
5. Expansion to homeowners, auto physical damage and BOP, with multi-state amendatory matrices.

## 9. Market & business model

- **Buyers:** P&C carriers (personal and small commercial lines), MGAs, TPAs and policy-administration vendors who must keep policy wording, admin-system rules and filings in sync.
- **Wedge:** pre-filing and post-filing **implementation assurance** — compile the wording, prove it against a test suite, and produce an auditable certificate that the admin engine matches the form. Start with one product line in one state (renters property, then homeowners and BOP), expand by form library.
- **Value:** fewer silent mis-implementations, faster filing-to-market cycles, auditable decisions when wording is contested, and a regression suite that survives form and state-amendment changes.
- **Pricing direction:** per-product-version implementation certificate + change-impact reviews; enterprise workspace with durable decision records, SSO, integrations and audit logs.
- **Why now:** AI can read and cross-reference forms at low cost, but regulated payouts still need deterministic, reproducible behavior. Rider supplies exactly that split: models for language work, deterministic code for proof, humans for genuine ambiguity.

## 10. Reproducibility & evaluation

```bash
npm install
npm test                  # 48 tests pass
npm run eval              # prints the full report and rewrites docs/eval-report.json
npm run typecheck         # clean
npm run build             # production build
npm run dev               # http://localhost:3000
# with app running:
npm run test:e2e          # 40 browser assertions against local Chrome/Edge
# optional live compile replay (needs GROQ_API_KEY in .env.local):
npm run compile:replay
```

### Judging rubric mapping

| Rubric criterion | Where to look |
|---|---|
| **Technical Architecture & Engineering Depth (35%)** | Deterministic kernel with typed predicate DSL and fail-closed overlap guard; 14 base + 4 decision-armed rules; citation lock, clause accounting, 35 golden claims, 27 mutants; six-agent pipeline with authority limits and deterministic fallbacks; SHA-256 certificate; Turso persistence option; `docs/ARCHITECTURE.md`; 48 tests. |
| **Innovation & Originality (25%)** | Compiling contested wording into a first-class ambiguity gate with pre-compiled, versioned human resolution rules; mutation-tested rulebook; certificate of implementation fidelity; hard boundary between compile-time agents and a zero-LLM claim kernel. |
| **Real-World Utility & Scalability (25%)** | A real problem for carriers/MGAs/TPAs; live simulator, Impact Studio re-pricing 120 claims, decision book impact; documented production path to durable decision register, SMT checks, admin-engine adapters and more lines; clear buyer and pricing direction. |
| **Execution & Demo Clarity (15%)** | Deployed app works without keys; nine connected workspace views; live/recorded six-agent compile; reproducible `eval` report; 40-assertion E2E; demo video script; explicit scope and disclosures. |

## 11. Required disclosures

- **Original work / build window.** All application code, prompts, synthetic Harbor Renters 2026 wording, synthetic claims, legacy baseline, design and documentation were created during the Zyrelyx hackathon submission window (December 2026). No pre-existing application repo was reused.
- **Third-party components.** Open-source packages (Next.js, React, TypeScript, Tailwind CSS, Radix Slot, class-variance-authority, clsx, tailwind-merge, Zod, `@noble/hashes`, `@libsql/client`, lucide-react, Geist fonts, motion, Vitest, tsx, playwright-core) are used unmodified under their licenses (MIT, Apache-2.0, ISC, OFL-1.1). A full table is in the [README](../README.md#hackathon-disclosures).
- **LLM providers.** Groq hosts the open-weight models used at compile time (`openai/gpt-oss-120b` primary, `openai/gpt-oss-20b` fast fallback). No LLM is used at claim evaluation time. The project supports any OpenAI-compatible endpoint via configuration. No real user data is sent to any provider.
- **AI coding assistance.** Built with OpenCode as an agentic pair-programmer; output verified by automated tests, type checking, build and browser E2E.
- **Data.** Synthetic only. “Harbor Mutual Insurance Company” is fictional; all names, claims and events are generated. No real carrier, consumer or claims data is included.
- **Legal / regulatory.** Not legal advice; not an insurance product; no regulatory filing. Certificates describe implementation fidelity to the synthetic wording only.
- **Demo persistence.** Decisions and levers are stored in the visitor’s browser `localStorage`; compile-run checkpoints use in-memory storage unless Turso env vars are set. No reviewer authentication in this demo.
- **Demo policy scope.** Coverage C personal property, exclusions X1–X5, E1 property effects, E2, E3 and CA-1. Coverage D, E, F, E1 business liability and claims-handling conditions are out of scope and listed on the certificate.

## 12. Walkthrough video

**<https://youtu.be/oCL3c8ALx5I>** · 5:35 · 1080p · public YouTube · [timestamped transcript](TRANSCRIPT.md).

| Time | Scene |
|---|---|
| 00:00 | Intro — the thesis: compile, counterexample, certify |
| 00:04 | Landing — the problem and a live E2/X4 ruling: needs review ($0) → E2 controls ($3,100) → exclusion controls (denied) |
| 01:01 | Workspace overview — proof at a glance, open decisions |
| 01:21 | Wording — verbatim source highlights, E3, explicit dispositions |
| 01:43 | Rules — typed predicates, arithmetic, locked citations, decision-armed rules |
| 02:01 | Compile — **live** six-agent Groq run, 6/6 gates, Reader/Librarian/Compiler/Adversary/Verifier/Scribe artifacts |
| 02:56 | Counterexamples — findings, 27/27 mutants killed, legacy ledger |
| 03:21 | Decisions — record Replacement (+$22,500) and Exclusion controls; bundle version changes |
| 04:00 | Claims simulator — CA-1 caps a two-story apartment at $2,500; townhouse pays $3,500 with full trace |
| 04:34 | Impact Studio — Coverage C to $40,000 moves two fire claims, sandbox only |
| 04:54 | Certificate — changes the business-limit reading, digest changes, downloads certificate JSON |
| 05:24 | Outro — guarantees, links and scope |

The video is recorded against the production app. The compile shown is a real run; that particular run had Reader agreement 26/31 and Adversary predictions confirmed 2/3, both displayed honestly in the UI. The recorded replay (`src/agents/replay.json`) and `docs/eval-report.json` come from a 29/31 and 3/3 run. Run-to-run variation is expected because those stages are live model calls; gates are always recomputed deterministically.

## 13. Submission checklist

- [x] Production Vercel URL live at <https://rider-phi-ebon.vercel.app> (verified in production; re-check in a fresh incognito window before submitting).
- [x] Publish the walkthrough video and link it from the README and this dossier: <https://youtu.be/oCL3c8ALx5I>.
- [x] Confirm GitHub repo is public, default branch `main`, no secrets in history (`.env.local` untracked and ignored; `.vercel` ignored).
- [x] Attach architecture diagram / screenshots if the Devpost form asks (files in `docs/screenshots/`; screenshots also embedded in README).
- [ ] Paste sections 1–4 into the Devpost “About the project” field; adjust within character limits.
- [ ] Add team members only if applicable.
- [ ] Submit before **Dec 31, 2026, 8:45 PM IST** and confirm the email/Devpost confirmation.
