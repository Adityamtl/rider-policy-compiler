# ADR 0005 — Certificate digest and offline replay

- **Status:** Accepted
- **Date:** 2026-12-30
- **Deciders:** Rider build

## Context

Reviewers need to know that the bundle they are looking at is the one that passed verification, and that a recorded decision actually changed the artifact rather than just a label in the interface. The demo also has to work for reviewers without a Groq key or network access to a provider.

## Decision

**Certificate digest.** `buildCertificate()` hashes a canonical JSON projection with SHA-256 (`@noble/hashes`):

```
{
  productId, version,
  decisions,               // ambiguityId -> optionId map
  rules,                   // composed base + armed resolution rules
  gates: [{ id, passed, metric }]
}
```

Canonical JSON sorts object keys recursively and emits no whitespace, so key order cannot change the hash. A separate `decisionsDigest` covers just the decision map. The certificate is issued even with open ambiguities, but its status is `certified_with_open_decisions` and the open questions are listed. A failed gate produces `Verification failed — not certifiable`.

**Offline replay.** `src/agents/replay.json` stores the artifacts, timings and gate results from a real Groq run (29/31 Reader agreement, 3/3 Adversary predictions confirmed, 6.1 s, 6/6 gates). When `GROQ_API_KEY` is absent, or when the visitor chooses "Replay recorded", `/workspace/compile` streams those events and labels the run "Recorded replay". When a key is present, "Run live compile" executes the real pipeline and labels events "Live · Groq".

## Consequences

- Changing a reading changes the bundle version and the digest (verified in `npm test`, `npm run eval` and the E2E flow).
- Recomputing from the same artifacts reproduces the same digest; the digest does not depend on wall-clock time or reviewer prose, so it certifies the rule/decision/gate composition rather than the human record itself.
- The replay's recorded run and a live run can differ in model-judgment metrics. That is expected and disclosed; gates are recomputed by deterministic tools in both modes.
- The digest makes tampering evident on recomputation, but it is not a signature. Signing and a durable append-only register are production work (see [Roadmap / production path](../../README.md#roadmap--production-path)).

## Revisit if

Decisions move to a durable register. At that point the signed decision records (or a Merkle root of them) should enter the digest input, with the reviewer timestamp kept outside the rule-composition hash.
