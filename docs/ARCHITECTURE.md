# Rider — Architecture

> How a synthetic insurance policy becomes a tested, citation-locked, versioned rulebook — and why the claim path contains no model calls.

This document is the technical deep-dive behind the [README](../README.md). It describes the domain model, the six-agent compile pipeline, the deterministic kernel, the verification strategy, persistence, security posture and the production path.

---

## 1. Design goals & non-goals

### Goals

1. **Every coverage decision is traceable to words.** Each executable rule carries one or more citations `{ docId, sectionId, quote }`, and every quote is verified verbatim against the section it cites.
2. **Models may propose; deterministic code disposes.** LLM agents do language work at compile time (reading, cross-referencing, red-teaming, memo writing). They cannot write rules, alter citations, relax gates or compute payouts.
3. **Genuine ambiguity goes to a named human, visibly.** If wording supports two readings, Rider encodes both as bounded, versioned resolution rules and routes matching claims to `needs_review` with `$0` paid until a person records a reading and rationale.
4. **Nothing is silently omitted.** Every operative clause must compile to at least one rule; every non-operative clause must carry a written disposition. Coverage outside scope is named on the certificate.
5. **Zero model calls at claim time.** `src/core` imports no LLM SDK, performs no I/O, uses no randomness and reads no clock for decisions. Same claim + same bundle = same cents, always.
6. **Proof is reproducible.** The golden suite, mutation score, citation check, clause accounting, book analysis and certificate digests are recomputable from the repo with `npm test` and `npm run eval`.
7. **The offline demo never depends on a live model.** A recorded Groq run ships in `src/agents/replay.json`; without a server key, the compile page replays it with its real artifacts and labels itself as a replay. Every other feature works with no keys at all.

### Non-goals (for this build)

- Not a production policy administration system, underwriting engine or claims platform.
- Not legal advice; the certificate attests to implementation fidelity for synthetic wording only.
- Not an ingestion pipeline for arbitrary real PDFs (the synthetic forms are typed data; the agent reading process still runs on them).
- Not a multi-tenant, authenticated SaaS; decisions persist in the browser for the demo and compile-run checkpoints use optional Turso storage.
- Not a formal verifier (no SMT solver yet); mutation testing plus a fixed oracle suite is the current assurance mechanism.

---

## 2. System overview

```
┌─────────────────────────── COMPILE TIME (server) ───────────────────────────┐
│                                                                             │
│  synthetic forms (src/core/policy.ts)                                       │
│       │                                                                     │
│       ▼                                                                     │
│  ┌─────────┐    ┌───────────┐    ┌──────────┐    ┌───────────┐              │
│  │ Reader  │───▶│ Librarian │───▶│ Compiler │───▶│ Adversary │              │
│  │ LLM+tools│   │ LLM+index │    │ 0 tokens │    │ LLM+tools │              │
│  └─────────┘    └───────────┘    └──────────┘    └─────┬─────┘              │
│   parses 31      precedence      14 base rules          │ 3 probes          │
│   sections       notes +         4 decision-armed       │ + 27 mutants      │
│   (29/31 agree)  citation lock   rules                  ▼                   │
│                                                 ┌───────────────┐           │
│                                                 │   Verifier    │           │
│                                                 │ deterministic │           │
│                                                 │ 6 gates       │           │
│                                                 └───────┬───────┘           │
│                                                         ▼                   │
│                                                 ┌───────────────┐           │
│                                                 │    Scribe     │           │
│                                                 │ LLM (fast)    │           │
│                                                 │ memo only     │           │
│                                                 └───────────────┘           │
└─────────────────────────────────────────────────────────────────────────────┘
                               │
                               ▼
        ┌──────────────────────────────────────────────────┐
        │  composeBundle(decisions)                        │
        │  base rules + armed resolution rules + version   │
        └───────────────────────┬──────────────────────────┘
                                │
┌───────────────────────────────▼─────────── CLAIM TIME (0 model calls) ──────┐
│  Claim JSON (Zod-validated at the API boundary; client form in simulator)   │
│       │                                                                     │
│       ▼                                                                     │
│  evaluateClaim(claim, decisions)  ← pure TypeScript, no network, no clock   │
│       1. ambiguity gate → needs_review + $0 if any unresolved trigger hits │
│       2. evaluate every rule's predicate once                               │
│       3. collect grants, overrides, exclusions, limits                      │
│       4. grants/overrides neutralise named exclusions                       │
│       5. active exclusions defeat coverage; overlapping grants fail closed  │
│       6. caps reduce the active grant's limit (min)                         │
│       7. payout = max(0, min(claimed, effective limit) − deductible)        │
│       ▼                                                                     │
│  EvaluationResult { decision, payout, headline, trace, citations, gates, … }│
└─────────────────────────────────────────────────────────────────────────────┘
```

### Module boundaries

- **`src/core/*`** — the durable asset. Pure TypeScript domain and kernel. No React, no Next.js, no fetch. Safe to import from client components, server routes, tests or scripts.
- **`src/agents/*`** — compile-time orchestration. `llm.ts` is the only module that calls an LLM provider. It is imported exclusively by server route handlers and `scripts/compile-replay.ts`.
- **`src/server/store.ts`** — optional Turso/libSQL checkpoint store with a per-instance in-memory fallback. Never throws into request handling.
- **`src/app/api/*`** — thin validated HTTP adapters around core and agents.
- **`src/app/workspace/*` and `src/components/*`** — client-side product surface. All computation in the workspace runs in the browser using the same `src/core` modules as the API.

---

## 3. Domain model

All types live in `src/core/types.ts`.

### 3.1 Wording

```ts
type DocId = "HR-100" | "E1" | "E2" | "E3" | "CA-1";
type SectionKind = "operative" | "definition" | "procedural" | "not_modeled";

interface PolicySection {
  id: string;                 // stable id used by citations, e.g. "HR-C-3"
  docId: DocId;
  ord: string;                // human numbering, e.g. "I.C.3.c"
  heading: string;
  text: string;               // the only source of truth for quotes
  kind: SectionKind;
  dispositionNote?: string;   // required for non-operative sections
}
```

