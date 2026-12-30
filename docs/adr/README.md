# Architecture decision records

Short, dated records of the decisions that shape Rider. Each ADR states the context, the decision, the consequences and what would make us revisit it.

| ADR | Decision | Status |
|---|---|---|
| [0001](0001-zero-llm-claim-kernel.md) | Keep the claim decision path deterministic with zero model calls | Accepted |
| [0002](0002-ambiguity-gate-and-precompiled-resolutions.md) | Treat contested wording as an explicit gate with pre-compiled, versioned resolutions | Accepted |
| [0003](0003-bounded-llm-authority.md) | Give compile-time models bounded language work, verified tools and deterministic fallbacks | Accepted |
| [0004](0004-policy-format-and-citation-binding.md) | Bind rules to stable section ids and verify verbatim quotes at runtime | Accepted |
| [0005](0005-certificate-digest-and-replay.md) | Certify with canonical JSON + SHA-256 and bundle a recorded replay | Accepted |
