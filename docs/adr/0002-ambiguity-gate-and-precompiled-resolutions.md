# ADR 0002 — Ambiguity gate and pre-compiled resolutions

- **Status:** Accepted
- **Date:** 2026-12-30
- **Deciders:** Rider build

## Context

Two clauses in the synthetic Harbor Renters 2026 wording genuinely support competing readings:

- E1's $2,500 Business Property limit can be read as replacing Coverage C's $500 business-property sublimit, or as stacking on top of it.
- E2 promises worldwide theft coverage for Scheduled Items, while Exclusion X4 bars theft of property from an unattended vehicle. Neither clause states its priority.

A builder who quietly picks a reading hard-codes an interpretation every matching claim inherits. A builder who halts the whole product on ambiguity is unusable.

## Decision

Model contested wording as a first-class object (`Ambiguity`) with:

1. a **trigger predicate** describing claims the conflict affects;
2. two or more **bounded options**, each with its own pre-compiled resolution rules;
3. clauses in tension, precedent scope and impact data shown to the reviewer.

The kernel checks every unresolved ambiguity **before any coverage rule runs**. If the trigger matches, the claim returns `needs_review`, pays $0, and executes no coverage rules. When a named reviewer records an option with a rationale, its resolution rules are armed in the composed bundle, the bundle version changes (for example `1.4.0+d.business-limit.replace`), and the certificate digest changes.

## Consequences

- Every matching claim is either explicitly decided or visibly held. There is no third path where a silent default pays out.
- Recording a decision has an immediate, quantified book impact (the four combinations range from $266,131 to $309,708 in the 120-claim book).
- The ambiguity gate stays ordered before grants and exclusions. The kernel returns before any coverage rule is evaluated, and the golden suite asserts matching open claims return `needs_review` with $0.
- A recorded decision is a policy interpretation by a human, not a legal holding. The demo records are unsigned and browser-local; production needs a durable, signed register.

## Revisit if

Wording admits a third reading. The data model supports adding an option; each option must still compile to bounded, citation-locked rules rather than free text.