The corpus (`src/core/policy.ts`) has **5 documents / 31 sections**:

| Document | Type | Sections | Operative | Notes |
|---|---|---|---|---|
| `HR-100` | Base renters form | 16 | 9 | 1 definition, 3 procedural (duties, appraisal, subrogation), 3 not modeled (Coverage D/E/F); operative sections cover Coverage C, covered causes, special limits, deductible and exclusions X1–X5 |
| `E1` | Home Business endorsement | 2 | 1 | ¶1 property limit $2,500 (operative); ¶2 business liability (not modeled) |
| `E2` | Scheduled Electronics endorsement | 5 | 5 | Coverage grant, Schedule, limit, $100 deductible, exclusions clause |
| `E3` | Water Backup endorsement | 4 | 4 | Grant $5,000 replacing X2, limit, $500 deductible, flood exclusion |
| `CA-1` | California Amendatory endorsement | 4 | 2 | Applicability (definition), above-2nd-story apartment exclusion, two-story apartment $2,500 cap, notice condition (procedural) |

Counts: 21 operative, 2 definition, 4 procedural, 4 not_modeled. Every non-operative section carries a `dispositionNote` (e.g. “Coverage D — Loss of Use is outside the property-coverage compile scope for this demo.”).

### 3.2 Rule DSL

Rules are serialisable JSON with typed predicates. The predicate grammar (`src/core/predicates.ts`):

```ts
type Pred =
  | { op: "true" } | { op: "false" }
  | { op: "has"; code: "E1" | "E2" | "E3" }
  | { op: "scheduled" }
  | { op: "eq" | "neq"; field: Field; value: string | number | boolean }
  | { op: "gt" | "gte" | "lt" | "lte"; field: Field; value: number }
  | { op: "in" | "nin"; field: Field; values: (string | number)[] }
  | { op: "and" | "or"; args: Pred[] }
  | { op: "not"; arg: Pred };
```

`Field` covers `state`, `dwellingType`, `stories`, `location`, `businessUse`, `category`, `peril`, `amount`, `scheduledItem.kind`, `scheduledItem.value`.

A rule has one of four stages:

```ts
interface Rule {
  id: string;              // snake_case, unique across the bundle
  title: string;
  stage: "grant" | "exclude" | "limit" | "override";
  when: Pred;
  grant?:    { id, label, limit: { kind: "fixed", amount } | { kind: "scheduled" }, deductible, neutralizes? };
  exclude?:  { id, label };
  limit?:    { target: grantId | "all", max, label };
  override?: { neutralizes: string[], label };
  sources: Citation[];     // at least one; every quote must appear verbatim in the cited section
  origin: "base" | "endorsement" | "state_amendment" | "decision";
  decisionId?: string;     // set for decision-armed resolution rules
  tags?: string[];
}
```

Example — E3 water backup grant (`src/core/bundle.ts`):

```jsonc
{
  "id": "e3_water_backup",
  "title": "Water Backup (E3)",
  "stage": "grant",
  "origin": "endorsement",
  "when": { "op": "and", "args": [
    { "op": "has", "code": "E3" },
    { "op": "eq", "field": "peril", "value": "water_backup" }
  ]},
  "grant": {
    "id": "e3_water_backup",
    "label": "Water Backup (E3)",
    "limit": { "kind": "fixed", "amount": 500000 },
    "deductible": 50000,
    "neutralizes": ["base_excl_water_backup"]
  },
  "sources": [
    { "docId": "E3", "sectionId": "E3-I",
      "quote": "This coverage replaces Exclusion X2 of the Base Form." },
    { "docId": "E3", "sectionId": "E3-II",
      "quote": "The most we will pay under this endorsement is $5,000 per loss." },
    { "docId": "E3", "sectionId": "E3-III",
      "quote": "A deductible of $500 applies to each loss covered under this endorsement, in place of the Coverage C deductible." }
  ]
}
```

Example — CA-1 two-story cap (`origin: "state_amendment"`):

```jsonc
{
  "id": "ca1_backup_two_story_cap",
  "stage": "limit",
  "when": { "op": "and", "args": [
    { "op": "has", "code": "E3" },
    { "op": "eq", "field": "state", "value": "CA" },
    { "op": "eq", "field": "dwellingType", "value": "apartment" },
    { "op": "eq", "field": "stories", "value": 2 },
    { "op": "eq", "field": "peril", "value": "water_backup" }
  ]},
  "limit": { "target": "e3_water_backup", "max": 250000, "label": "CA-1: E3 limit for a two-story apartment — $2,500" },
  "sources": [
    { "docId": "CA-1", "sectionId": "CA-1-I",
      "quote": "This endorsement applies only to residence premises located in California." },
    { "docId": "CA-1", "sectionId": "CA-1-III",
      "quote": "For an apartment unit in a two-story building, the most we will pay under Endorsement E3 is $2,500 per loss." }
  ]
}
```

The compiled corpus (`BASE_RULES`) has **14 rules**:

| Stage | Count | Rules |
|---|---|---|
| Grant | 3 | `base_cov_c`, `e2_scheduled`, `e3_water_backup` |
| Exclusion | 7 | flood, water backup, mysterious disappearance, unattended-vehicle theft, intentional loss, E3 flood, CA-1 above-second-story apartment |
| Limit | 4 | jewelry theft $1,500, money $200, business property $500 without E1, business property $500 with E1 (kills base grant until a decision arms an E1 cap) |
| Override | 0 | — (decision-armed option `res_vehicle_theft_e2_override` provides the E2 override) |

The four decision-armed resolution rules are: `res_business_cap_2500` (limit), `res_business_cap_3000` (limit), `res_vehicle_theft_exclusion` (exclusion) and `res_vehicle_theft_e2_override` (override). Across the full 18-rule universe: 3 grants, 8 exclusions, 6 limits, 1 override. The base bundle has 3 grants, 7 exclusions, 4 limits and no overrides. At runtime an open bundle executes 14 rules; a bundle with both decisions recorded executes 16 (14 base + 2 selected resolution rules).

