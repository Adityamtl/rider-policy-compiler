# Rider — 5-minute walkthrough script

**Goal:** show, not tell. Every claim in the voice-over is visible on screen and computed live by the app.

**Recording setup**

- Production URL **<https://rider-phi-ebon.vercel.app>** (or `npm run build && npm start` at `http://localhost:3000`) in a clean browser window.
- 1440×900 or 1920×1080, browser zoom 100%, bookmarks bar hidden, one tab.
- Start from a fresh workspace: open the app, click **Reset demo** in the sidebar if any decisions are recorded.
- Record at 1080p/30 fps; keep the cursor deliberate. Use the on-screen elements the narration names.
- Have a second terminal ready in the repo root for the optional 15-second `npm run eval` proof shot.
- Total target: **4:45–5:15**.

| Time | Route | On screen | Voice-over / action |
|---|---|---|---|
| 0:00–0:20 | `/` | Landing hero. Title “Insurance wording, compiled into rules a machine can defend.” | “Every insurance policy is software. But most carriers run it on assumptions buried in legacy scripts. When the wording is ambiguous, the payout is a guess nobody can audit. Rider fixes that.” |
| 0:20–0:50 | `/` | Scroll to the **Live ruling** card on the hero. Show the claim: scheduled $3,200 camera stolen from a locked car, E2 attached. Toggle **No decision yet → E2 controls → Exclusion controls**. | “Here’s a real conflict in our demo policy. E2 promises worldwide theft coverage for scheduled items. Exclusion X4 bars theft from an unattended vehicle. With no decision, Rider refuses to guess: needs review, zero paid. Record ‘E2 controls’ and it pays $3,100. Record ‘Exclusion controls’ and it denies. Same facts, explicit reading.” |
| 0:50–1:05 | `/` | Scroll to proof strip: 35 golden claims, 27/27 mutants killed, 34 verbatim citations, 0 LLM calls per claim. | “That’s backed by 35 golden claims, 27 killed mutants, 34 verified citations — and zero model calls when a claim is evaluated.” |
| 1:05–1:25 | `/workspace` (Overview) | Point to: **2 open decisions**, $58,730 held for review; **35/35** golden claims; **27/27** mutants killed; **21/21** operative clauses; right column gates 6/6. | “This is Harbor Renters 2026 — a synthetic five-form policy I wrote for this build. Every number on this dashboard is computed live by the deterministic kernel. Two genuine wording conflicts are held open; nothing is silently guessed.” |
| 1:25–1:55 | `/workspace/wording` | HR-100, scroll a little to show highlighted quoted phrases and “Compiled into” rule chips. Click **E3** in the form library; show ¶1–¶4 with highlights. Click a rule chip or go to Rules. | “The Wording view is the source of truth. Highlighted phrases are quoted verbatim by compiled rules. Non-operative sections carry an explicit disposition so nothing can be silently dropped. E3 replaces the water-backup exclusion, adds a $5,000 limit and $500 deductible, and adds its own flood exclusion.” |
| 1:55–2:25 | `/workspace/rules` | Show the rule cards. Expand `e3_water_backup` or `ca1_backup_two_story_cap` (**Proof & citations**) to show predicate code and verbatim quote. Scroll to a decision-armed rule (`res_business_cap_2500`) showing “Awaiting human decision”. | “Rules have one of four stages — grant, exclusion, limit, override — with a typed predicate. Every rule expands to its typed predicate and its verbatim citations. Decision-armed rules stay dormant until a named reviewer selects that reading.” |
| 2:25–3:10 | `/workspace/compile` | Show recorded reference run: six stages with artifacts. Point at Reader: 31/31 parsed, 29/31 agreement, 2 disagreements shown. Librarian: 34 verbatim quotes, open precedence notes. Compiler: 14 base + 4 decision-armed. Adversary: 27/27 mutants, 3 probes with kernel-confirmed predictions. Verifier: 6/6 gates. Scribe memo. Optionally click **Replay recorded** or **Run live compile** at the start of this section so the stages animate. | “Compile runs six agents. Reader, Librarian, Adversary and Scribe use a Groq-hosted open-weight model for language work. Compiler and Verifier are deterministic. Reader parsed 31 sections and disagreed with the verified inventory on two — both shown, and the verified inventory wins. The Adversary proposed three claim probes and predicted outcomes; the kernel confirmed three of three. The Verifier independently recomputed all six gates. Scribe writes the memo — and can’t change a rule or a gate.” |
| 3:10–3:40 | `/workspace/counterexamples` | **Findings** tab: show the two ambiguity findings with witness claim and clauses in tension. Click **Mutants** tab: show table of 27 mutants with killed-by cases. Click **Legacy ledger** tab briefly. | “The Adversary’s job is to break the bundle before a claimant does. Each mutant flips one rule dimension — a deductible, a limit, an exclusion — and the golden suite must kill it. 27 of 27 are killed. The legacy ledger compares all 120 synthetic claims against a typical pre-Rider script: 12 seeded defects, 16 claims that should have been held for review, and a $75,569 exposure gap.” |
| 3:40–4:20 | `/workspace/decisions` | Show the two ambiguity cards with clauses. On **amb-business-limit**, pick **Replacement** (suggested rationale auto-fills; show the textarea). Point to live book payout $288,631 (+$22,500). Click **Record decision & arm rules**. Then go to **amb-vehicle-theft**, pick **Exclusion controls**, record. Show header changes to “0 open · 2 recorded” and composed bundle version `1.4.0 + d.business-limit.replace + d.vehicle-theft.exclusion_controls`. | “When wording is contested, Rider pre-compiles the readings. For E1’s $2,500 business limit, replacement caps at $2,500 and stacking at $3,000. The reviewer sees the book impact before recording, picks one, and signs a rationale. That reading becomes versioned rules in the bundle. Do it again for the vehicle-theft conflict, and the bundle version now names both decisions.” |
| 4:20–4:45 | `/workspace/simulator?preset=ca-two-story` | Show covered **$2,000**; payout arithmetic `min($4,000, $2,500) − $500 = $2,000`; caps applied CA-1 two-story; trace with CA-1 citations; legacy comparison “paid $4,500” defect. Then switch **Dwelling type** from **Apartment** to **Townhouse** on that same $4,000 preset: the payout jumps to **$3,500** because CA-1 names apartments only. | “The simulator shows the arithmetic and the full trace with citations. In California, a two-story apartment water backup is capped at $2,500 by CA-1, less the $500 deductible: $2,000. Change the dwelling to a townhouse and CA-1 no longer applies: $3,500 under E3. The legacy script ignores CA-1 and pays $4,500 either way.” |
| 4:45–5:05 | `/workspace/impact` | Click quick move **Coverage C → $40,000** (or move a slider). Show sandbox book payout change, claims moving, top movers. | “Impact Studio re-prices all 120 claims through the same kernel under sandbox levers — limits, caps, deductibles. Here, raising the Coverage C limit moves two large fire claims and adds $2,148 of book exposure. Sandbox only — the certified bundle is untouched.” |
| 5:05–5:35 | `/workspace/certificate` | Show certificate sheet: digest, 6/6 gates, recorded decisions with rationale, open decisions count 0. Click **Download JSON** to show it works. Optionally point at digest visible. | “Finally, the certificate binds the composed rules, the decision map and the gate outcomes to a SHA-256 digest. Change a reading and the digest changes; recompute it and you get the same hash. Download it as JSON or print it to PDF. It certifies implementation fidelity to our synthetic wording — not legal advice.” |
| 5:35–5:50 | Terminal (optional) or `/` | Run `npm test` and `npm run eval` in terminal; final frame shows “48 passed” and “ALL EVALUATION CHECKS PASSED”, then back to landing. | “Everything is public and reproducible: 48 tests, an evaluation harness that recomputes every number in the README, and a recorded Groq compile replay so the demo works without a live model. Rider: compile, counterexample, certify. No rule, no payout.” |

