# Security policy

Rider is a hackathon reference implementation built on synthetic policy wording and synthetic claims. No real carrier, consumer or claims data is included. Even so, the public deployment is a live web service, and reports about it are welcome.

## Reporting a vulnerability

**Please do not open a public issue for security problems.**

Use GitHub's private vulnerability reporting on this repository (**Security → Report a vulnerability**). Include:

- the affected URL, route or file;
- reproduction steps or a proof of concept;
- the impact you believe it has;
- any suggested fix.

You can expect an acknowledgement within a few days. This is a volunteer hackathon project, so no bug bounty or formal SLA is offered.

## Scope

In scope:

- the production deployment at <https://rider-phi-ebon.vercel.app>;
- API routes under `/api/*` (`compile`, `evaluate`, `health`, `runs`);
- source in this repository;
- leaked secrets, injection, SSRF, path traversal, unsafe deserialization or cache poisoning.

Out of scope for this demo:

- the absence of user accounts, SSO, tenant isolation or signed decisions (documented limitations, not vulnerabilities);
- the fact that decisions and sandbox levers live in visitor `localStorage`;
- the lack of authentication or per-user quotas on the public demo (compile is capped at two concurrent runs per instance);
- reports that require a compromised browser, extension or local machine;
- findings that only apply to the illustrative legacy baseline or synthetic policy wording.

## Secrets and configuration

- `GROQ_API_KEY`, `GROQ_MODEL`, `GROQ_FAST_MODEL`, `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` are server-side variables. They must never be prefixed `NEXT_PUBLIC_` or referenced from client components.
- `.env.local` is gitignored and excluded from Vercel CLI uploads by `.vercelignore`. Commit only `.env.example`, which contains placeholders.
- If you suspect a key was exposed, rotate it at the provider immediately, then update the deployment environment. History cleanup alone is not sufficient once a secret is public.
- No LLM SDK or network call is imported from `src/core/`. Model calls happen only in server-side route handlers through `src/agents/llm.ts`.

## Data handling

- All policy wording, people, claims and loss events are synthetic. Do not submit real policyholder data, claim files or carrier wording to the public demo.
- Compile-run checkpoints use in-memory storage unless Turso/libSQL credentials are configured. On serverless hosting, checkpoints are best-effort and vanish on cold starts. No files are written to disk from request handlers.

## Production hardening checklist

Before using Rider with real data or real policies:

- [ ] Put the app behind authentication with reviewer SSO and role-based access.
- [ ] Move decisions, rationales, reviewer identity and timestamps to a durable append-only register with signatures.
- [ ] Add per-user rate limits, quotas, audit logging and alerting to `/api/compile` and `/api/evaluate`.
- [ ] Enforce request-size limits and validate every body with a strict schema (the evaluate route already validates with Zod; keep it that way).
- [ ] Add CSP and other security headers at the edge; review Next.js and dependency advisories.
- [ ] Use a dedicated provider key with a spend limit and rotate it on a schedule.
- [ ] Replace synthetic wording only through a reviewed content process; never treat the certificate as legal advice.

## Dependency hygiene

`npm audit --omit=dev` is expected to report zero known vulnerabilities. Run it before deployment and after dependency updates.