### 3.3 Ambiguities and decisions

```ts
interface Ambiguity {
  id: string;                  // "amb-…"
  title: string;
  question: string;
  trigger: Pred;               // when does this ambiguity actually bite?
  clauses: Citation[];         // the wording in tension
  whyItMatters: string;
  options: AmbiguityOption[];  // ≥ 2; each carries ≥ 1 resolution Rule
  precedentScope: string;      // scope note carried onto the certificate
}
```

`DecisionMap` is simply `{ [ambiguityId]: optionId }`. `DecisionRecord` adds `rationale`, `decidedBy`, `decidedAt` and `bundleVersion` for the certificate.

| Ambiguity | Trigger predicate (informal) | Options and rules |
|---|---|---|
| `amb-business-limit` | `businessUse == true AND has("E1") AND amount > 250000` | `replace` → `res_business_cap_2500` (limit base grant $2,500) · `stack` → `res_business_cap_3000` (limit $3,000) |
| `amb-vehicle-theft` | `has("E2") AND scheduled() AND peril == "theft" AND location == "in_vehicle"` | `e2_controls` → `res_vehicle_theft_e2_override` (override neutralising `base_excl_vehicle_theft`, restoring E2 grant) · `exclusion_controls` → `res_vehicle_theft_exclusion` (exclude) |

Subtlety: the base `base_business_cap` rule has condition `businessUse && not(has("E1"))`, so when E1 is attached, no business cap applies until a decision rule arms one. The two business options therefore add exactly one limit each. At exactly $2,500 the two readings agree: `min(250000, 250000) − 25000 = $2,250`; the trigger only fires above $2,500 because that is where the readings diverge. This boundary is pinned by golden cases G20, G21, G22, G23, G24, G25a and G25b.

### 3.4 Claims and results

```ts
interface Claim {
  id, policyNo, claimant, lossDate, reportedDate, description,
  state: "CA" | "TX" | "WA" | "NY" | "IL",
  dwellingType: "house" | "apartment" | "townhouse",
  stories: number,
  endorsements: ("E1" | "E2" | "E3")[],
  peril: Peril,                         // 14 causes incl. flood / mysterious_disappearance / intentional
  location: "residence" | "away" | "in_vehicle",
  businessUse: boolean,
  category: "general" | "electronics" | "jewelry" | "money" | "furniture" | "documents",
  scheduledItem?: { id, kind, value, businessUse? },
  amount: number,                       // cents, integer
  source: "seeded" | "manual" | "golden"
}
```

Amounts are **integer cents** everywhere. No floating-point currency.

`EvaluationResult` carries `decision` (`covered` / `denied` / `needs_review`), `payout`, `headline`, `appliedGrant` (with claimed, grant limit, effective cap limit, deductible), `capsApplied`, `activeExclusions`, `neutralizedExclusions`, `ambiguity?`, ordered `trace` with rule id / stage / role / effect / citations / decisionId, deduplicated `citations`, and short `gates` bullets for display.

---

## 4. The deterministic kernel (`src/core/engine.ts`)

### 4.1 Evaluation order

1. **Ambiguity gate.** Iterate `composed.unresolvedAmbiguities`. The first whose `trigger` evaluates true returns:
   - `decision: "needs_review"`, `payout: 0`
   - `ambiguity: { id, title, question }`
   - `citations`: the deduplicated clauses in tension
   - `trace: []` (no coverage rules executed)
   - `gates: ["Ambiguity routed to a named human decision", "No payout computed before interpretation is recorded"]`
   - `bundleVersion` reflects the currently armed decisions.
2. **Evaluate all predicates once.** Each rule's `when` is checked against the claim. Only matched rules with the appropriate stage body participate.
3. **Neutralisation map.** For every matched grant, each `grant.neutralizes` id maps to that rule; for every matched override, each `override.neutralizes` id maps to the override. (A neutralising grant or override must itself have matched its predicate.)
4. **Trace order.** Matched grants → overrides → limit rules (marked `limit` if they target an active grant or `all`, otherwise `not_applicable`) → exclusions (active or `neutralized`).
5. **Exclusions.** A matched exclusion is active unless its id is in the neutralisation map. If any active exclusion exists, the claim is `denied` at $0 with all active exclusions listed. Neutralised exclusions are reported separately with who neutralised them.
6. **Grant selection.** Active grants are the matched grants (an exclusion can be neutralised, but grants are not removed by exclusions once the exclusion is neutralised). If none → `denied` at $0 (“No active grant”). If more than one → **fail closed to `needs_review`** (“Overlapping grants require review”) rather than double-paying or arbitrarily picking one. (The current synthetic product is designed so at most one grant matches; the guard protects future rule additions.)
7. **Limits.** For the surviving grant, every matched limit rule whose `limit.target` equals the grant id or `"all"` is applied; effective limit = `min` of the grant's own limit and every cap. Caps are reported with label, rule id and max.
8. **Payout.** `deductible = grant.deductible`; `payout = max(0, min(claim.amount, effectiveLimit) − deductible)`. If the claim is covered but the cap is at or below the deductible, the result is still `covered` with `$0` payout — a deliberate distinction from denied. (G04: $500 cash loss, $200 money special limit, $250 deductible → covered, $0.)
9. **Version.** `bundleVersion` comes from `composeBundle(decisions).version` unless overridden by a sandbox/meta argument.

### 4.2 Composition and versioning (`src/core/compose.ts`)

`composeBundle(decisions)` is deterministic and side-effect free:

