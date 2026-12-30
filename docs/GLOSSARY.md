# Glossary

Terms as Rider uses them. Product-specific examples refer to the synthetic Harbor Renters 2026 policy.

## Policy and coverage terms

| Term | Meaning in Rider |
|---|---|
| **Base form** | `HR-100`, the Harbor Renters Policy containing Coverage C, exclusions X1–X5 and conditions. Its rules carry no decision. |
| **Endorsement** | A form that changes the base policy: `E1` Home Business, `E2` Scheduled Electronics, `E3` Water Backup and Sump Overflow. |
| **Amendatory endorsement** | `CA-1`, the California amendment that narrows E3 by state, dwelling type and story count. It is the source of several precedence tests. |
| **Operative clause** | A section whose meaning changes what a claim pays or whether it is covered (for example Coverage C, exclusions X1–X5, E1–E3, CA-1 operative paragraphs). All 21 must compile to rules. |
| **Non-operative clause** | A definition, procedural condition or explicitly out-of-scope coverage. All 10 carry a written disposition so nothing disappears silently. |
| **Scheduled item** | Property listed on the E2 Schedule (`laptop`, `camera`, `ebike` in the demo) with an individual value and a $100 deductible. |
| **Special limit / sublimit** | A cap on a category inside a broader grant, e.g. Coverage C `(c) $500 for Business Property` or the $1,500 jewelry-theft limit. |
| **Grant** | A rule stage that provides coverage. `base_cov_c` is the primary Coverage C grant; E1, E2 and E3 add or extend grants. |
| **Exclusion** | A rule stage that removes coverage when its predicate matches (e.g. X4 theft from an unattended vehicle). |
| **Override** | A rule stage that neutralises a named exclusion. The decision-armed `res_vehicle_theft_e2_override` is an example. |
| **Limit (rule stage)** | A rule stage that caps the effective limit of a matching grant. Limit rules compute a cap; they do not grant coverage themselves. |
| **Most we will pay** | The effective limit after every matching cap rule has been applied. Payout is `max(0, min(claimed, effective_limit) - deductible)`. |
| **Deductible** | The amount subtracted after the limit is applied. E3 and E2 each carry their own $500 / $100 deductible; Coverage C carries $250. |
| **Legacy baseline** | An illustrative pre-Rider script with hard-coded readings (E1 as replacement, E2 overriding X4, no CA-1) and two seeded mapping defects. Not a measured industry benchmark. |

## Compiler and rules