### Shorter 3-minute cut (if the submission form has a hard limit)

1. Hook + hero ruling toggle (0:00–0:35)
2. Overview proofs (0:35–0:55)
3. Rules proof & citations (0:55–1:20)
4. Compile run highlights: 6 agents, 6/6 gates (1:20–1:55)
5. Counterexamples: mutation 27/27 + legacy ledger (1:55–2:20)
6. Decisions: record replacement, show version change (2:20–2:45)
7. Simulator CA two-story → townhouse + certificate digest (2:45–3:10)
8. Close with `npm run eval` (3:10–3:20)

### Recording checklist

- [x] Fresh browser profile with app open; prior localStorage cleared.
- [x] No secrets visible: `.env.local` stays closed; browser shows only the app.
- [x] Zoom/scroll so relevant heading is visible in each shot.
- [x] Voice-over mentions: **synthetic policy**, **two open human decisions**, **zero LLM calls at claim time**, **27/27 mutants**, **35/35 golden**, **34/34 citations**, **6/6 gates**.
- [x] End with public repo URL (`github.com/Adityamtl/rider-policy-compiler`) and live URL.
- [x] Published to YouTube (public): **<https://youtu.be/oCL3c8ALx5I>**.

The published walkthrough is **5:35** at 1080p. It was recorded against the production deployment with Playwright using the script in `docs/SUBMISSION.md`; narration is synthetic TTS. The live compile in the video is a real Groq run (`openai/gpt-oss-120b` primary, `openai/gpt-oss-20b` for Scribe) and shows a run-to-run Reader agreement of 26/31 and Adversary 2/3 confirmed; the offline replay and `docs/eval-report.json` hold the recorded 29/31 and 3/3 run. A longer scene-by-scene outline is in the published video description.