- Base rules always included.
- For each ambiguity in `AMBIGUITIES`: if `decisions[ambiguity.id]` matches an option, that option's resolution rules are appended (each with `decisionId` set) and the option enters `resolved`; otherwise the ambiguity enters `unresolvedAmbiguities`.
- `version` starts as the base bundle version (`1.4.0`). Each recorded decision appends a deterministic segment: `+d.<ambiguity-id-without-amb->.<optionId>`. Decisions are applied in the canonical order of `AMBIGUITIES`, so object key order in the client cannot alter the version or digest.
- `resolutionRules` lists the armed rules; `baseRules` the 14 base rules.

Composition feeds every consumer: the kernel, verifier, book analyzer, impact studio (after lever rewrite), certificate builder and UI. There is no second path where a rule can be active without appearing in composition.

### 4.3 Sandbox levers (`src/core/levers.ts`)

Impact Studio rewrites a **deep clone** of the composed rules for eight numeric dimensions: Coverage C limit & deductible, jewelry theft cap, E3 limit & deductible, E2 deductible, E1 business cap (and the stacked variant as `$500 + cap`), and the CA-1 two-story cap. Labels are regenerated to match new values. `changedLevers` detects divergence from defaults. Levers never touch coverage triggers, exclusions, overrides or citations, and never alter the certified bundle, its version or its digest. When levers are active, the simulator evaluates under the cloned rules and flags “sandbox” in the bundle version and UI banner.

---

## 5. Verification strategy

`src/core/verifyHelp.ts` exposes `verifyBundle(rules, options)` returning six `GateResult`s. The same function powers the UI gate list, the Verifier agent stage, the certificate and the tests.

| Gate | What is checked | Failure means |
|---|---|---|
| **DSL schema** | Every rule in the caller's bundle plus every option's resolution rules (deduplicated by id) parses with Zod (`ruleSchema`), including unknown-section and verbatim-quote checks; ids are unique; every ambiguity parses with `ambiguitySchema` and its trigger parses with `predSchema`. Base-bundle duplicates still fail; a composed bundle containing the selected resolution rules is not double-counted. | Malformed rule, bad predicate, duplicate id, unknown section or non-verbatim quote. |
| **Citation lock** | For every rule (all options incl. unselected): at least one citation; each quote is a substring of the cited section's text; cited section exists. Also counts total quotes. | 34/34 verified in the full 18-rule universe. |
| **Clause accounting** | Every operative section in `ALL_SECTIONS` is cited by at least one rule in the universe; every non-operative section has a `dispositionNote`; no cited section key is dangling. | A clause was silently dropped or left unaccounted. |
| **Golden claim suite** | All 35 golden cases pass under their declared decisions: decision, payout (when specified), grant id, required active exclusions, optional `via` trace. | Any regression in coverage, arithmetic, precedence or ambiguity routing. |
| **Mutation score** | 27 seeded mutants all killed (run when `includeMutation`, default true). | A rule dimension can be broken without any oracle noticing. |
| **Ambiguity gate** | Every golden case with no decisions and expected `needs_review` actually routes to review; every ambiguity has ≥ 2 options and every option has ≥ 1 resolution rule. | An ambiguity no longer routes, or an option is missing executable logic. |

The schema gate counts rules in the caller's bundle plus all option rules (deduped), so it reports `18/18` while the open bundle executes 14 rules and a fully decided bundle executes 16 rules (14 + 2 selected). The UI explains these denominators separately.

### 5.1 Golden claim suite

`GOLDEN_CASES` in `src/core/claims.ts` contains **35 cases** (G01–G31 plus G17a, G17b, G25a and G25b) organised to pin:

- Core Coverage C grant, deductible boundary ($250): G01, G02, G28, G31 (Coverage C $30,000 limit binds).
- Special limits: jewelry theft $1,500 (G03), money $200 below deductible (G04).
- Exclusions: flood X1 (G05), water backup X2 without E3 (G06), mysterious disappearance (G18), vehicle theft X4 (G15, G16), intentional X5 (G27), plus CA-1 above-second-story exclusion (G08).
- E3: $5,000 limit / $500 deductible outside CA (G07), CA-1 two-story cap $2,500 (G09), CA-1 does not reach a three-story townhouse (G10), flood stays excluded with E3 attached (G11), no-E3 CA two-story stays excluded (G29), CA-1 does not reach a four-story Washington apartment so E3 pays $4,500 (G30), E3 does not disturb E2 theft (G26).
- E2: accidental damage away from home pays scheduled value − $100 (G12), scheduled value caps above-schedule claim (G13), fire is not an E2 peril and falls back to Coverage C (G14), unattended vehicle with E2 is an open ambiguity (G17), E2 controls pays $3,100 (G17a), X4 controls denies (G17b), mystery disappearance stays excluded (G18).
- E1: business property without E1 capped at $500 (G19), E1 below threshold pays same both ways (G20), above threshold routes to review (G21), replacement pays $2,250 (G22), stacked pays $2,750 (G23), exact $2,500 boundary needs no interpretation (G24), E1 + E2 fire at a home business still triggers ambiguity (G25) with variants for both readings (G25a/G25b).
- More boundaries: CA-1 / E3 interplay, theft exclusions, E2 schedule caps, etc.

Each case specifies expected decision, payout in cents, granted id, required active exclusions and (where relevant) trace via marker. The test suite and `.eval` reuse the same predicate (`goldenPasses`) so UI, CLI and Vitest cannot drift.

Expanded list (IDs and notes are excerpted from the repo):