| Term | Meaning in Rider |
|---|---|
| **PolicyBundle** | The compiled rulebook for the base product, version `1.4.0`: 14 base rules plus two ambiguity objects with four pre-compiled resolution rules. |
| **Rule** | A typed object with `id`, `stage` (`grant`, `exclude`, `limit`, `override`), `when` predicate, a stage payload, citations and optional `decisionId`. |
| **Predicate DSL** | The JSON predicate language evaluated deterministically by `evalPred` and printed to readable code by `predToCode`: logical nodes (`and`, `or`, `not`) and leaf tests (`true`, `false`, `has`, `scheduled`, `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `in`, `nin`) over claim fields such as `businessUse`, `stories`, `state`, `peril`, `category` and `endorsements`. |
| **Citation** | A `{ docId, sectionId, quote }` triple. The quote must be a verbatim substring of the cited section's text. |
| **Citation lock** | The gate and helper that verify all citations are verbatim and resolve to real sections (34/34 in the demo). |
| **Clause accounting** | The gate checking that every operative section is cited and every non-operative section has a disposition. |
| **Base rule** | One of the 14 rules always present in the composed bundle. |
| **Decision-armed rule / resolution rule** | One of the 4 rules tied to an ambiguity option. It is included in the composed bundle only when that option is recorded. |
| **Composed bundle** | The base bundle plus the resolution rules armed by the current decision map. Its version encodes the selections, e.g. `1.4.0+d.business-limit.replace`. |
| **Ambiguity** | A first-class record for contested wording: id, title, question, trigger predicate, clauses in tension, precedent scope and two or more bounded options. |
| **Ambiguity gate** | Step 1 of the kernel. Any unresolved ambiguity whose trigger matches returns `needs_review`, $0 paid and no coverage rules executed. |
| **Trigger predicate** | The predicate on an ambiguity describing which claims it affects (e.g. business use with E1 attached). |
| **Armed** | Describes a resolution rule that is active because its option was recorded. A recorded decision "arms" its rules. |
| **Option** | One bounded reading of an ambiguity, with its own rules. Recording an option is the only way its rules enter the bundle. |

## Claims and outcomes

| Term | Meaning in Rider |
|---|---|
| **Claim** | Structured facts (`src/core/types.ts`): peril, amount in integer cents, endorsements, state, dwelling type/stories, category, business use, location, optional scheduled item. |
| **EvaluationResult** | The kernel's output: decision, payout, headline, effective limit, arithmetic breakdown, applied caps, active/neutralised exclusions, ambiguity (if any), rule trace, deduplicated citations and gate notes. |
| **`covered`** | A grant survived all matching exclusions and produced a payout (or a zero-dollar covered ruling when a deductible exceeds the loss). |
| **`denied`** | No grant applies or a matching exclusion was not neutralised. |
| **`needs_review`** | The claim matches an unresolved ambiguity. No coverage rules are executed; payout is $0. |
| **Fail-closed overlap guard** | If two or more grants are simultaneously active, the kernel routes to `needs_review` rather than double-paying. |
| **Locked claim / effective limit** | The grant limit after all matching cap rules; `min(claimed, effective limit)` is the locked amount before deductible. |
| **Golden claim** | One of 35 authored cases with expected decision, payout, applied cap/exclusion/rule. The golden suite is gate 4. |
| **Book / 120-claim book** | The seeded synthetic portfolio (`BOOK_CLAIMS`) used for decision impact, ledger triage and Impact Studio. |
| **Decision map** | `Record<string, OptionId>` mapping ambiguity ids to the recorded option. |
| **Decision record** | A decision map entry plus reviewer, rationale, UTC timestamp and bundle version. Stored in browser `localStorage` in this demo. |
| **Legacy defect** | A disagreement row where the legacy script is wrong due to a seeded mapping omission, independent of open readings. |
| **Open-decision row** | A disagreement row where the engine holds a claim at $0 pending a human reading. |

## Verification, agents and artifacts

| Term | Meaning in Rider |
|---|---|
| **Six-agent pipeline** | Reader → Librarian → Compiler → Adversary → Verifier → Scribe, streamed as NDJSON events. |
| **Reader** | LLM-assisted clause inventory. It proposes a classification per section; the verified inventory disposition wins and disagreements are displayed. |
| **Librarian** | LLM-assisted cross-reference notes plus the deterministic citation index. |
| **Compiler** | Deterministic lowering of operative clauses into typed rules. Zero tokens; byte-identical every run. |
| **Adversary** | Proposes probes and predicts outcomes; the kernel evaluates them and runs mutation testing. Wrong predictions are shown, never patched. |
| **Verifier** | Deterministic gate recomputation from artifacts. It does not read the Scribe memo. |
| **Scribe** | LLM-written implementation memo and caveats. Documentation only; excluded from gates and the digest. |
| **Mutation / mutant** | A copy of one rule with exactly one dimension changed (deductible zeroed, limit widened, cap zeroed/doubled, exclusion or override disabled). |
| **Killed mutant** | A mutant that changes the result of at least one golden case. 27/27 are killed; a survivor is a gap in the golden suite. |
| **Replay** | The recorded live Groq run in `src/agents/replay.json` (29/31 Reader agreement, 3/3 probes confirmed, 6.1 s, 6/6 gates). Used when no key is configured or when the visitor selects "Replay recorded". |
| **Gate** | One of six independent checks: DSL schema, citation lock, clause accounting, golden claim suite, mutation score, ambiguity gate. |
| **Certificate** | The implementation-fidelity artifact: composition, gate outcomes, decision register, scope and rules. |
| **Digest** | SHA-256 over canonical JSON of `{productId, version, decisions, rules, gates}`. Changes when a reading changes; stable on recomputation. |
| **Decisions digest** | SHA-256 over canonical JSON of just the decision map. |
| **Implementation fidelity** | What the certificate attests: the executable rules faithfully implement the identified synthetic wording and recorded decisions. Not legal advice or regulatory approval. |
| **Impact Studio** | Sandbox for changing eight levers and re-pricing all 120 claims without touching the certified bundle. |
| **Decision register** | The workspace view listing open ambiguities, option impacts, rationales, reviewer and recorded readings. |
