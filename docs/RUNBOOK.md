# Operator runbook

How to run, deploy, verify and recover Rider. Commands assume the repository root.

## 1. Service shape

| Piece | Where | Notes |
|---|---|---|
| Web app + API | Next.js 16 App Router on Vercel (Node runtime) | Landing page, nine workspace views, four API routes |
| Claim kernel | `src/core/` | Runs in the browser and in `/api/evaluate`; no env vars, no network |
| Compile pipeline | `/api/compile` → `src/agents/pipeline.ts` | Live Groq/OpenAI-compatible calls when a key is set; recorded replay otherwise |
| Compile-run store | `src/server/store.ts` | In-memory ring buffer by default; libSQL/Turso when `TURSO_DATABASE_URL` is set |
| Decision register | Visitor browser `localStorage` | Per-browser demo state; not shared or durable |
| Evaluation harness | `scripts/eval.ts` | Local/CI only; writes `docs/eval-report.json` |

## 2. Environment variables

| Variable | Required | Effect |
|---|---|---|
| `GROQ_API_KEY` | No | Enables live compile through Groq's OpenAI-compatible API |
| `GROQ_MODEL` | No | Primary compile model; default `openai/gpt-oss-120b` |
| `GROQ_FAST_MODEL` | No | Fast model for Scribe; default `openai/gpt-oss-20b` |
| `OPENAI_API_KEY` | No | Fallback live provider when `GROQ_API_KEY` is absent |
| `OPENAI_BASE_URL` | No | OpenAI-compatible base URL; default `https://api.openai.com/v1` |
| `OPENAI_MODEL` | No | Primary model for the fallback provider |
| `OPENAI_FAST_MODEL` | No | Fast model for the fallback provider; defaults to `OPENAI_MODEL` |
| `TURSO_DATABASE_URL` | No | Remote libSQL URL for compile-run checkpoints; enables `turso` storage mode |
| `TURSO_AUTH_TOKEN` | With Turso | Auth token for the libSQL database |

With **no** variables set, the app still works: compile runs use deterministic fallbacks and the UI offers the recorded replay; claim evaluation is unaffected.

Secrets rules:

- Never prefix server variables with `NEXT_PUBLIC_`.
- `.env.local` stays untracked; `.vercelignore` excludes `.env*` from CLI deploys.
- Set production variables in Vercel (dashboard or `vercel env add`), not in git.
- `.env.example` is the only committed env file and contains placeholders only.

## 3. Local development

```bash
npm ci
npm run dev                 # http://localhost:3000
npm run verify              # typecheck + 48 tests + eval + production build
```

Browser E2E:

```bash
npm run build && npm start  # terminal 1
npm run test:e2e            # terminal 2; expects http://localhost:3000 and local Chrome/Edge
# optional: BASE_URL=... CHROME_PATH=... SHOTS_DIR=... npm run test:e2e
```

Live compile locally:

```bash
cp .env.example .env.local  # add GROQ_API_KEY
npm run compile:replay      # runs the real pipeline and rewrites src/agents/replay.json
```

Only run `compile:replay` deliberately: it overwrites the recorded replay used by offline demos.

## 4. Deploying to Vercel

```bash
npx vercel@latest --prod --yes
```

Post-deploy checks:

```bash
curl -s https://rider-phi-ebon.vercel.app/api/health
# expect "ok":true, "llm":{"configured":true,"provider":"groq","model":"openai/gpt-oss-120b"},
# "storage":{"mode":"memory"} unless Turso is configured
```

Manual browser smoke test:

1. `/` — hero ruling toggles between $0 (needs review), $3,100 (E2 controls) and denied (exclusion controls).
2. `/workspace` — proof metrics and gates render; no console or hydration errors.
3. `/workspace/compile` — live compile completes with 6/6 gates and `X-Rider-Mode: live`.
4. `/workspace/decisions` — record both readings; version and impact update.
5. `/workspace/certificate` — digest changes with the decisions; JSON downloads.
6. `/workspace/simulator?preset=ca-two-story` — $2,000 payable; townhouse $3,500.
7. `/api/evaluate` — POST the sample body from the simulator; response shows `llmCalls: 0`.