| ID | Pins |
|---|---|
| G01 | Base fire loss above deductible |
| G02 | Below-deductible claim is covered, pays $0 |
| G03 | Jewelry theft special limit $1,500 beats $30,000 |
| G04 | Money special limit $200 below $250 deductible → covered, $0 |
| G05 | Flood excluded by X1 |
| G06 | Water backup excluded without E3 |
| G07 | E3 pays $5,000 − $500 = $4,500 outside CA |
| G08 | CA-1 excludes E3 above second story |
| G09 | CA-1 two-story apartment: $2,500 − $500 = $2,000 |
| G10 | Three-story CA townhouse not reached by CA-1 → $4,500 |
| G11 | E3 does not convert flood into a covered peril |
| G12 | E2 accidental damage to a scheduled camera away from home; $100 deductible → $1,700 |
| G13 | Scheduled value caps a stolen laptop claim above the schedule → $2,300 |
| G14 | Scheduled laptop lost in a fire falls back to Coverage C → $1,750 |
| G15 | Unattended-vehicle theft excluded for non-scheduled property |
| G16 | E2 attached does not help a non-scheduled item stolen from a vehicle (X4 still applies) |
| G17 / G17a / G17b | Vehicle-theft ambiguity open → E2 controls ($3,100) / X4 controls ($0) |
| G18 | Mysterious disappearance of a scheduled laptop stays excluded |
| G19 | Business property without E1 → $500 cap, $250 |
| G20 | E1 business loss below the $2,500 threshold pays $750 under either reading |
| G21 | E1 business loss above $2,500 routes to review |
| G22 / G23 | E1 replacement $2,250 / stacked $2,750 |
| G24 | E1 at exactly $2,500 needs no interpretation ($2,250) |
| G25 / G25a / G25b | E1 + E2 fire at home business: ambiguity applies; both readings |
| G26 | E3 does not disturb E2 theft |
| G27 | Intentional loss excluded by X5 |
| G28 | Hail is a covered cause |
| G29 | CA two-story apartment without E3 attached stays excluded under X2 |
| G30 | CA-1 does not affect a four-story apartment in Washington; E3 pays the full $4,500 |
| G31 | Coverage C’s $30,000 limit binds on a large fire loss → $29,750 |

> Authoritative expected values are in `GOLDEN_CASES`; the table is a map, not the oracle. Tests and `.eval` read the expectations directly from code.

### 5.2 Mutation testing (`src/core/mutate.ts`)

Mutants are derived deterministically from all 18 rules (base + every option):

| Rule stage | Mutations |
|---|---|
| grant | `deductible_zero` (deductible → 0), `limit_widen` (fixed limit ×1.5; scheduled-value limit → fixed $500) |
| limit | `disabled` (predicate → false), `cap_doubled` (max ×2) |
| exclude | `disabled` (predicate → false) |
| override | `disabled` (predicate → false) |

Each mutant replaces exactly one rule in the full 18-rule universe and is evaluated against all 35 golden cases with their own decisions. A mutant is **killed** if any golden case fails its expectation (decision, payout, grant, exclusions or `via`). The current suite kills **27/27**. Example kills: `base_cov_c__deductible_zero` ← G01, `e2_scheduled__deductible_zero` ← G12, `e2_scheduled__limit_widen` ← G12, and every decision-armed rule mutant is killed by its corresponding decided golden case.

Mutation testing uses **only** the golden suite, not the 120-claim book — the book is for impact/comparison, so it cannot mask or kill mutants.

### 5.3 Reading the schema gate deduplication

An earlier version appended all option rules unconditionally to the passed bundle, which produced false duplicate-id errors once the caller composed a bundle with a recorded decision. The current implementation collects ids already present, appends only missing option rules, and still flags duplicates inside the caller-supplied bundle. Tests cover both the open bundle and composed bundles with decisions.

---

## 6. The 120-claim book and legacy baseline

### 6.1 Seeded book (`BOOK_CLAIMS`)

Generated with `mulberry32(20261231)` from 23 claim templates with weights reflecting a renters portfolio: base fire/theft, high-value fire, jewelry theft, money loss, flood, water backup without E3, CA E3 apartment above second story / two-story / house-or-townhouse, E1 business high/low/without E1, E2 accidental away, E2 theft away, E2 theft in vehicle, E2 mysterious disappearance, vehicle theft without E2, E2 fire, E3 theft base, intentional, E1+E2 fire. IDs `CLM-0001`–`CLM-0120`; names, dates and facts synthetic.

`evaluateLegacy(claim)` models the assumptions and defects of a pre-Rider script:

- “E1 increased by $2,500” hard-coded as a **$2,500 replacement** cap (the stacked reading never occurs).
- E2 worldwide theft hard-coded as **overriding X4** for vehicle theft.
- **No CA-1 logic** (pays E3 full limit outside or above the CA-1 thresholds).
- Two historic mapping omissions surfaced as defects: `n % 29 === 0` skips E3 water-backup execution; `n % 31 === 0` skips jewelry theft sublimit. (IDs with `n` from the numeric part.)
- Otherwise pays the right base rules for its assumptions.

### 6.2 Disagreement explainer (`explainDisagreement`)

Every claim comparison is classified:

- `none` — engine and legacy agree on whether the claim paid and on the payout to the cent. `needs_review` is never “none”.
- `legacy_defect` — legacy has a seeded mapping omission or CA-1 omission (e.g. pays $4,500 on a CA two-story water backup instead of $2,000).
- `open_decision` — Rider routes to review while legacy assumed a reading.
- `decision_delta` — a recorded decision makes Rider differ from legacy’s baked-in assumption (e.g. X4 controls denies where legacy assumed E2 overrides; stacked reading pays more than legacy replacement).
- `engine_stricter` — Rider denies or caps where legacy paid for another reason.

Each has a human-readable title and detail shown in the ledger and simulator. `analyzeBook(decisions)` aggregates counts, payouts, disagreements, legacy defects and open-decision rows.

### 6.3 Results

Open bundle: **80 covered / 24 denied / 16 needs_review**, paid **$266,131** vs legacy **$341,700** (−$75,569). 28 disagreement rows: 16 open-decision rows + 12 legacy defects. Option impacts (open elsewhere):

| Ambiguity option | Book payout | Δ vs open | Claims changed | Covered / Denied / Review |
|---|---|---|---|---|
| Business replacement | $288,631 | +$22,500 | 10 | 90 / 24 / 6 |
| Business stacked | $293,631 | +$27,500 | 10 | 90 / 24 / 6 |
| Vehicle E2 controls | $282,208 | +$16,077 | 6 | 86 / 24 / 10 |
| Vehicle exclusion controls | $266,131 | +$0 (shifts 6 from covered to denied) | 6 | 80 / 30 / 10 |

