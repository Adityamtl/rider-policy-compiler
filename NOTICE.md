# Notice

## Synthetic demo policy

**Harbor Renters 2026**, **Harbor Mutual Insurance Company (illustrative)**, and all policy wording, entities, people, claims, dates and claim outcomes in this repository are fictional works authored for the Zyrelyx Global AI Hackathon 2026. They are provided for demonstration and implementation-fidelity testing only.

Nothing in this repository is legal advice, an insurance policy, a coverage opinion, an underwriting decision, or a regulatory filing. Rider certifies implementation fidelity between synthetic wording and executable rules. Any use with real policy wording requires review by qualified counsel, compliance and product specialists.

The 120-claim book, the legacy baseline, its baked-in assumptions and its mapping defects are illustrative constructions, not real claims or industry benchmarks.

## Data

No real carrier, consumer, claimant or policy data is included. All claims are generated with a seeded PRNG (`mulberry32(20261231)`).

## Model providers

Compile-time agents call Groq’s OpenAI-compatible API using the entrant’s server-side key. No model calls occur during claim evaluation. No user data is sent to any model provider; the only inputs are the synthetic Harbor Renters 2026 forms and generated compile artifacts.

## Third-party components

See the table in the repository [README](README.md#hackathon-disclosures) for open-source dependencies and their licenses.
