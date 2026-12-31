# Rider — Policy compiler with proof

**Insurance wording, compiled into rules a machine can defend.**

Rider is a six-agent compiler that turns insurance policy forms, endorsements and state amendments into **citation-locked executable coverage rules**, attacks those rules with counterexamples, and issues a **reproducible implementation certificate**. Claims then run on a deterministic TypeScript kernel with **zero model calls in the decision path**.

Built for the **Zyrelyx Global AI Hackathon 2026** (Dec 31, 2026 deadline).

| | |
|---|---|
| **Live app** | **<https://rider-phi-ebon.vercel.app>** · production on Vercel |
| **Walkthrough video** | **[Watch the 5:35 technical walkthrough on YouTube](https://youtu.be/oCL3c8ALx5I)** — live six-agent compile, human decisions, claims simulator, certificate |
| **Video transcript** | [`docs/TRANSCRIPT.md`](docs/TRANSCRIPT.md) — timestamped narration aligned to the published edit |
| **Architecture deep-dive** | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) |
| **Demo script / shot list** | [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md) |
| **Reproducible evaluation** | [`npm run eval`](scripts/eval.ts) → [`docs/eval-report.json`](docs/eval-report.json) |
| **Demo product** | Harbor Renters 2026 — a **synthetic** renters policy written for this build |