Across the four decision combinations, the full book pays between **$266,131 and $309,708** (a $43,577 spread from two wording readings). The legacy baseline is always $341,700. Disagreement rows fall from 28 (open bundle: 16 open-decision + 12 legacy defects) to 12–28 once decisions are recorded; in the best case (Replacement + E2 controls) only the 12 seeded legacy defects remain, while a Stacked reading adds 10 decision deltas on top of the defects.

> Note: “Exclusion controls” shows Δ $0 vs open because the 6 claims it changes were already at $0 under `needs_review`; after the decision they are denied at $0, shifting counts from review to denied. The user-facing card communicates this via claim count and the covered/denied/review breakdown.

---

## 7. Six-agent compile pipeline

`src/agents/pipeline.ts` orchestrates six stages sequentially and emits `CompileEvent`s (`run_start`, `stage_start`, `stage_done`, `run_done`, `run_error`) that `POST /api/compile` streams as NDJSON.

| # | Agent | Model | Input | Output artifact | Deterministic guardrail |
|---|---|---|---|---|---|
| 1 | **Reader** | primary (Groq `openai/gpt-oss-120b`) | All 31 sections (id, ord, heading, text) | Classification per section (operative/definition/procedural/not_modeled) + gist; agreement count vs canonical; disagreements list; summary | Canonical inventory is retained; disagreements shown; if model fails/omits sections, fallback uses canonical inventory with a clear summary. |
| 2 | **Librarian** | primary (fast fallback on 429) | All 5 documents with sections | 3–5 precedence notes (title, docs involved, ≤38-word note); index metrics | Citation index, counts and verbatim check computed deterministically. Model notes validated for doc ids/length; fallback canonical notes if none valid. Model cannot alter index. |
| 3 | **Compiler** | none (`0 tokens`) | Composed base bundle + canonical reasons | Rule counts by stage, operative coverage | Pure code; no model path. Always deterministic. |
| 4 | **Adversary** | primary | Compact rulebook (id, stage, decisionId, predicate code, effect) + open ambiguity triggers | 3 claim probes proposed by model with predicted decision/payout; each evaluated by kernel; correct/incorrect recorded | Claim schema validated with Zod; prediction correctness computed by comparing model vs kernel; wrong prediction is displayed, never patched. Canonical probes used if model fails or returns none. Mutation score recomputed by tool. |
| 5 | **Verifier** | none | Open composed bundle | Six gate results from `verifyBundle` | Deterministic; does not read Scribe memo or any model output. |
| 6 | **Scribe** | fast model (`openai/gpt-oss-20b`) | JSON facts: product, counts, gates, open decisions, out-of-scope list | Memo (110–170 words) and 2–4 caveats | Zod validated min length; fallback deterministic memo. Memo excluded from digest and gates; caveats labelled. Prompt forbids invented numbers, legal advice, claiming legal approval. |

### 7.1 LLM client (`src/agents/llm.ts`)

- Server-only. Reads `GROQ_API_KEY` (or `OPENAI_API_KEY`); exposes `llmStatus()` without secrets for `/api/health` and the UI badges.
- Groq base URL `https://api.groq.com/openai/v1`; calls `/chat/completions` with `response_format: { type: "json_object" }`, low temperature, `reasoning_effort: "low"` for gpt-oss/qwen, explicit `max_tokens` and an `AbortController` timeout (20–28 s per stage; hard cap includes extra 2 s).
- JSON extraction tolerates code fences and extracts the outermost object if needed; empty/malformed → typed `LlmError` (`timeout`, `http`, `parse`, `config`).
- On HTTP 429, tries the fast model once; if still throttled, waits `Retry-After` (or 3 s, capped at 6 s) and retries once; then fails over to the stage’s deterministic fallback. Later stages only use the fast model when `preferFast` is set (Scribe).
- Every stage catches failures and returns a useful fallback artifact. A stage never crashes the pipeline except for unexpected programmer errors, which the orchestrator converts into a `run_error` event.

### 7.2 Probe design

The Adversary prompt includes the literal open triggers so predictions are grounded:

- `amb-business-limit`: matches when `businessUse = true` AND E1 attached AND `amount > 250000` cents.
- `amb-vehicle-theft`: matches when E2 attached AND scheduledItem present AND `peril = theft` AND `location = in_vehicle`.

The kernel uses **open** decisions for probe evaluation (the recorded run evaluates against the base bundle), so probes that hit an ambiguity must be predicted `needs_review` with $0. Wrong predictions are surfaced with “kernel overruled model”. Recorded live run: 3/3 confirmed (stolen laptop from car → review; office equipment fire with E1 → review; third-floor sewer backup → denied under CA-1). An earlier run had 2/3 and was kept as evidence that the loop is real.

### 7.3 Replay (`src/agents/replay.json`)

`scripts/compile-replay.ts` runs the pipeline (live if a key is present in `.env.local`, deterministic otherwise) and writes stage records, gates, memo, caveats, provider, model, duration and `recordedAt`. `POST /api/compile`:

- If an LLM key is configured and `mode !== "replay"`, runs live.
- Otherwise streams the recorded stages with a 260 ms pause between stage boundaries so the UI shows progression. The response header `X-Rider-Mode` indicates `live` or `replay`.
- Every run (live or replay) is persisted via `saveRun` with a unique `runId`, and appears in `/api/runs` (if memory, only for the life of the instance; if Turso, durable).
- Concurrency is limited to two simultaneous compiles per instance via a process-global counter; a third request gets `429`. The counter is released exactly once in `finally`.

The UI (`CompileView.tsx`) initialises from `replay.json` as a “Recorded reference run” (so the page is immediately useful), then allows a live run, a replay run, and shows recent persisted runs. Artifacts are typed per stage and render domain-specific chips, probes, gate lists and the memo. Lead details: Reader disagreements, Librarian precedence notes, Adversary kernel-vs-model verdicts, Scribe caveats.

