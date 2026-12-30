"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  FlaskConical,
  Gauge,
  Info,
  LockKeyhole,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { PageHeader } from "./PageHeader";
import { useWorkspace } from "./WorkspaceProvider";
import { DEFAULT_LEVERS, LEVER_META, type Levers } from "@/core/levers";
import { usd } from "@/core/money";
import type { SandboxRow } from "@/core/analyze";

const QUICK_MOVES: { label: string; changes: Partial<Levers> }[] = [
  { label: "Coverage C → $40,000", changes: { covCLimit: 4_000_000 } },
  { label: "E3 limit → $8,000", changes: { e3Limit: 800_000 } },
  { label: "E3 deductible → $250", changes: { e3Deductible: 25_000 } },
  { label: "Jewelry sublimit → $2,500", changes: { jewelryTheftCap: 250_000 } },
  { label: "CA two-story cap → $4,000", changes: { caTwoStoryCap: 400_000 } },
  { label: "Base deductible → $500", changes: { baseDeductible: 50_000 } },
];

function formatDelta(cents: number): string {
  if (cents === 0) return "$0";
  return `${cents > 0 ? "+" : "−"}${usd(Math.abs(cents))}`;
}

function decisionLabel(d: "covered" | "denied" | "needs_review") {
  return d === "covered" ? "Covered" : d === "denied" ? "Denied" : "Review";
}