## 5. Rotating the model provider key

1. Create a new key at the provider and set a spend limit.
2. Update `GROQ_API_KEY` in Vercel production settings (or `vercel env rm/add`).
3. Redeploy (or promote the existing deployment) so the new env is picked up.
4. Revoke the old key at the provider.
5. Verify `/api/health` still reports `llm.configured=true` and run one live compile.
6. If the key was ever committed, pasted into a screenshot or logged, treat it as public: rotate first, then audit access. Removing it from git history is not sufficient.

If the provider is unavailable, no action is required for correctness: affected stages fall back deterministically and the UI labels fallback sources. The offline replay needs no key.

## 6. Optional Turso persistence

1. Create a libSQL/Turso database.
2. Set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in the deployment environment.
3. Redeploy; `store.ts` creates `compile_runs (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, payload TEXT NOT NULL)` on first use.
4. Confirm `/api/health` reports `storage.mode = "turso"`, `error = null`.
5. If Turso init or writes fail, the store reports the error in health and falls back to memory. The compile stream still completes. Check the token, database URL and network egress first.

Decisions are **not** stored in Turso in this build; they remain browser-local.

## 7. Recovery and troubleshooting

| Symptom | Likely cause | Action |
|---|---|---|
| `/api/health` shows `llm.configured=false` | No provider key in the runtime environment | Set `GROQ_API_KEY` in Vercel and redeploy. Offline mode remains fully functional. |
| Live compile takes ~5–10 s or a stage shows fallback | Provider latency, 429 or invalid JSON | Expected behavior. The stage fallback and gates complete. Retry if desired; the replay is always available. |
| Compile returns HTTP 429 | Two runs already in progress on the instance | Wait a few seconds and retry. Limit is two concurrent runs per instance. |
| Certificate looks stale or wrong | Browser `localStorage` decisions differ from expectations | Use "Reset demo" in the sidebar, or reopen with a clean browser profile. Digest reflects browser-local decisions. |
| Hydration warning / React #418 | Timestamp formatted in local timezone during SSR | All server-rendered timestamps must use the deterministic UTC formatter. Check `CompileView`, `DecisionsView`, `CertificateView`. |
| `docs/eval-report.json` changes unexpectedly | Rules, claims, mutants, decisions, replay or report shape changed | Run `npm run eval` and review the diff. Do not hand-edit the report. |
| E2E fails immediately | App not running or browser not found | Start production server and set `BASE_URL` / `CHROME_PATH`. |
| Vercel deploy includes local env or screenshots | Ignore file changed | `.vercelignore` must keep `.env*`, `.vercel`, `docs/screenshots`, `*.tsbuildinfo` excluded. |

### Rollback

1. In Vercel, promote the last known-good deployment from the project's Deployments list (instant, no rebuild).
2. Revert the offending commit on `main` (`git revert <sha>`), push, and let CI run.
3. If an environment change caused the incident, restore the previous variable values before redeploying.
4. Re-run `/api/health`, one live compile and a certificate digest check.

Because decisions live in visitors' browsers, rolling back application code does not migrate or destroy decision data. Rolling back the rulebook or bundle version changes the digest; note the version in any incident record.

## 8. Releasing a rule or wording change

1. Edit `src/core/policy.ts` / `bundle.ts` / `claims.ts` / `mutate.ts` together; keep citations verbatim.
2. Run `npm run verify`. `eval` must still report 21/21 coverage, 34/34 citations, 35/35 golden, 27/27 mutants, 6/6 gates, or the PR must intentionally update the synthetic benchmark.
3. Commit the regenerated `docs/eval-report.json` with the change.
4. Update `CHANGELOG.md` and bump the bundle version if the composed rulebook changed.
5. Deploy, run the smoke test above, and re-record the replay only if you intend to update the offline reference run.