---

## 8. Certificates and canonical hashing (`src/core/certificate.ts`)

`buildCertificate(decisions, records)` returns a `CertificateData` object containing:

- product metadata (synthetic carrier, product code, line, effective date, jurisdictions);
- base and composed versions, rule counts (total, base, decision-armed);
- gate outcomes (id, label, kind, passed, detail, metric);
- open ambiguities (id, title, question, precedent scope);
- recorded decisions joined with their ambiguity title and option label, plus rationale/reviewer/timestamp from `DecisionRecord`;
- scope lists (in scope, out of scope, modeled perils);
- the full composed rules and decision map;
- `digest` (SHA-256) and `decisionsDigest`.

**Canonical JSON** sorts object keys recursively and omits `undefined` values, with no extra whitespace. Array order is preserved (rules are ordered deterministic; ambiguity/property order canonical).

```
digest = SHA-256(canonicalJson({
  productId, version, decisions, rules,
  gates: gates.map(g => ({ id, passed, metric: g.metric ?? null }))
}))
```

Properties verified by tests and `npm run eval`:

- Same inputs → identical digest across calls and processes.
- Recording either ambiguity’s decision changes the digest.
- Replacing replacement with stacked changes the digest again.
- Open certificate: status `certified_with_open_decisions`, all 6 gates pass, includes open-ambiguity blocks.
- Fully decided certificate: status `certified`, 16 composed rules, 0 open ambiguities, both decision rationales and reviewers listed.

The certificate is rendered on a print-optimised sheet (A4 `@page`) and exportable as JSON or PDF via the browser’s print dialog. `issuedAt` is the fixed synthetic bundle compile timestamp (not wall-clock) so recomputation is deterministic; the template label says “Issued” for that date.

---

## 9. API routes, persistence, and state

| Route | File | Notes |
|---|---|---|
| `POST /api/evaluate` | `src/app/api/evaluate/route.ts` | Zod validates claim, decisions and levers. Rejects unknown ambiguities/options via `validDecisions`. Unknown lever keys are ignored for safety; missing levers merge defaults. Returns `{ result, bundleVersion, kernel: "deterministic-ts", llmCalls: 0 }` with `Cache-Control: no-store`. |
| `POST /api/compile` | `src/app/api/compile/route.ts` | NDJSON stream, `maxDuration = 60`, `force-dynamic`. Concurrency guard. Persists finished run. Header `X-Rider-Mode`. |
| `GET /api/runs` | `src/app/api/runs/route.ts` | Lists up to 10 recent runs (summaries) and storage mode. |
| `GET /api/health` | `src/app/api/health/route.ts` | Kernel ok based on gates (tests/mutation excluded for speed), product/version, LLM configured status (no key), storage mode. |

### 9.1 libSQL/Turso store (`src/server/store.ts`)

- If `TURSO_DATABASE_URL` is set, lazily creates a client with optional `TURSO_AUTH_TOKEN` and runs `CREATE TABLE IF NOT EXISTS compile_runs (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, payload TEXT NOT NULL)`.
- Saves with `INSERT OR REPLACE`; lists by `created_at DESC LIMIT`.
- Any error (bad URL, network, permissions) sets `lastError` and transparently falls back to the in-memory list. `storageMode()` reports `turso` or `memory` plus error to `/api/health`, `/api/runs` and the compile page badge.
- Process-global state is stored on `globalThis.__riderStore` to survive Next.js dev hot reloads and share across route modules in one server instance.
- Demo checkpoint retention: keeps the latest 25 runs in memory per process; SQL table keeps all unless manually cleaned.

### 9.2 Browser state (`WorkspaceProvider.tsx`)

- Hydrates from `localStorage` key `rider.workspace.v1` on mount (decisions, records, levers). Hydration flag ensures SSR markup and first client render match, then saved state applies.
- Validates decisions with `validDecisions` and sanitises lever numbers; malformed state is ignored gracefully with an error note shown in the sidebar.
- Records a decision via `makeDecisionRecord`: captures reviewer name (default “Maya Okafor · Product Counsel” editable), rationale (min 20 chars, suggested text provided), ISO timestamp, base bundle version. Replaces any prior record for the same ambiguity. Clearing removes both record and map entry (reopens the gate).
- Composes `composed` memoised from decisions and computes `sandbox = analyzeSandbox(decisions, levers)` memoised from both. All views share this context.
- “Reset demo” clears localStorage and resets levers/decisions.

---

## 10. UI architecture and design system

- **Next.js App Router**: marketing landing `/`; workspace `/workspace/*` under a client layout (`WorkspaceProvider` + `WorkspaceShell`) with sidebar groups Compile, Decide & test, Certify; mobile drawer with scrim.
- **Views are client components** in `src/components/workspace/*`; pages are thin server components with metadata. The landing page is server-rendered and computes proof strip numbers from core at build time; `HeroDecision` is a client island evaluating a scheduled-camera claim live as the visitor toggles readings.
- **Design system**: light shadcn/ui-style zinc theme. Real shadcn/ui primitives live in `src/components/ui/` (Button, Card, Badge — Radix Slot + class-variance-authority + `cn()` from `src/lib/utils.ts`) and are used on the landing page and workspace shell; `src/app/globals.css` holds the token palette (white surfaces, zinc borders, single emerald accent, amber/rose/blue semantic tones) plus reusable classes for cards, pills, buttons, tables, segmented controls, forms, ranges, code blocks, citation chips and print. Geist Sans/Mono self-hosted via the `geist` package; `motion` drives the hero verdict transitions. Base element styles sit in `@layer base` so Tailwind utilities always win over resets.
- **Accessibility**: semantic headings, labels tied to inputs, `aria-pressed` on option toggles and preset cards, `aria-expanded`/`aria-controls` on disclosures, focus-visible rings, `prefers-reduced-motion` disables animations, colour choices meet contrast on paper backgrounds. Tables are horizontally scrollable on small screens; app shell adapts at 1023px and 700px.
- **Print**: certificate page uses `@media print` and `@page A4` rules to hide chrome/sidebar/buttons and print the sheet.
- **Responsive**: verified by Playwright at 1440×1000 desktop and 390×844 mobile (no horizontal overflow on all 10 pages).

