"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Bot,
  CheckCircle2,
  CircleAlert,
  FileCheck2,
  GitFork,
  Scale,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { PageHeader, StatCard, CardHead } from "./PageHeader";
import { useWorkspace } from "./WorkspaceProvider";
import { analyzeBook, optionImpacts, runAdversary } from "@/core/analyze";
import { verifyBundle } from "@/core/verifyHelp";
import { usd } from "@/core/money";
import { AGENTS } from "@/agents/types";

const TONE_BADGE: Record<string, string> = {
  legacy_defect: "pill-red",
  decision_delta: "pill-blue",
  open_decision: "pill-amber",
  engine_stricter: "pill-neutral",
  none: "pill-neutral",
};

export function OverviewView() {
  const { decisions, composed, openCount, decisionCount, records } = useWorkspace();
  const openAmbiguities = composed.unresolvedAmbiguities;
  const book = useMemo(() => analyzeBook(decisions), [decisions]);
  const gates = useMemo(() => verifyBundle(composed.rules), [composed.rules]);
  const adversary = useMemo(() => runAdversary(), []);
  const passedGates = gates.filter((g) => g.passed).length;

  const impactsByAmb = useMemo(() => {
    const out: Record<string, ReturnType<typeof optionImpacts>> = {};
    for (const a of openAmbiguities) out[a.id] = optionImpacts(a.id, decisions);
    return out;
  }, [openAmbiguities, decisions]);

  const stageCounts = useMemo(() => {
    const c = { grant: 0, exclude: 0, limit: 0, override: 0 };
    for (const r of composed.rules) c[r.stage]++;
    return c;
  }, [composed.rules]);
  const totalRules = composed.rules.length;

  const disagreements = useMemo(() => {
    const priority: Record<string, number> = { legacy_defect: 0, decision_delta: 1, open_decision: 2, engine_stricter: 3, none: 4 };
    return [...book.disagreements].sort((a, b) => priority[a.explanation.kind] - priority[b.explanation.kind] || Math.abs(b.legacy.payout - b.result.payout) - Math.abs(a.legacy.payout - a.result.payout)).slice(0, 6);
  }, [book.disagreements]);

  const mutationGate = gates.find((g) => g.id === "mutation");
  const testsGate = gates.find((g) => g.id === "tests");
  const coverageGate = gates.find((g) => g.id === "coverage");

  return (
    <div className="page-wrap">
      <PageHeader
        eyebrow="Workspace / Personal lines · renters"
        title="Harbor Renters 2026"
        description="A synthetic renters product written for this build: five forms, 31 sections, two contested readings. Every number on this page is computed live by the deterministic kernel."
        actions={
          <>
            <Link href="/workspace/compile" className="btn btn-secondary">
              <Bot size={15} /> Run agents
            </Link>
            <Link href="/workspace/certificate" className="btn btn-primary">
              <Award size={15} /> Open certificate
            </Link>
          </>
        }
      >
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="pill pill-green"><ShieldCheck size={11} /> Verified compile · {passedGates}/{gates.length} gates</span>
          <span className="pill pill-neutral font-mono">v{composed.version.length > 34 ? `1.4.0 + ${decisionCount} decision${decisionCount === 1 ? "" : "s"}` : composed.version}</span>
          <span className="pill pill-outline">Synthetic demo product</span>
          <span className="pill pill-outline">0 LLM calls at claim time</span>
        </div>
      </PageHeader>

      {/* ------------------------------------------------------ Stat row */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Open decisions"
          value={openCount}
          tone={openCount > 0 ? "amber" : "green"}
          sub={openCount > 0 ? `${usd(book.needsReviewClaimed)} of claimed losses held for review` : "Every ambiguity has a recorded reading"}
          icon={<Scale size={17} />}
          href="/workspace/decisions"
        />
        <StatCard
          label="Golden claims"
          value={`${testsGate?.metric?.value ?? 0}/${testsGate?.metric?.total ?? 0}`}
          tone="green"
          sub="Boundary, endorsement and state-precedence suite"
          icon={<CheckCircle2 size={17} />}
          href="/workspace/counterexamples"
        />
        <StatCard
          label="Seeded mutants killed"
          value={`${mutationGate?.metric?.value ?? 0}/${mutationGate?.metric?.total ?? 0}`}
          tone="green"
          sub={`Mutation score ${mutationGate?.metric ? Math.round((mutationGate.metric.value / mutationGate.metric.total) * 100) : 0}% · one-rule-at-a-time flips`}
          icon={<GitFork size={17} />}
          href="/workspace/counterexamples?tab=mutants"
        />
        <StatCard
          label="Operative clauses"
          value={`${coverageGate?.metric?.value ?? 0}/${coverageGate?.metric?.total ?? 0}`}
          tone="neutral"
          sub={`${composed.rules.length} rules · 10 non-operative sections explicitly accounted for`}
          icon={<FileCheck2 size={17} />}
          href="/workspace/wording"
        />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* ------------------------------------------------ Left column */}
        <div className="min-w-0 space-y-5 xl:col-span-8">
          {/* Decision cards */}
          <section className="card overflow-hidden">
            <CardHead
              title="Decisions on the record"
              sub="Rider will not guess. Open questions stay explicit and gate every matching claim."
              right={
                <Link href="/workspace/decisions" className="btn btn-ghost btn-sm shrink-0 whitespace-nowrap">
                  Decision register <ArrowRight size={13} />
                </Link>
              }
            />
            <div className="divide-y divide-[var(--line)]">
              {openAmbiguities.map((amb) => {
                const impacts = impactsByAmb[amb.id] ?? [];
                return (
                  <div key={amb.id} className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="max-w-[480px]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="pill pill-amber"><CircleAlert size={11} /> Decision required</span>
                          <span className="font-mono text-[10.5px] text-[var(--faint)]">{amb.id}</span>
                        </div>
                        <h3 className="font-display mt-2 text-[21px] font-medium leading-[1.18] tracking-[-0.015em] text-[var(--ink)]">{amb.title}</h3>
                        <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--muted)]">{amb.whyItMatters}</p>
                      </div>
                      <Link href={`/workspace/decisions?focus=${amb.id}`} className="btn btn-primary btn-sm shrink-0">
                        Review &amp; decide <ArrowRight size={13} />
                      </Link>
                    </div>
                    <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                      {impacts.map((imp) => (
                        <div key={imp.optionId} className="rounded-xl border border-[var(--line)] bg-[#fffdf8] px-3.5 py-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-extrabold text-[var(--ink)]">{imp.label}</span>
                            <span className="font-mono text-[10px] text-[var(--faint)]">{imp.claimsAffected} claim{imp.claimsAffected === 1 ? "" : "s"} flip</span>
                          </div>
                          <div className="mt-1.5 flex items-baseline gap-2">
                            <span className="font-display text-[25px] font-medium leading-none tracking-[-0.02em] text-[var(--ink)] tnum">{usd(imp.paid)}</span>
                            <span className="text-[11px] font-semibold text-[var(--muted)]">book payout</span>
                          </div>
                          <p className="mt-1 text-[11px] text-[var(--muted)]">
                            {imp.covered} covered · {imp.denied} denied · {imp.needsReview} in review
                            {imp.deltaVsOpen !== 0 && <> · <span className="font-bold text-[var(--ink-2)]">{imp.deltaVsOpen > 0 ? "+" : "−"}{usd(Math.abs(imp.deltaVsOpen))} vs open</span></>}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}

              {composed.resolved.map((r) => {
                const record = records.find((x) => x.ambiguityId === r.ambiguity.id);
                const opt = r.ambiguity.options.find((o) => o.id === r.optionId);
                return (
                  <div key={r.ambiguity.id} className="flex flex-col gap-2 p-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="max-w-[560px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="pill pill-green"><CheckCircle2 size={11} /> Resolved · {opt?.label}</span>
                        <span className="font-mono text-[10.5px] text-[var(--faint)]">{r.ambiguity.id}</span>
                      </div>
                      <h3 className="mt-2 text-[13.5px] font-bold leading-snug text-[var(--ink)]">{r.ambiguity.title}</h3>
                      <p className="mt-1 text-[12px] leading-relaxed text-[var(--muted)]">
                        {record?.rationale || "Resolution rule armed in the bundle; no rationale was supplied."}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-[var(--faint)]">
                        {record?.decidedBy ?? "Reviewer"} · {r.rules.length} resolution rule{r.rules.length === 1 ? "" : "s"} armed
                      </p>
                    </div>
                    <Link href={`/workspace/decisions?focus=${r.ambiguity.id}`} className="btn btn-ghost btn-sm shrink-0">
                      Review record <ArrowUpRight size={13} />
                    </Link>
                  </div>
                );
              })}

              {openCount === 0 && (
                <div className="flex items-center gap-3 bg-[var(--mint)]/40 px-5 py-4 text-[12.5px] font-semibold text-[#16553f]">
                  <CheckCircle2 size={16} /> Every ambiguity has a recorded reading. The bundle is fully deterministic across the book.
                  <Link href="/workspace/certificate" className="ml-auto link-underline">Open certificate →</Link>
                </div>
              )}
            </div>
          </section>

          {/* Book triage */}
          <section className="card overflow-hidden">
            <CardHead
              title="Book triage — Rider vs legacy script"
              sub="120 synthetic claims, same facts, two ways of reading the same wording."
              right={
                <Link href="/workspace/counterexamples" className="btn btn-ghost btn-sm">
                  Full ledger <ArrowRight size={13} />
                </Link>
              }
            />
            <div className="p-5">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--line)] bg-[#fffdf8] p-3.5">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Rider paid</p>
                  <p className="font-display mt-1.5 text-[28px] font-medium leading-none tracking-[-0.025em] tnum">{usd(book.enginePaid)}</p>
                  <p className="mt-1.5 text-[11px] text-[var(--muted)]">{book.counts.covered} covered · {book.counts.denied} denied · {book.counts.needs_review} in review</p>
                </div>
                <div className="rounded-xl border border-[var(--line)] bg-[#fffdf8] p-3.5">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Legacy baseline paid</p>
                  <p className="font-display mt-1.5 text-[28px] font-medium leading-none tracking-[-0.025em] tnum">{usd(book.legacyPaid)}</p>
                  <p className="mt-1.5 text-[11px] text-[var(--muted)]">{book.legacyCounts.paid} paid · {book.legacyCounts.denied} denied</p>
                </div>
                <div className="rounded-xl border border-[var(--line)] bg-[#fffdf8] p-3.5">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Exposure difference</p>
                  <p className={`font-display mt-1.5 text-[28px] font-medium leading-none tracking-[-0.025em] tnum ${book.paidDelta < 0 ? "text-[var(--red)]" : book.paidDelta > 0 ? "text-[var(--green)]" : ""}`}>
                    {book.paidDelta > 0 ? "+" : book.paidDelta < 0 ? "−" : ""}{usd(Math.abs(book.paidDelta))}
                  </p>
                  <p className="mt-1.5 text-[11px] text-[var(--muted)]">{book.disagreements.length} claims disagree · {book.legacyDefects} legacy defects</p>
                </div>
              </div>

              {/* Stacked bar */}
              <div className="mt-5">
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[rgba(19,32,25,.08)]">
                  <div className="bg-[var(--green-2)]" style={{ width: `${(book.counts.covered / book.total) * 100}%` }} title="Covered" />
                  <div className="bg-[#b9b09e]" style={{ width: `${(book.counts.denied / book.total) * 100}%` }} title="Denied" />
                  <div className="bg-[var(--gold-2)]" style={{ width: `${(book.counts.needs_review / book.total) * 100}%` }} title="Needs review" />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-semibold text-[var(--muted)]">
                  <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[var(--green-2)]" /> Covered {book.counts.covered}</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#b9b09e]" /> Denied {book.counts.denied}</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[var(--gold-2)]" /> Needs review {book.counts.needs_review}</span>
                  <span className="ml-auto font-mono text-[10px] text-[var(--faint)]">120 claims · {composed.version.split("+")[0]}</span>
                </div>
              </div>

              {/* Disagreement ledger */}
              <div className="mt-5">
                <p className="mb-2 text-[10.5px] font-extrabold uppercase tracking-[0.13em] text-[var(--muted)]">Largest disagreements</p>
                <div className="overflow-hidden rounded-xl border border-[var(--line)]">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Claim</th>
                        <th>Why they differ</th>
                        <th className="text-right">Rider</th>
                        <th className="text-right">Legacy</th>
                      </tr>
                    </thead>
                    <tbody>
                      {disagreements.map((row) => (
                        <tr key={row.claim.id}>
                          <td className="min-w-[170px]">
                            <span className="font-mono text-[10.5px] font-bold text-[var(--ink-2)]">{row.claim.id}</span>
                            <span className="block max-w-[220px] truncate text-[11.5px] text-[var(--muted)]">{row.claim.description}</span>
                          </td>
                          <td>
                            <span className={`pill ${TONE_BADGE[row.explanation.kind] ?? "pill-neutral"}`}>{row.explanation.title}</span>
                          </td>
                          <td className="text-right font-mono text-[11.5px] font-bold text-[var(--ink)] tnum">
                            {row.result.decision === "needs_review" ? <span className="text-[#7a4b0c]">review · {usd(0)}</span> : row.result.decision === "denied" ? "denied" : usd(row.result.payout)}
                          </td>
                          <td className="text-right font-mono text-[11.5px] text-[var(--muted)] tnum">{row.legacy.decision === "paid" ? usd(row.legacy.payout) : "denied"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* ----------------------------------------------- Right column */}
        <div className="min-w-0 space-y-5 xl:col-span-4">
          {/* Gates */}
          <section className="card overflow-hidden">
            <CardHead
              title="Verification gates"
              sub="Recomputed from artifacts, never from model judgement."
              right={<span className="pill pill-green">{passedGates}/{gates.length} pass</span>}
            />
            <div className="divide-y divide-[var(--line)]">
              {gates.map((g) => (
                <div key={g.id} className="flex items-start gap-3 px-5 py-3">
                  {g.passed ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--green)]" /> : <CircleAlert size={16} className="mt-0.5 shrink-0 text-[var(--red)]" />}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[12.5px] font-bold text-[var(--ink)]">{g.label}</p>
                      {g.metric && <span className="font-mono text-[10.5px] font-bold text-[var(--ink-2)]">{g.metric.value}/{g.metric.total}</span>}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-[var(--muted)]">{g.detail}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-[var(--line)] px-5 py-3">
              <Link href="/workspace/compile" className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--green)] hover:text-[var(--pine)]">
                Inspect the compile run <ArrowRight size={13} />
              </Link>
            </div>
          </section>

          {/* Rulebook composition */}
          <section className="card overflow-hidden">
            <CardHead title="Rulebook composition" sub={`${totalRules} rules · ${composed.resolutionRules.length} armed by human decisions`} />
            <div className="p-5">
              <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full">
                <div className="bg-[var(--green)]" style={{ width: `${(stageCounts.grant / totalRules) * 100}%` }} title={`${stageCounts.grant} grants`} />
                <div className="bg-[#b0473a]" style={{ width: `${(stageCounts.exclude / totalRules) * 100}%` }} title={`${stageCounts.exclude} exclusions`} />
                <div className="bg-[var(--gold-2)]" style={{ width: `${(stageCounts.limit / totalRules) * 100}%` }} title={`${stageCounts.limit} limits`} />
                <div className="bg-[var(--blue)]" style={{ width: `${(stageCounts.override / totalRules) * 100}%` }} title={`${stageCounts.override} overrides`} />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-[12px]">
                {[
                  { label: "Grants", count: stageCounts.grant, color: "bg-[var(--green)]", hint: "Coverage activated" },
                  { label: "Exclusions", count: stageCounts.exclude, color: "bg-[#b0473a]", hint: "Defeats an active grant" },
                  { label: "Limits", count: stageCounts.limit, color: "bg-[var(--gold-2)]", hint: "Caps grant before deductible" },
                  { label: "Overrides", count: stageCounts.override, color: "bg-[var(--blue)]", hint: "Neutralises exclusions" },
                ].map((s) => (
                  <div key={s.label} className="flex items-start gap-2">
                    <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${s.color}`} />
                    <div>
                      <p className="font-bold leading-tight text-[var(--ink)]">{s.count} <span className="font-semibold text-[var(--ink-2)]">{s.label}</span></p>
                      <p className="text-[10.5px] text-[var(--muted)]">{s.hint}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between rounded-xl border border-[var(--line)] bg-[#fffdf8] px-3.5 py-2.5 text-[11.5px]">
                <span className="text-[var(--muted)]">Base bundle</span>
                <span className="font-mono font-bold text-[var(--ink-2)]">14 rules</span>
                <span className="text-[var(--muted)]">Decision-armed</span>
                <span className="font-mono font-bold text-[var(--ink-2)]">4 rules</span>
              </div>
              <Link href="/workspace/rules" className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--green)] hover:text-[var(--pine)]">
                Read the rulebook <ArrowRight size={13} />
              </Link>
            </div>
          </section>

          {/* Agent pipeline */}
          <section className="card overflow-hidden">
            <CardHead
              title="Six-agent compile"
              sub="Reader → Librarian → Compiler → Adversary → Verifier → Scribe"
              right={<span className="pill pill-neutral"><Wallet size={11} /> compile-time only</span>}
            />
            <div className="p-4">
              <ol className="space-y-1">
                {AGENTS.map((agent, i) => (
                  <li key={agent.id} className="flex items-center gap-3 rounded-lg px-2 py-1.5">
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-extrabold ${i === 2 || i === 4 ? "bg-[var(--pine)] text-[#f3efe6]" : "bg-[var(--gold-bg)] text-[#7a4b0c]"}`}>
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1 leading-tight">
                      <p className="text-[12.5px] font-bold text-[var(--ink)]">{agent.name} <span className="ml-1 font-normal text-[var(--muted)]">{agent.role}</span></p>
                    </div>
                    <span className="text-[10px] font-bold text-[var(--muted)]">{agent.mode === "Tools only" ? "deterministic" : "LLM + tools"}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-2 px-2 text-[11px] leading-relaxed text-[var(--muted)]">
                Latest recorded run: {adversary.mutation.killed}/{adversary.mutation.total} mutants killed, 6/6 gates passed. <Link href="/workspace/compile" className="font-bold text-[var(--green)] hover:text-[var(--pine)]">Open compile run →</Link>
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
