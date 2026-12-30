# ADR 0004 — Policy format and citation binding

- **Status:** Accepted
- **Date:** 2026-12-30
- **Deciders:** Rider build

## Context

The synthetic Harbor Renters 2026 product has five documents and 31 sections that interact across forms. A rule that cites "the policy" is not auditable. A citation that points at a human-readable paragraph number without a stable key breaks when wording is edited.

## Decision

Policy wording is stored as structured data in `src/core/policy.ts`:

- each document has `id` (`HR-100`, `E1`, `E2`, `E3`, `CA-1`), code, title, subtitle and edition;
- each section has a stable `id` (`HR-C-1`, `XR-4`, `E3-II`, `CA-1-II`, …), an `ord` label for display, a `kind` (`operative`, `definition`, `procedural`, `not_modeled`) and its exact `text`;
- every non-operative section carries a `dispositionNote`; silent omission fails the clause-accounting gate.

Rules cite sections by id and quote exact substrings. Two gates enforce the binding:

1. **Schema** — Zod validates the bundle shape, predicates and citations.
2. **Citation lock** — every citation quote must be a verbatim substring of the cited section's text; the eval harness checks all 34/34.

`WordingView` uses the same mechanism in reverse: it highlights quoted phrases in the source and links each phrase to the rules citing it.

## Consequences

- Editing a quoted phrase without updating the rules fails verification instead of silently drifting.
- The 21 operative sections each map to at least one rule; the 10 non-operative sections are accounted for on the certificate.
- Quoting exact substrings (not paraphrases) forces precision about which clause does the work, for example the `(c) $500 for Business Property` sublimit versus E1's `$2,500 per loss` limit.
- Changing a section id is a breaking change: citations, golden cases, UI anchors and replay artifacts must be updated together.

## Revisit if

Real form ingestion is added. Extracted wording must still be frozen into an identified edition with stable section keys before any rule cites it; citations should reference the frozen artifact, not a mutable upload.
