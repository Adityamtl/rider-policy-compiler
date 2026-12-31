# Walkthrough transcript

**Video:** <https://youtu.be/oCL3c8ALx5I> · 5:35 · 1080p public YouTube  
**Narration:** synthetic TTS (`en-US-AndrewNeural`, +6% rate)  
**Recorded against:** the production app, December 2026  
**Note:** timestamps are aligned to the published edit and rounded to the nearest second. Spoken numbers are kept as narration; figures such as $3,100 are written numerically. The live compile shown in the video returned Reader agreement 26/31 and 2/3 Adversary predictions confirmed; the offline replay is 29/31 and 3/3.

| Chapter | Start |
|---|---|
| Intro card | 00:00 |
| Landing — the problem and a live ruling | 00:04 |
| Workspace — proof at a glance | 01:01 |
| Wording — source of truth | 01:21 |
| Rules — typed predicates and locked citations | 01:43 |
| Compile — six agents with bounded authority | 02:01 |
| Counterexamples — findings, mutants, legacy ledger | 02:56 |
| Decisions — versioned human readings | 03:21 |
| Claims simulator — arithmetic and trace | 04:00 |
| Impact Studio — sandbox re-pricing | 04:34 |
| Certificate — digest, decisions, gates | 04:54 |
| Outro card | 05:24 |

## 00:00 — Intro card

**0:00** — Rider: insurance wording, compiled into rules a machine can defend.

## 00:04 — Landing — the problem and a live ruling

**0:04** — Every insurance policy is software. Its source code is prose: a base form, endorsements, and state amendments that amend, narrow, and contradict each other.

**0:14** — Most carriers run it in legacy scripts, where one hard-coded interpretation silently decides payouts. A chatbot bolted on top just adds a second system nobody can audit.

**0:23** — Rider does the opposite: compile, counterexample, certify. Models read at compile time; deterministic TypeScript handles proof and payout.

**0:32** — A live ruling from our synthetic policy: a scheduled camera kit is stolen from an unattended vehicle, with endorsement E2 attached.

**0:39** — E2 promises worldwide theft coverage for scheduled items. Exclusion X4 bars theft from an unattended vehicle. No decision recorded? Rider refuses to guess: needs review, zero dollars, no coverage rules executed.

**0:52** — Record E2 controls, and it pays thirty-one hundred dollars. Record exclusion controls, and it denies. Same claim, explicit human reading.

## 01:01 — Workspace — proof at a glance

**1:01** — This is the workspace. Every number here is computed live by the kernel.

**1:05** — Thirty-five golden claims, twenty-seven of twenty-seven mutants killed, twenty-one of twenty-one operative clauses cited, six of six independent gates.

**1:14** — Sixteen claims, worth fifty-eight thousand dollars, are held for review until a named human resolves two contested wordings.

## 01:21 — Wording — source of truth

**1:21** — Wording is the source of truth. Highlighted phrases are quoted verbatim by compiled rules, and every operative clause links to the rules that cite it.

**1:29** — Endorsement E3 replaces the water-backup exclusion, adds a five-thousand-dollar limit and a five-hundred-dollar deductible, and introduces its own flood exclusion.

**1:38** — Every non-operative clause carries an explicit disposition. Silence is not allowed.

## 01:43 — Rules — typed predicates and locked citations

**1:43** — Rules have four stages: grant, exclusion, limit, override, with a typed predicate.

**1:49** — Open E3's grant: you see the exact predicate, the arithmetic, and all four verbatim citations, checked against the source.

**1:56** — Decision-armed rules stay dormant until a named reviewer records a reading.

## 02:01 — Compile — six agents with bounded authority

**2:02** — Compile runs six agents. Reader, Librarian, Adversary, and Scribe use Groq-hosted open-weight models for language work. Compiler and Verifier are deterministic tools.

**2:12** — Let's run it live.

**2:19** — The Reader classifies all thirty-one sections. Where it disagrees with the verified inventory, the disagreement is shown; the verified disposition wins.

**2:27** — The Librarian builds the citation index and drafts precedence notes.

**2:31** — The Compiler lowers twenty-one operative clauses into fourteen base rules, plus four decision-armed rules. Zero tokens, byte-identical every run.

**2:40** — The Adversary proposes three probes and predicts outcomes. The kernel evaluates each one; a wrong prediction is shown, never patched.

**2:48** — The Verifier independently recomputes every gate. The Scribe's memo is documentation only. It can never change a rule or a gate.

## 02:56 — Counterexamples — findings, mutants, legacy ledger

**2:56** — Findings are first-class: contested clauses with a witness claim, plus precedence and boundary checks already resolved by the kernel.

**3:03** — Mutation testing flips one rule dimension at a time. Every one of twenty-seven mutants is killed by the golden suite.

**3:10** — The legacy ledger compares all one hundred twenty synthetic claims against a typical pre-Rider script: twelve seeded defects, sixteen claims that should have been held for review, and a seventy-five-thousand-dollar exposure gap.

## 03:21 — Decisions — versioned human readings

**3:22** — When wording genuinely supports two readings, Rider pre-compiles both as versioned resolution rules, and holds matching claims at zero until a human decides.

**3:30** — For E1's business property limit: does twenty-five hundred dollars replace Coverage C's five-hundred-dollar sublimit, or stack on top? The reviewer sees the book impact first.

**3:40** — Pick Replacement, sign a rationale, and the book re-prices: plus twenty-two thousand five hundred dollars across ten claims.

**3:47** — Record it, and the resolution rule is armed.

**3:49** — Do the same for the vehicle-theft conflict. Exclusion controls moves six claims from review to denied, and the bundle version names both readings.

## 04:00 — Claims simulator — arithmetic and trace

**4:01** — Now evaluate a claim. Four thousand dollars of water backup in a California two-story apartment, with E3 attached.

**4:07** — CA-1 caps E3 at twenty-five hundred dollars for that dwelling. Less the five-hundred-dollar deductible, the kernel pays two thousand, with the arithmetic, cap rule, and citations on screen.

**4:18** — Change the dwelling to a townhouse, and CA-1 no longer applies, because the amendment names apartments only. The payout rises to thirty-five hundred dollars.

**4:27** — Every ruling carries its full trace, and the legacy comparison explains where the old script diverged.

## 04:34 — Impact Studio — sandbox re-pricing

**4:34** — Impact Studio re-prices all one hundred twenty claims through the same kernel when you move a lever: limits, caps, deductibles.

**4:41** — Raise the Coverage C limit to forty thousand dollars. Two large fire claims move, the book re-prices, and every mover is listed.

**4:48** — Sandbox only: the certified bundle and its digest stay untouched.

## 04:54 — Certificate — digest, decisions, gates

**4:54** — Finally, the certificate binds the composed rules, the decision map, and the gate outcomes into a SHA-256 digest.

**5:01** — Two recorded decisions, sixteen composed rules, zero open questions, all six gates passing.

**5:07** — Change one reading, and the digest changes. Recompute from the same artifacts, and you get the same hash every time.

**5:14** — Download the JSON, or print it to PDF. It certifies implementation fidelity to our synthetic wording, not legal advice.

## 05:24 — Outro card

**5:24** — Rider: compile, counterexample, certify. Public source, live deployment, every number reproducible. No rule without a citation; no payout without proof.

