# ADR 0001 — Zero-LLM claim kernel

- **Status:** Accepted
- **Date:** 2026-12-30
- **Deciders:** Rider build

## Context

Insurance claim payouts must be reproducible. A model that produces a different answer on Tuesday than it did on Monday cannot be the final authority on whether a claim pays $2,000 or $3,500, and an auditor cannot certify a natural-language rationale as if it were a rating table.

## Decision

Claim evaluation lives in `src/core/engine.ts` and its dependencies. That directory imports **no** LLM SDK, performs no network calls and reads no clock or random source. The `POST /api/evaluate` route and every browser-side evaluation call the same kernel and return `llmCalls: 0`.

Models are confined to the compile-time pipeline (`src/agents/llm.ts`, imported only by server route handlers and the replay script), where they do language work: reading clauses, cross-referencing documents, proposing probes and drafting a memo.

## Consequences

- A claim result is a pure function of `(claim, decisions, composed rules)`; the same inputs produce the same payout, trace and citations.
- The browser can run the kernel directly, so the simulator and Impact Studio need no server round-trip.
- The burden shifts to compiling good rules. That is deliberate: the difficulty is paid once, in a reviewable artifact, instead of on every claim.
- Improvements that would need semantic matching at claim time (free-text loss descriptions, for example) must be handled by structured claim facts or a human review step, not by adding a model to the kernel.

## Revisit if

Claim intake requires extracting facts from unstructured documents. Even then, extraction should produce a structured claim that is shown to the claimant/reviewer before the deterministic kernel evaluates it.