export function ImpactView() {
  const { decisions, levers, setLever, resetLevers, sandbox } = useWorkspace();
  const activeKeys = sandbox.changedLevers;
  const activeLabels = activeKeys.map((k) => LEVER_META.find((m) => m.key === k)?.label ?? k);
  const maxPayout = Math.max(sandbox.paidBefore, sandbox.paidAfter, 1);
  const maxMover = Math.max(...sandbox.topMovers.map((m) => Math.max(m.before.payout, m.after.payout)), 1);

  const split = useMemo(() => {
    let up = 0;
    let down = 0;
    let same = 0;
    let newlyCovered = 0;
    let newlyDenied = 0;
    let reviewCleared = 0;
    for (const r of sandbox.changedRows) {
      if (r.delta > 0) up++;
      else if (r.delta < 0) down++;
      else same++;
      if (r.after.decision === "covered" && r.before.decision !== "covered") newlyCovered++;
      if (r.after.decision === "denied" && r.before.decision !== "denied") newlyDenied++;
      if (r.before.decision === "needs_review" && r.after.decision !== "needs_review") reviewCleared++;
    }
    return { up, down, same, newlyCovered, newlyDenied, reviewCleared };
  }, [sandbox]);

  const applyQuickMove = (changes: Partial<Levers>) => {
    for (const [k, v] of Object.entries(changes)) {
      if (typeof v === "number") setLever(k as keyof Levers, v);
    }
  };

  return (
    <div className="page-wrap">
      <PageHeader
        eyebrow="Sandbox / Impact Studio"
        title="Move a lever. Re-price the whole book."
        description="Change a limit, cap or deductible and the deterministic kernel re-evaluates all 120 claims in your browser. No model, no cache, no retraining. Sandbox changes never touch the certified bundle or its digest."
        actions={
          <>
            <span className="pill pill-amber"><FlaskConical size={11} /> Sandbox only</span>
            <button type="button" onClick={resetLevers} disabled={activeKeys.length === 0} className={`btn btn-secondary ${activeKeys.length === 0 ? "btn-disabled" : ""}`}>
              <RotateCcw size={14} /> Reset levers
            </button>
            <Link href="/workspace/simulator" className="btn btn-primary">
              Test one claim <ArrowRight size={14} />
            </Link>
          </>
        }
      />

      {/* Metrics */}
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className={`card-flat relative overflow-hidden p-4 ${sandbox.deltaPaid > 0 ? "border-[var(--red-line)]" : sandbox.deltaPaid < 0 ? "border-[var(--mint-line)]" : ""}`}>
          <span className={`absolute inset-y-0 left-0 w-[3px] ${sandbox.deltaPaid > 0 ? "bg-[var(--red)]" : sandbox.deltaPaid < 0 ? "bg-[var(--green-2)]" : "bg-[var(--line-strong)]"}`} />
          <p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Sandbox book payout</p>
          <p className="font-display mt-1.5 text-[34px] font-medium leading-none tracking-[-0.03em] text-[var(--ink)] tnum">{usd(sandbox.paidAfter)}</p>
          <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[11.5px] text-[var(--muted)]">
            <span className={`pill ${sandbox.deltaPaid > 0 ? "pill-red" : sandbox.deltaPaid < 0 ? "pill-green" : "pill-neutral"}`}>
              {sandbox.deltaPaid > 0 ? <TrendingUp size={11} /> : sandbox.deltaPaid < 0 ? <TrendingDown size={11} /> : null}
              {formatDelta(sandbox.deltaPaid)}
            </span>
            vs {usd(sandbox.paidBefore)} baseline
          </p>
        </div>
        <div className="card-flat p-4">
          <p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Claims that move</p>
          <p className="font-display mt-1.5 text-[34px] font-medium leading-none tracking-[-0.03em] text-[var(--ink)] tnum">{sandbox.changedCount}<span className="text-[20px] text-[var(--muted)]"> / {sandbox.total}</span></p>
          <p className="mt-2 text-[11.5px] text-[var(--muted)]">{split.up} pay more · {split.down} pay less · {split.same} decision-only</p>
        </div>
        <div className="card-flat p-4">
          <p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Decisions flipping</p>
          <p className="font-display mt-1.5 text-[34px] font-medium leading-none tracking-[-0.03em] text-[var(--ink)] tnum">{sandbox.decisionFlips}</p>
          <p className="mt-2 text-[11.5px] text-[var(--muted)]">{split.newlyCovered} newly covered · {split.newlyDenied} newly denied</p>
        </div>
        <div className="card-flat p-4">
          <p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Active levers</p>
          <p className="font-display mt-1.5 text-[34px] font-medium leading-none tracking-[-0.03em] text-[var(--ink)] tnum">{activeKeys.length}<span className="text-[20px] text-[var(--muted)]"> / {LEVER_META.length}</span></p>
          <p className="mt-2 truncate text-[11.5px] text-[var(--muted)]" title={activeLabels.join(", ")}>{activeKeys.length ? activeLabels.join(" · ") : "Certified baseline — nothing changed"}</p>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        {/* ------------------------------------------------------ Levers */}
        <section className="card h-fit overflow-hidden xl:col-span-5">
          <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
            <div>
              <h2 className="card-title">Policy levers</h2>
              <p className="mt-0.5 text-[12px] text-[var(--muted)]">Each lever rewrites a cloned rule; the certified bundle is untouched.</p>
            </div>
            <span className="pill pill-neutral"><SlidersHorizontal size={11} /> {LEVER_META.length} dimensions</span>
          </div>

          <div className="border-b border-[var(--line)] bg-[var(--card-2)] px-5 py-3.5">
            <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Quick moves</p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_MOVES.map((q) => (
                <button key={q.label} type="button" onClick={() => applyQuickMove(q.changes)} className="rounded-full border border-[var(--line-strong)] bg-[#fffdf8] px-2.5 py-1 text-[10.5px] font-bold text-[var(--ink-2)] transition-colors hover:border-[var(--green-2)] hover:text-[var(--green)]">
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[var(--line)]">
            {LEVER_META.map((meta) => {
              const value = levers[meta.key];
              const changed = value !== DEFAULT_LEVERS[meta.key];
              const pct = Math.max(0, Math.min(100, ((value - meta.min) / (meta.max - meta.min)) * 100));
              return (
                <div key={meta.key} className={`px-5 py-3.5 ${changed ? "bg-[var(--gold-bg)]/35" : ""}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <label htmlFor={`lever-${meta.key}`} className="flex items-center gap-1.5 text-[12.5px] font-bold text-[var(--ink)]">
                        {meta.label}
                        {changed && <span className="pill pill-amber !px-1.5 !py-0.5 !text-[9px]">modified</span>}
                      </label>
                      <p className="mt-0.5 text-[11px] leading-snug text-[var(--muted)]">{meta.help}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="font-mono text-[13px] font-bold text-[var(--ink)] tnum">{usd(value)}</span>
                      {changed && <span className="block font-mono text-[9.5px] text-[var(--muted)]">default {usd(DEFAULT_LEVERS[meta.key])}</span>}
                    </div>
                  </div>
                  <input
                    id={`lever-${meta.key}`}
                    type="range"
                    className="range"
                    min={meta.min}
                    max={meta.max}
                    step={meta.step}
                    value={value}
                    onChange={(e) => setLever(meta.key, Number(e.target.value))}
                    style={{ "--fill": `${pct}%` } as React.CSSProperties}
                  />
                  <div className="flex justify-between font-mono text-[9.5px] text-[var(--faint)]">
                    <span>{usd(meta.min)}</span>
                    <span>{usd(meta.max)}</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-start gap-2.5 border-t border-[var(--line)] bg-[var(--card-2)] px-5 py-3.5 text-[11px] leading-relaxed text-[var(--muted)]">
            <LockKeyhole size={13} className="mt-0.5 shrink-0 text-[var(--faint)]" />
            <p>Levers change limits, deductibles and caps only. They do not change coverage grants, exclusion triggers, citations or recorded decisions.</p>
          </div>
        </section>

        {/* ----------------------------------------------------- Movement */}
        <div className="space-y-5 xl:col-span-7">
          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-5 py-4">
              <div>
                <h2 className="card-title">Exposure movement</h2>
                <p className="mt-0.5 text-[12px] text-[var(--muted)]">120 claims re-priced through the same kernel with {decisions && Object.keys(decisions).length > 0 ? "recorded decisions" : "open decisions"} held fixed.</p>
              </div>
              <span className={`pill ${sandbox.deltaPaid > 0 ? "pill-red" : sandbox.deltaPaid < 0 ? "pill-green" : "pill-neutral"}`}>
                {sandbox.deltaPaid > 0 ? <ArrowUpRight size={12} /> : sandbox.deltaPaid < 0 ? <ArrowDownRight size={12} /> : null}
                {formatDelta(sandbox.deltaPaid)} book exposure
              </span>
            </div>
            <div className="p-5">
              <div className="space-y-3">
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11.5px]">
                    <span className="font-semibold text-[var(--muted)]">Baseline · certified levers</span>
                    <span className="font-mono font-bold text-[var(--ink-2)] tnum">{usd(sandbox.paidBefore)}</span>
                  </div>
                  <div className="h-7 w-full overflow-hidden rounded-lg bg-[rgba(19,32,25,.06)]">
                    <div className="h-full rounded-lg bg-[#a9b0a6] transition-all duration-300" style={{ width: `${Math.max(2, (sandbox.paidBefore / maxPayout) * 100)}%` }} />
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11.5px]">
                    <span className="font-semibold text-[var(--ink)]">Sandbox · {activeKeys.length ? `${activeKeys.length} lever${activeKeys.length === 1 ? "" : "s"} moved` : "no levers moved"}</span>
                    <span className={`font-mono font-bold tnum ${sandbox.deltaPaid > 0 ? "text-[var(--red)]" : sandbox.deltaPaid < 0 ? "text-[var(--green)]" : "text-[var(--ink-2)]"}`}>{usd(sandbox.paidAfter)}</span>
                  </div>
                  <div className="h-7 w-full overflow-hidden rounded-lg bg-[rgba(19,32,25,.06)]">
                    <div className={`h-full rounded-lg transition-all duration-300 ${sandbox.deltaPaid > 0 ? "bg-[#b0473a]" : sandbox.deltaPaid < 0 ? "bg-[var(--green)]" : "bg-[var(--ink-2)]"}`} style={{ width: `${Math.max(2, (sandbox.paidAfter / maxPayout) * 100)}%` }} />
                  </div>
                </div>
              </div>

              {/* outcome counts */}
              <div className="mt-5 grid grid-cols-3 gap-2.5">
                {(["covered", "denied", "needs_review"] as const).map((d) => {
                  const before = sandbox.countsBefore[d];
                  const after = sandbox.countsAfter[d];
                  const changed = before !== after;
                  return (
                    <div key={d} className={`rounded-xl border px-3.5 py-3 ${changed ? "border-[var(--gold-line)] bg-[var(--gold-bg)]/45" : "border-[var(--line)] bg-[#fffdf8]"}`}>
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-[var(--muted)]">{decisionLabel(d)}</p>
                      <p className="font-display mt-1.5 text-[25px] font-medium leading-none tracking-[-0.02em] text-[var(--ink)] tnum">
                        {after}
                        {changed && <span className="ml-1.5 font-mono text-[11px] font-semibold text-[var(--muted)]">from {before}</span>}
                      </p>
                    </div>
                  );
                })}
              </div>

              {activeKeys.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--card-2)] px-3.5 py-2.5 text-[11.5px] text-[var(--muted)]">
                  <Gauge size={13} className="shrink-0 text-[var(--faint)]" />
                  <span className="font-bold text-[var(--ink-2)]">Drivers:</span>
                  <span>{activeLabels.join(" · ")}</span>
                  {split.reviewCleared > 0 && <span className="pill pill-amber ml-auto">{split.reviewCleared} review claims resolved</span>}
                </div>
              )}
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-5 py-4">
              <div>
                <h2 className="card-title">Largest claim movers</h2>
                <p className="mt-0.5 text-[12px] text-[var(--muted)]">Sorted by absolute payout change. Bars are scaled to the largest mover.</p>
              </div>
              <Link href="/workspace/counterexamples?tab=ledger" className="btn btn-ghost btn-sm">Full ledger <ArrowRight size={13} /></Link>
            </div>
            {sandbox.topMovers.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--paper)] text-[var(--faint)]"><Sparkles size={19} /></span>
                <p className="font-display text-[22px] font-medium leading-tight text-[var(--ink)]">Nothing moves yet.</p>
                <p className="max-w-[380px] text-[12.5px] leading-relaxed text-[var(--muted)]">Move a lever or tap a quick move. Claims only change when a rule they actually touch changes. Try raising Coverage C, cutting the E3 deductible, or lowering the jewelry sublimit.</p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--line)]">
                {sandbox.topMovers.map((m) => {
                  const changedDecision = m.before.decision !== m.after.decision;
                  return (
                    <div key={m.claim.id} className="grid gap-3 px-5 py-3.5 sm:grid-cols-[minmax(0,1fr)_150px_108px] sm:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10.5px] font-bold text-[var(--faint)]">{m.claim.id}</span>
                          <span className="citation-chip">{m.claim.peril.replace(/_/g, " ")}</span>
                          <span className="citation-chip">{m.claim.state}</span>
                          {m.claim.endorsements.map((e) => <span key={e} className="citation-chip">{e}</span>)}
                        </div>
                        <p className="mt-1 truncate text-[12px] font-semibold text-[var(--ink)]">{m.claim.description}</p>
                        {changedDecision && (
                          <p className="mt-1 text-[11px] font-semibold text-[var(--muted)]">
                            Decision: {decisionLabel(m.before.decision)} → <span className="text-[var(--ink)]">{decisionLabel(m.after.decision)}</span>
                          </p>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="w-[76px] shrink-0 text-right font-mono text-[10px] text-[var(--faint)] tnum">{usd(m.before.payout)}</span>
                          <div className="h-1.5 flex-1 rounded-full bg-[rgba(19,32,25,.08)]"><div className="h-full rounded-full bg-[#a9b0a6]" style={{ width: `${Math.min(100, (m.before.payout / maxMover) * 100)}%` }} /></div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-[76px] shrink-0 text-right font-mono text-[10px] font-bold text-[var(--ink)] tnum">{usd(m.after.payout)}</span>
                          <div className="h-2 flex-1 rounded-full bg-[rgba(19,32,25,.08)]"><div className={`h-full rounded-full ${m.delta > 0 ? "bg-[#b0473a]" : m.delta < 0 ? "bg-[var(--green)]" : "bg-[var(--blue)]"}`} style={{ width: `${Math.min(100, (m.after.payout / maxMover) * 100)}%` }} /></div>
                        </div>
                      </div>
                      <div className="text-left sm:text-right">
                        <span className={`pill ${m.delta > 0 ? "pill-red" : m.delta < 0 ? "pill-green" : "pill-blue"}`}>
                          {m.delta !== 0 ? formatDelta(m.delta) : "decision only"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] bg-[var(--card-2)] px-5 py-3 text-[11px] text-[var(--muted)]">
              <span className="inline-flex items-center gap-1.5"><Info size={12} /> Re-priced in-process by the same kernel that answers the API.</span>
              <Link href="/workspace/simulator" className="inline-flex items-center gap-1 font-bold text-[var(--green)] hover:text-[var(--pine)]">
                Inspect a claim under these levers <ArrowRight size={12} />
              </Link>
            </div>
          </section>

          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--line)] bg-[rgba(251,249,244,.55)] px-4 py-3 text-[11.5px] leading-relaxed text-[var(--muted)]">
            <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-[var(--green)]" />
            <p>This sandbox is the same loop a pricing or product team would run before filing a change: move the lever, see every claim it touches, then decide whether the reading belongs in the certified bundle. The simulator picks up these levers automatically while they are active.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