---

## 11. Testing & verification map

| Layer | Tool | Scope | Current result |
|---|---|---|---|
| Type safety | `tsc --noEmit` (strict) | Whole repo | pass |
| Unit / integration | Vitest (`tests/core.test.ts`, `tests/invariants.test.ts`) | 35 golden claims + bundle verification open/decided + citation lock + clause accounting + 27 mutants + book analysis + certificate digest properties + engine invariants | 48 tests pass |
| Evaluation harness | `tsx scripts/eval.ts` | All headline metrics + writes `docs/eval-report.json` | all checks pass (see file) |
| Browser E2E | `scripts/e2e.mjs` + playwright-core + local Chrome | 40 assertions: overview, decision recording, simulator presets/traces, sandbox levers, certificate digest/download/reload persistence, compile replay + runs history, console error check | 40 passed, 0 failed |
| Mobile layout | Playwright script (dev-time) | 390×844 all 10 routes + menu open, overflow check | no overflow |
| Production build | `next build` | Compile, types, static pages | pass |
| Live agent run | `scripts/compile-replay.ts` against Groq | Six stages, curated artifacts | recorded run passes, 6/6 gates |

E2E requires the app running on `http://localhost:3000` (override with `BASE_URL`), Chrome/Edge (`CHROME_PATH` override), and `playwright-core` (no browser download). It creates a fresh browser context so localStorage starts clean.

---

## 12. Security, privacy & operational posture

- **Secrets**: only server-side env vars. No `NEXT_PUBLIC_*` key; `/api/health` reports configuration status and model names, never keys. `.env.local` is gitignored; `.env.example` documents names only.
- **Input validation**: every write endpoint parses bodies with Zod; claim enums and numeric bounds; decision ids checked against known ambiguities/options; compile body tolerates empty/malformed JSON and defaults safely.
- **Injection / abuse**: LLM prompts receive domain JSON; no user text is interpolated into prompts in a way that can instruct tools (and agents have no write tools anyway). Compile concurrency capped at 2; provider calls have timeouts and token limits. No file system writes in request handlers except CSS-free store writes. The API is unauthenticated for the demo — deploy behind platform protections or add auth/rate limiting before publicising.
- **XSS**: React escapes rendered text; no `dangerouslySetInnerHTML`; certificate JSON download is created from a Blob; blob URLs revoked.
- **Data**: synthetic only; no PII; decisions stay in the visitor’s browser; compile runs contain only generated artifacts and memo.
- **Dependencies**: minimal, pinned via lockfile; `npm audit` reports 0 vulnerabilities at build time (install output).
- **Determinism**: claim path has no clock/random/network; certificate digest excludes `issuedAt` and follows canonical ordering; replay uses recorded timestamps.

---

## 13. Scaling and production considerations

- **Kernel throughput**: predicate evaluation is O(rules) per claim; 18 rules and 120 claims take single-digit milliseconds in process. A production worker pool can batch millions of claims per hour; rule compilation happens once per product version.
- **Rule count growth**: 35 golden cases + 27 mutants is right-sized for a 5-form product, not for 5,000 rules. Scale path: per-endorsement fixtures, pairwise combination suites, generated property tests over claim domains, and SMT checks for overlap/gaps.
- **Compile pipeline**: currently sequential with 4 model calls (~2.1 s / 0.9–1.2 s / 1.4 s / 1.1 s in the recorded run ≈ 6.1 s total). At scale, stages can run per document in parallel, cache section embeddings/classifications, and queue long jobs. The stage boundaries and artifacts already serialise cleanly for async workers.
- **Persistence**: libSQL/Turso client is wired for run checkpoints. Next step is a durable `decisions` table with reviewer auth, plus signed bundle manifests and an append-only audit log.
- **Multi-tenancy**: everything product-specific lives in `policy.ts`, `bundle.ts`, `claims.ts`; extracting a `ProductDefinition` interface (forms, rules, ambiguities, fixtures, book) is the path to serving many products without code forks.

---

## 14. Known limitations

- Synthetic demo policy only; in-scope coverage is narrow (Coverage C + listed endorsements/exclusions; other coverages explicitly disposed as out of scope).
- Two ambiguities are modeled; other real-world edge cases (e.g. concurrent causation, other states’ amendatory wording, inflation guards, recoverable depreciation) are not.
- Legacy baseline and seeded defects are illustrative, not empirical.
- Demo decision records are unsigned browser state; there is no server decision register or multi-user collaboration in this build.
- Compile page needs a server-side LLM key for live runs; visitors without keys see the recorded replay, clearly labelled.
- Adversary probes are limited to three per run and cover a fixed claim schema; model predictions are informational and can be wrong (shown as such).
- No authentication, rate limits or tenant isolation; before public exposure add those at the platform or app layer.
- `issuedAt` on the certificate is the fixed bundle compile timestamp for reproducibility rather than wall-clock issuance.

---

## 15. References in the repo

- [`README.md`](../README.md) — product narrative, results, setup, API, disclosures
- [`docs/EVALUATION.md`](EVALUATION.md) — evaluation methodology and gate definitions
- [`docs/adr/`](adr/README.md) — architecture decision records
- [`docs/eval-report.json`](eval-report.json) — machine-readable evaluation results
- [`src/core/`](../src/core) — kernel and domain
- [`src/agents/`](../src/agents) — compile pipeline and recorded replay
- [`tests/core.test.ts`](../tests/core.test.ts) — 41 tests; [`tests/invariants.test.ts`](../tests/invariants.test.ts) — 7 invariants (48 total)
- [`scripts/eval.ts`](../scripts/eval.ts) — evaluation harness
