# ADR 0003 — Bounded LLM authority at compile time

- **Status:** Accepted
- **Date:** 2026-12-30
- **Deciders:** Rider build

## Context

Reading policy wording and proposing adversarial probes are language tasks where a capable model adds real leverage. Letting a model's untrusted output decide a citation, a gate or a payout would make the certificate meaningless. Removing models entirely would leave only a hand-authored rule table.

## Decision

Use six agents with deliberately different authority:

| Agent | Implementation | Authority |
|---|---|---|
| Reader | Groq `openai/gpt-oss-120b` + tools | Proposes a classification for each section; the verified inventory disposition always wins. Disagreements are shown. |
| Librarian | Groq `openai/gpt-oss-120b` + deterministic index | Writes precedence notes; the citation index, verbatim quote check and rule links are computed by code. |
| Compiler | Deterministic TypeScript | Lowers the verified inventory into typed rules; zero tokens, identical every run. |
| Adversary | Groq `openai/gpt-oss-120b` + kernel | Proposes probes and predicts outcomes; the kernel evaluates every probe and the mutation suite. A wrong prediction is displayed, never patched. |
| Verifier | Deterministic TypeScript | Recomputes all six gates from artifacts; does not read the Scribe memo. |
| Scribe | Groq `openai/gpt-oss-20b` | Drafts a plain-language implementation memo; excluded from the certificate digest and from every gate. |

All model output is parsed and validated with Zod. Every LLM stage has a timeout and a deterministic fallback; if the provider is unavailable, the stage still completes with labelled fallback output. No gate depends on a model call.

## Consequences

- A model outage or a rate limit degrades prose quality, not correctness. Live compile still completes with 6/6 gates.
- Model disagreement is observable rather than hidden. The recorded run had Reader agreement 29/31 and Adversary 3/3; the walkthrough's live run had 26/31 and 2/3, both shown in the UI.
- `src/agents/replay.json` makes the pipeline demonstrable offline with real recorded artifacts, and the UI labels replay versus live clearly.
- Prompt or model changes cannot alter a golden pass or a certificate hash by themselves; they must change rules, decisions or gates.

## Revisit if

A new agent is proposed. It must satisfy three tests: its output is validated by a schema, its claims are checked by a deterministic tool or shown as advisory, and a fallback exists when the provider fails.