> **Not legal advice. Not an insurance product.** Harbor Renters 2026 and Harbor Mutual are synthetic and authored for this demo. Rider certifies *implementation fidelity* between synthetic wording and executable rules. See [Scope, limitations & responsible use](#scope-limitations--responsible-use).

---

## The problem

A personal-lines policy is software. Its “source code” is prose spread across a base form, endorsements and state amendatory endorsements — documents that replace, narrow and contradict each other. Most carriers, MGAs and TPAs still run that logic in legacy scripts and rating tables where:

- a clause change is hand-translated into code, and the translation is invisible;
- a hard-coded number silently decides a genuine wording conflict;
- a state amendment lives in tribal knowledge, not in the decision path;
- nobody can reproduce why a claim paid $2,100 instead of $4,500.

Bolting a chatbot onto a policy PDF adds a second source of uncertainty: non-deterministic answers with no audit trail. Rider takes the opposite approach. Models do **language work at compile time** — reading, cross-referencing, red-teaming, writing documentation. Deterministic code does **proof and payout**.

---

## What Rider does

**Compile → Counterexample → Certify.**

1. **Compile.** Five synthetic forms — Harbor Renters base `HR-100`, endorsements `E1` Home Business, `E2` Scheduled Electronics, `E3` Water Backup, and `CA-1` California amendatory endorsement — are read by the agent pipeline and lowered into **14 base rules** plus **4 decision-armed resolution rules** across four stages: grants, exclusions, limits, overrides. Every rule cites its source wording **verbatim**.
2. **Counterexample.** The Adversary mutates rule dimensions one at a time and the Verifier runs a golden-claim suite against them. Where the wording genuinely supports two readings, the kernel refuses to pick a side: the **ambiguity gate** routes matching claims to a named human decision with **$0 paid and no coverage rules executed**.
3. **Certify.** An independent Verifier recomputes six gates from artifacts. The certificate binds the composed rules, the decision map and gate outcomes into a SHA-256 digest. Change a reading and the digest changes.

### Three worked examples you can try in the live app

| Scenario | Open (no human decision) | After a decision | Why it matters |
|---|---|---|---|
| **$4,000 home-office inventory lost in a fire** with E1 attached | `needs_review` · $0 | **$2,250** (replacement: $2,500 cap) or **$2,750** (stacked: $3,000 cap), both less the $250 deductible | E1 says the most paid is $2,500 “under this endorsement”. Does that replace Coverage C’s $500 business-property sublimit or add to it? At exactly $2,500 the readings agree; at $2,500.01 they diverge by $500. |
| **Scheduled $3,200 camera stolen from a locked car** with E2 attached | `needs_review` · $0 | **$3,100** (E2 worldwide theft controls, less the $100 E2 deductible) or **$0** (Exclusion X4, unattended vehicle, controls) | E2 promises worldwide theft coverage for Scheduled Items. X4 excludes theft from an unattended vehicle. The wording does not say which wins. |
| **$4,000 water backup in a California two-story apartment** with E3 attached | — | **$2,000** · covered | CA-1 ¶3 caps E3 at $2,500; $2,500 − $500 E3 deductible = $2,000. The same amendment **removes E3 entirely** for apartments above the second story, does **not** reach a three-story townhouse, and does not reach other states. The legacy baseline ignores CA-1 and pays $4,500. |

Try them in **Claims simulator** (`/workspace/simulator`) and **Decisions** (`/workspace/decisions`).

---

## Headline results

Every number below is recomputed by `npm run eval` (output stored in [`docs/eval-report.json`](docs/eval-report.json)) and covered by `npm test`:

| Measure | Result |
|---|---|
| Policy forms / sections | 5 forms · 31 sections = 21 operative + 2 definitions + 4 procedural + 4 explicitly out-of-scope |
| Operative clauses compiled | **21 / 21** (100%); 10/10 non-operative sections carry a written disposition |
| Verbatim citations locked | **34 / 34** quotes across 18 compiled rules, checked character-for-character against their cited section |
| Rule coverage | 3 grants · 8 exclusions · 6 limits · 1 override (14 base + 4 decision-armed) |
| Golden claim suite | **35 / 35** passing (22 covered, 10 denied, 3 route to open review) |
| Seeded mutation score | **27 / 27** mutants killed (100%); each mutant changes one rule dimension (deductible, limit, cap, exclusion or override) |
| Ambiguities held for a human | **2** contested wordings; **4** pre-compiled resolution options (2 each), all versioned |
| Independent gates | **6 / 6** passing: DSL schema, citation lock, clause accounting, golden claims, mutation score, ambiguity routing |
| 120-claim book: open bundle | 80 covered · 24 denied · **16 routed to review** · **$266,131** paid vs **$341,700** legacy baseline (**−$75,569**) |
| 120-claim book: decision range | **$266,131 – $309,708** depending on the two human readings (spread **$43,577**); legacy baseline is **$341,700** in every scenario |
| Legacy disagreement ledger | 28 rows in the open bundle: 12 seeded legacy defects + 16 open-decision rows. With both decisions recorded the ledger narrows to 12–28 rows; in the best case (Replacement + E2 controls) only the 12 seeded legacy defects remain. |
| Live compile replay | 6 agents · 31/31 sections parsed · 3/3 model probe predictions confirmed by the kernel · 6/6 gates · ~6.1 s on Groq `openai/gpt-oss-120b` (Scribe on `gpt-oss-20b`) |

> The 120-claim legacy baseline is a **constructed illustration** of how hard-coded assumptions behave — not a measured industry benchmark. The legacy script deliberately contains two historic mapping defects plus baked-in readings (E1 as a replacement, E2 overriding X4, no CA-1). See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md#6-the-120-claim-book-and-legacy-baseline).

---

## Screenshots

| Landing — a live ruling, not a mockup | Workspace overview — proof at a glance |
|---|---|
| ![Rider landing page with the live E2 vs X4 ruling card](docs/screenshots/landing.png) | ![Harbor Renters 2026 workspace overview](docs/screenshots/workspace-overview.png) |
| **Rules** — plain English, typed predicate, verbatim citations | **Claims simulator** — CA-1 caps E3 at $2,500 in a two-story apartment |
| ![E3 rule expanded with typed predicate and four verbatim citations](docs/screenshots/rules-proof.png) | ![Simulator showing $2,000 payout under E3 capped by CA-1](docs/screenshots/simulator-ca-two-story.png) |
| **Decisions** — contested wording, pre-compiled readings, signed rationale | **Certificate** — all decisions recorded, digest bound to rules + decisions + gates |
| ![Decision register with the replacement reading recorded](docs/screenshots/decisions-recorded.png) | ![Implementation certificate for Harbor Renters 2026](docs/screenshots/certificate.png) |

More captures — [Wording](docs/screenshots/wording.png), [Compile run](docs/screenshots/compile-run.png), [Counterexamples](docs/screenshots/counterexamples.png), [Mutants](docs/screenshots/counterexamples-mutants.png), [Decisions open](docs/screenshots/decisions-open.png), [Impact studio](docs/screenshots/impact-studio.png), [Certificate with open decisions](docs/screenshots/certificate-open.png), [full certificate](docs/screenshots/certificate-full.png).

---

## The workspace

| View | What a reviewer can do |
|---|---|
| **Overview** | See live bundle state, open decisions, gate results, book triage vs legacy, rulebook composition and the six-agent pipeline. |
| **Wording** | Read all five synthetic forms. Phrases quoted by a rule are highlighted; non-operative sections show their disposition. Jump from a clause to the rules that cite it. |
| **Rules** | Inspect every rule in plain English and in the typed predicate DSL. Every rule expands to its verbatim citations. Decision-armed rules show whether they are armed or awaiting a reading. |
| **Counterexamples** | Findings (ambiguity, boundary, precedence, mutation), the 35-case golden suite, the 27-mutant table with the case that killed each mutant, and the Rider-vs-legacy ledger for all 120 claims. |
| **Compile run** | Run the real six-agent pipeline with streaming NDJSON events (live when `GROQ_API_KEY` is configured) or replay the recorded Groq run. Inspect per-agent artifacts: Reader inventory agreement, Librarian precedence notes, Adversary probe predictions vs kernel verdicts, Verifier gates, Scribe memo. |
| **Decisions** | Read the clauses in tension, pick one of the pre-compiled options, sign a rationale, and see the book re-price before recording. Change or reopen a reading at any time. |
| **Claims simulator** | Edit claim facts and re-run the kernel in the browser. See headline, payout arithmetic, caps, active/neutralised exclusions, full rule trace with citations, legacy comparison, and a ready-to-run `curl` for `/api/evaluate`. |
| **Impact studio** | Move 8 policy levers (limits, caps, deductibles). All 120 claims re-price instantly; see delta, claim movers and decision flips. Sandbox only — never touches the certified bundle. |
| **Certificate** | Reproducible implementation certificate with SHA-256 digest, scope, gate record, decision register and attestation. Download JSON or print to PDF. |

All interactive state (recorded decisions, rationale, reviewer, Impact Studio levers) persists in the browser’s `localStorage` for this demo.

---

## Architecture at a glance

```mermaid
flowchart LR
  subgraph CT["Compile time · model calls allowed"]
    direction TB
    F["Forms · endorsements · state amendment"] --> R["Reader<br/>LLM + tools"]
    R --> L["Librarian<br/>LLM + deterministic index"]
    L --> C["Compiler<br/>deterministic · 0 tokens"]
    C --> A["Adversary<br/>LLM proposes · kernel disposes"]
    A --> V["Verifier<br/>deterministic · 6 gates"]
    V --> S["Scribe<br/>LLM · memo only"]
  end

  subgraph RT["Claim time · deterministic · 0 model calls"]
    direction TB
    CL["Claim facts"] --> K["Kernel<br/>ambiguity gate → grants → overrides → exclusions → limits → deductible"]
    K --> O["Verdict + trace + citations"]
  end

  V --> B["Versioned bundle + certificate digest"]
  H["Human decision record"] --> B
  B --> K
  S -. "documentation only, not in digest" .-> B
```

**The boundary that matters:** Reader, Librarian, Adversary and Scribe may use an LLM because language is their job. None of them can write a rule, alter a citation, change a gate or decide a payout. Compiler and Verifier are deterministic tools. At claim time, **no agent and no network call runs**.

| Agent | Mode | What the model may do | What deterministic code enforces |
|---|---|---|---|
| **Reader** | LLM + tools | Classify all 31 sections as operative / definition / procedural / not_modeled | The verified inventory is canonical. In the recorded run Reader parsed 31/31 sections and agreed with 29/31 dispositions; the 2 disagreements (`E2-II`, `CA-1-I`) are shown, not hidden. |
| **Librarian** | LLM + deterministic index | Write 3–5 plain-language precedence notes across the five forms | The citation index and verbatim quote check are built by tools. Model notes cannot alter the index. |
| **Compiler** | Deterministic | — (zero tokens) | Lowers operative clauses into 14 base rules + 4 decision-armed rules, all typed and cited. Byte-identical on every run. |
| **Adversary** | LLM + tools | Propose 3 claim probes and predict their outcomes | The kernel evaluates the probes and 27 seeded rule mutants. Wrong model predictions are recorded, never patched. |
| **Verifier** | Deterministic | — | Recomputes schema, citation lock, clause accounting, golden claims, mutation score and ambiguity routing from artifacts. No model has a vote. |
| **Scribe** | LLM (fast model) | Draft a 120–170 word implementation memo and caveats for Product Counsel | The memo is excluded from the certificate digest and cannot change any gate. A deterministic memo is used if the model is unavailable. |

### The deterministic kernel

`src/core/engine.ts` is a pure function: `evaluateClaim(claim, decisions) → EvaluationResult`. No network, randomness, wall-clock reads, or model calls.

1. **Ambiguity gate.** For every unresolved ambiguity, evaluate its trigger. A match returns `needs_review` with the clauses in tension, `payout: 0`, and no coverage rules executed.
2. **Match every rule once** against the claim facts (state, dwelling type, stories, endorsements, peril, location, business use, category, amount, scheduled item).
3. **Neutralisation.** A matched grant or override can neutralise an exclusion by id.
4. **Coverage.** Active exclusions not neutralised by a matched override/grant defeat coverage. Exactly one grant must survive; **overlapping grants fail closed to `needs_review`** rather than double-paying.
5. **Limits.** Every matched limit rule targeting the active grant (or `all`) reduces the effective limit via `min`.
6. **Payout.** `max(0, min(claimed, effective limit) − deductible)`. A covered claim can pay $0 when a sublimit sits below the deductible (e.g. the $200 money special limit vs the $250 deductible) — it remains “covered”. Every step is traced with rule ids, decisions and citations.

### What makes the proof real

- **Citation lock.** Every rule stores `{ docId, sectionId, quote }`. `checkCitations` verifies the quote appears **verbatim** in the cited section; the Zod schema also refuses unknown sections or mismatched quotes. 34/34 quotes verified.
- **Clause accounting.** Every operative section must be cited by at least one rule. Every non-operative section must carry an explicit disposition (`dispositionNote`). A missing clause fails the gate; silence is not allowed.
- **Golden suite.** 35 hand-built claims assert expected decision, payout, grant id and active exclusions — covering endorsements and their interactions, state precedence, boundaries, deductible ordering, and ambiguity routing. They are assertions, not snapshots.
- **Seeded mutation testing.** 27 mutants are generated one rule dimension at a time: zero a grant deductible, widen a grant limit (fixed ×1.5, scheduled → $500), disable or double a cap, disable an exclusion, disable an override. The same 35 golden claims must kill each one. Score: 27/27.
- **Ambiguity routing.** Each unresolved ambiguity must actually route matching claims to `needs_review`, and must ship at least two pre-compiled resolution options, each with resolution rules.
- **Certificate digest.** SHA-256 over canonical JSON (keys recursively sorted, no whitespace) of `{ productId, version, decisions, rules, gates }`, using `@noble/hashes/sha256`. Verified deterministic and sensitive to both which ambiguity is decided and how.

### Ambiguities are first-class artifacts

An ambiguity is not a “confidence score” or a prompt note. It is typed data with a trigger predicate, the clauses in tension, an explanation, two bounded readings and versioned resolution rules:

| Ambiguity | Trigger | Options | Book impact when open elsewhere (120 claims) |
|---|---|---|---|
| `amb-business-limit` | Business use + E1 attached + claimed amount > $2,500 | **Replacement** (`res_business_cap_2500`: $2,500 cap) · **Stacked** (`res_business_cap_3000`: $3,000 cap) | Replacement: $288,631 (+$22,500), 10 claims flip · Stacked: $293,631 (+$27,500), 10 claims flip |
| `amb-vehicle-theft` | E2 attached + scheduled item + theft + unattended vehicle | **Endorsement controls** (`res_vehicle_theft_e2_override`: neutralises X4) · **Exclusion controls** (`res_vehicle_theft_exclusion`: denies) | E2 controls: $282,208 (+$16,077), 6 claims flip · Exclusion controls: $266,131 (+$0), 6 claims flip |

Recording a reading arms its resolution rules in the composed bundle under a new version string, e.g. `1.4.0+d.business-limit.replace+d.vehicle-theft.exclusion_controls`, and changes the certificate digest. Reopening the question removes the rules and restores the gate.

### API

All endpoints are stateless with respect to claims; evaluation is deterministic. `llmCalls: 0` on every claim evaluation.

| Method & path | Purpose |
|---|---|
| `POST /api/evaluate` | Evaluate one claim under a decision map and optional sandbox levers. Validated with Zod; rejects unknown ambiguities/options. |
| `POST /api/compile` | Streams NDJSON `CompileEvent`s for the six-agent pipeline. Runs live when a server LLM key is configured, otherwise replays the recorded Groq run stage-by-stage. Persists the finished run (Turso if configured, otherwise in-memory). |
| `GET /api/runs` | Lists recent compile runs and storage mode. |
| `GET /api/health` | Kernel status, bundle version, LLM configuration status (never the key), storage mode. |

```bash
curl -s http://localhost:3000/api/evaluate \
  -H "Content-Type: application/json" \
  -d '{
    "claim": {
      "state": "CA", "dwellingType": "apartment", "stories": 2,
      "endorsements": ["E3"], "peril": "water_backup",
      "location": "residence", "businessUse": false,
      "category": "general", "amount": 400000
    }
  }'
# → decision "covered", payout 200000 ($2,000), appliedGrant.grantId "e3_water_backup"
#   capsApplied: CA-1 two-story cap ($2,500), citations: E3 ¶2–3 + CA-1 ¶3
```

A `needs_review` response for the same API with a scheduled camera stolen from a vehicle:

```bash
curl -s http://localhost:3000/api/evaluate \
  -H "Content-Type: application/json" \
  -d '{
    "claim": {
      "state": "TX", "dwellingType": "house", "stories": 2,
      "endorsements": ["E2"], "peril": "theft", "location": "in_vehicle",
      "businessUse": false, "category": "electronics", "amount": 320000,
      "scheduledItem": { "id": "SCH-CAMERA", "kind": "camera", "value": 320000 }
    }
  }'
# → decision "needs_review", payout 0, ambiguity "amb-vehicle-theft",
#   citations: E2 ¶1 and HR-100 Exclusion X4
```

Add `"decisions": { "amb-vehicle-theft": "e2_controls" }` and the same claim returns `covered`, `$3,100` (`310000` cents).

---

## Tech stack

| Layer | Choice |
|---|---|
| App | **Next.js 16.5** (App Router, route handlers, streaming), **React 19.3**, **TypeScript 7.1** (strict) |
| Styling | **Tailwind CSS 4.3** with **shadcn/ui** components (`src/components/ui/`: Button, Card, Badge on Radix + CVA + `cn()`), a light zinc design system in `globals.css`, **Geist** Sans/Mono, and **motion** for hero/landing interactions |
| Validation | **Zod 4** for rule schema and API inputs |
| Hashing | **@noble/hashes** SHA-256 over canonical JSON |
| Persistence | **@libsql/client** for optional Turso/libSQL compile-run checkpoints; in-memory fallback |
| Compile-time LLM | **Groq** OpenAI-compatible API: `openai/gpt-oss-120b` primary, `openai/gpt-oss-20b` fast fallback. Any OpenAI-compatible provider can be configured. |
| Tests & tooling | **Vitest 5** (48 tests), **tsx**, **playwright-core** (browser E2E against local Chrome/Edge) |
| Icons | **lucide-react** |

### Repository layout

```
rider/
├─ src/
│  ├─ core/                 # LLM-free deterministic domain layer (imports no framework, no SDK)
│  │  ├─ types.ts           # Policy, rule DSL, ambiguity, claim, evaluation, certificate types
│  │  ├─ policy.ts          # Synthetic Harbor Renters 2026 forms (5 docs, 31 sections)
│  │  ├─ predicates.ts      # Typed predicate DSL: eval, describe, code, mutate helpers
│  │  ├─ bundle.ts          # 14 base rules, 2 ambiguities, 4 option rules, bundle metadata
│  │  ├─ schema.ts          # Zod rule/ambiguity schemas with citation checks
│  │  ├─ compose.ts         # Deterministic base + decision composition and versioning
│  │  ├─ engine.ts          # The decision kernel (ambiguity gate → grants → … → payout)
│  │  ├─ claims.ts          # 35 golden cases, 120 seeded synthetic claims, legacy baseline
│  │  ├─ mutate.ts          # Seeded mutation generator + runner, triage helper
│  │  ├─ verifyHelp.ts      # Citation lock, clause accounting, golden gate, 6 GateResults
│  │  ├─ verify.ts          # Public verification surface + decision-map guard
│  │  ├─ analyze.ts         # Book analysis, Adversary findings, option impacts, sandbox
│  │  ├─ levers.ts          # 8 Impact Studio levers over a cloned rule set
│  │  ├─ certificate.ts     # Canonical SHA-256 certificate builder
│  │  └─ money.ts           # Cents-only formatting
│  ├─ agents/               # Compile-time six-agent system (server only)
│  │  ├─ llm.ts             # OpenAI-compatible client, timeouts, 429 fallback, JSON extraction
│  │  ├─ pipeline.ts        # Reader, Librarian, Compiler, Adversary, Verifier, Scribe + events
│  │  ├─ types.ts           # Agent metadata, artifacts, stream events, stored runs
│  │  └─ replay.json        # Recorded live Groq run used for offline judge demo
│  ├─ server/store.ts       # libSQL/Turso checkpoint store with in-memory fallback
│  ├─ app/
│  │  ├─ page.tsx           # Landing page with live hero ruling
│  │  ├─ workspace/...      # Nine workspace views (all client-side interactive)
│  │  └─ api/               # /api/evaluate, /api/compile, /api/runs, /api/health
│  ├─ components/           # Brand, landing hero, workspace shell + views
│  └─ lib/site.ts           # Nav + links
├─ scripts/
│  ├─ eval.ts               # Reproducible evaluation harness → docs/eval-report.json
│  ├─ compile-replay.ts     # Re-run the live pipeline and re-record replay.json
│  └─ e2e.mjs               # Browser E2E (40 assertions) against a running app
├─ tests/                   # 48 Vitest tests (core.test.ts + invariants.test.ts)
├─ docs/                    # Architecture, submission dossier, demo script, eval report, screenshots
└─ .env.example
```

`src/core` contains **no** LLM SDK and no `fetch`; `src/agents/llm.ts` is the only place that calls a provider and is imported only by server routes and the pipeline.

---

## Getting started

**Prerequisites:** Node.js ≥ 20.9 (developed on Node 24.18), npm. Browser E2E additionally needs Chrome or Edge installed locally.

```bash
git clone https://github.com/Adityamtl/rider-policy-compiler.git
cd rider-policy-compiler
npm install
cp .env.example .env.local   # optional — the demo works without any keys
npm run dev                  # http://localhost:3000
```

### Environment variables

| Variable | Required? | Purpose |
|---|---|---|
| `GROQ_API_KEY` | Optional | Enables **live** LLM calls for Reader, Librarian, Adversary and Scribe in `POST /api/compile`. Server-side only; never sent to the browser. |
| `GROQ_MODEL` | Optional | Primary model (default `openai/gpt-oss-120b`). |
| `GROQ_FAST_MODEL` | Optional | Fast fallback (default `openai/gpt-oss-20b`). |
| `OPENAI_API_KEY` / `OPENAI_BASE_URL` / `OPENAI_MODEL` / `OPENAI_FAST_MODEL` | Optional | Alternative OpenAI-compatible provider (used only if no Groq key is set). |
| `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` | Optional | Durable libSQL storage for compile-run checkpoints. Without it, runs live in instance memory. |
| `BASE_URL` / `CHROME_PATH` / `SHOTS_DIR` | Optional (E2E) | Target URL, browser executable and optional screenshot directory for `npm run test:e2e`. |

**The app is fully functional with no environment variables.** Without an LLM key, `/workspace/compile` replays the recorded six-agent Groq run (with real artifacts from that run) and labels itself “Recorded replay”. With a key, “Run live compile” executes the real pipeline. Claim evaluation never needs a key.

### Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the Next.js dev server. |
| `npm run build` / `npm start` | Production build and serve. |
| `npm test` | Run 48 Vitest tests: 35 golden claims, bundle verification with and without decisions, citation lock, coverage, mutation score, book analysis, certificate digest properties and engine invariants. |
| `npm run eval` | Full evaluation harness. Prints the report and writes `docs/eval-report.json`. Exits non-zero if any headline check fails. |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm run verify` | Run the full local/CI gate in order: typecheck, 48 tests, evaluation harness, production build. |
| `npm run compile:replay` | Execute the six-agent pipeline live (requires a key in `.env.local`) and rewrite `src/agents/replay.json`. Without a key it records a deterministic-fallback run. |
| `npm run test:e2e` | 40-assertion browser E2E (Playwright driving local Chrome/Edge headless) against `BASE_URL` (default `http://localhost:3000`). Start the app first. |

### Reproduce the evaluation

```bash
npm test
npm run eval
# or the full gate (typecheck + tests + eval + build):
npm run verify
# sample (abridged):
#   Operative coverage     21/21 (100.0%)
#   Quotes verified        34/34 verbatim (100.0%)
#   Passing                35/35 (100.0%)
#   Mutants killed         27/27 (100.0%)
#   Open bundle            80 covered · 24 denied · 16 needs_review · paid $266,131
#   ALL EVALUATION CHECKS PASSED
```

`docs/eval-report.json` contains the full book scenarios, option impacts, complete citation/mutation/golden breakdowns, legacy ledger counts and certificate digests for representative bundle states.

---

## Deployment

Rider is a standard Next.js app with Node route handlers. It is designed for **Vercel**:

```bash
npm i -g vercel
vercel link
vercel env add GROQ_API_KEY        # optional, for live compiles
vercel env add TURSO_DATABASE_URL  # optional, durable compile-run checkpoints
vercel env add TURSO_AUTH_TOKEN
vercel --prod
```

The production deployment for this submission is **<https://rider-phi-ebon.vercel.app>** (Vercel project `rider`, production env includes `GROQ_API_KEY` and `GROQ_MODEL`, storage in-memory). Even with no server-side environment variables, judges can exercise every view, the deterministic kernel, decisions, Impact Studio, certificate and the recorded Groq compile replay.

**What persists where (demo):**

- **Decisions, rationales, reviewer name, levers** → the browser’s `localStorage` (`rider.workspace.v1`). They are not shared across browsers or sent to a server. Use “Reset demo” in the sidebar to clear.
- **Compile-run checkpoints** → Turso/libSQL if configured, otherwise in-memory for the life of the server instance.
- **The certified bundle, wording, golden suite, synthetic book and legacy baseline** → deterministic code in `src/core`; identical on every instance.

See [Roadmap](#roadmap--production-path) for what changes in a production deployment.

---

## Scope, limitations & responsible use

Rider is a hackathon proof of concept built around a **synthetic** policy. It is deliberately explicit about its boundaries:

- **Not legal advice, not an insurance policy, not a regulatory filing.** Harbor Renters 2026 and Harbor Mutual Insurance Company are fictional and authored for this build. Certificates attest to implementation fidelity between that synthetic wording and executable rules.
- **Narrow modeled scope.** In scope: Coverage C personal property, exclusions X1–X5, E1 property effects, E2 schedule and exclusions, E3 water backup, and CA-1. Explicitly out of scope and listed on the certificate: Coverage D Loss of Use, Coverage E Personal Liability, Coverage F Medical Payments, E1 business liability, and claims-handling conditions. These are accounted for as non-operative/out-of-scope sections, never silently ignored.
- **Ambiguities are human decisions.** The two flagship conflicts are genuinely arguable readings of the synthetic wording. Rider does not claim one is legally correct; it pre-compiles both and holds claims at $0 until a named reviewer records a rationale. Resolution rules are interpretations, not court holdings.
- **Demo persistence.** Decisions live in browser storage and are unsigned. There is no reviewer authentication, tenant isolation or server-side decision register in this build. The certificate digest makes tampering evident on recomputation, but this is not a production audit system.
- **Legacy baseline is illustrative.** The 120-claim book, the legacy script and its seeded defects are constructed to make failure modes visible; they are not real claims or industry measurements.
- **LLM reliability is contained, not assumed away.** Model output can be wrong, slow or rate-limited. Reader disagreements are surfaced; Scribe is excluded from the digest; Adversary predictions are checked by the kernel; every LLM stage has a deterministic fallback; no gate depends on model agreement. In the recorded run, the Adversary’s predictions were 3/3 confirmed; another run earlier had 2/3, with the miss shown rather than repaired.
- **Cost & abuse.** `POST /api/compile` is capped at two concurrent runs per instance. There is no authentication or per-user quota in this demo; a public deployment should add rate limiting and an allowlist before exposure.
- **No real data.** No real policy wording, carrier data, claimant PII or user accounts are used. The 120 synthetic claims are generated with a seeded PRNG (`mulberry32(20261231)`).
- **Performance.** Evaluating all 120 claims takes single-digit milliseconds in-process; the UI’s 35-case gate checks and sandbox re-pricing feel instant. Real portfolios would require batching, caching and a durable store.

### Roadmap / production path

1. **Durable decisions & auth.** Move the decision register to libSQL/Postgres with reviewer SSO, timestamps, signatures and append-only audit logs. Recompute a Merkle-style chain of bundle versions.
2. **Ingest real forms.** PDF/ACORD/word-ingest pipeline feeding the same Reader → Librarian → Compiler loop; human-in-the-loop clause extraction; versioned forms library.
3. **Deeper verification.** SMT/SAT checks for trigger overlap, gaps and unreachable rules; exhaustive oracles for small numeric domains; pairwise interaction coverage across endorsements.
4. **Carrier integrations.** Export compiled rules to rating/admin engines (Guidewire, Duck Creek, etc.) via adapters while keeping Rider as the proof and regression layer; impact review before every filing.
5. **More lines and states.** Expand beyond renters property to homeowners, auto physical damage and BOP; multi-state amendatory matrices; DOI filing comparisons.
6. **Scale & operations.** Multi-tenant workspace, rate limits, observability, synchronous compile queues, model evaluation suite and cost budgets.

---

## Hackathon disclosures

**Zyrelyx Global AI Hackathon 2026 — submission disclosures**

- **Original work built during the submission window.** The application code, architecture, prompts, synthetic Harbor Renters 2026 wording, synthetic claims dataset, legacy baseline, UI and documentation were created for this hackathon in December 2026. No pre-existing repo or proprietary code was reused. This repository was initialized during the build.
- **Third-party components** (installed via npm, unmodified):

  | Component | Role | License |
  |---|---|---|
  | Next.js 16.5.3 | App framework | MIT |
  | React 19.3.1 / React DOM | UI runtime | MIT |
  | TypeScript 7.1.2 | Type system | Apache-2.0 |
  | Tailwind CSS 4.3.5 / @tailwindcss/postcss | Styling | MIT |
  | Zod 4.6.7 | Schema validation | MIT |
  | @noble/hashes 2.5.1 | SHA-256 | MIT |
  | @libsql/client 0.18.0 | Turso/libSQL client | MIT |
  | lucide-react 1.97.0 | Icons | ISC |
  | geist 1.10.0 | Self-hosted Geist Sans/Mono fonts | OFL-1.1 |
  | motion 15.0.4 | Landing and hero animations | MIT |
  | @radix-ui/react-slot 1.5.6 | Slot primitive behind shadcn/ui Button `asChild` | MIT |
  | class-variance-authority 0.7.1 | Variant API for shadcn/ui primitives | Apache-2.0 |
  | clsx 2.1.1 | Class name composition via `cn()` | MIT |
  | tailwind-merge 3.7.3 | Tailwind class conflict resolution via `cn()` | MIT |
  | Vitest 5.1.2 | Test runner (dev) | MIT |
  | tsx 4.23.18 | TypeScript runner (dev) | MIT |
  | playwright-core 1.66.1 | Browser E2E (dev, local Chrome) | Apache-2.0 |

- **Model providers.** Compile-time agents call **Groq** (`openai/gpt-oss-120b` and `openai/gpt-oss-20b`, open-weight models served via Groq’s OpenAI-compatible API) using the project entrant’s server-side key. Supporting any OpenAI-compatible endpoint is a configuration option; no other provider was used for the recorded run. No model calls occur during claim evaluation.
- **AI coding assistance.** Built with the OpenCode coding agent as an AI pair-programmer. All generated code was executed, type-checked, unit-tested, mutation-tested and browser-tested before submission; the design, claims and verification results in this repo are reproducible from source.
- **Data.** All wording, entities, people (e.g. the demo reviewer “Maya Okafor”) and claims are synthetic. No real carrier, consumer or claim data is included.
- **Public repository.** Source is public at <https://github.com/Adityamtl/rider-policy-compiler> under the MIT License.

---

## License

MIT © 2026 Aditya Mittal. See [`LICENSE`](LICENSE) and [`NOTICE.md`](NOTICE.md) for the synthetic-policy disclaimer.
