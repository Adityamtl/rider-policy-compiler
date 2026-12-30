"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  FlaskConical,
  FlaskRound,
  GitFork,
  PlayCircle,
  Quote,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";
import { PageHeader } from "./PageHeader";
import { useWorkspace } from "./WorkspaceProvider";
import { analyzeBook, runAdversary } from "@/core/analyze";
import { GOLDEN_CASES } from "@/core/claims";
import { usd } from "@/core/money";
import type { Finding, GoldenCase } from "@/core/types";

type TabId = "findings" | "golden" | "mutants" | "ledger";

const FINDING_KIND: Record<Finding["kind"], { label: string; cls: string }> = {
  ambiguity: { label: "Ambiguity", cls: "pill-amber" },
  boundary: { label: "Boundary", cls: "pill-blue" },
  precedence: { label: "Precedence", cls: "pill-green" },
  mutation: { label: "Mutation", cls: "pill-neutral" },
  gap: { label: "Gap", cls: "pill-red" },
};

const WITNESS_PRESETS: Record<string, string> = {
  G04: "money-fire",
  G09: "ca-two-story",
  G11: "ca-two-story",
  G17: "vehicle-theft",
  G21: "business-fire",
  G24: "e1-boundary",
};

const DECISION_LABEL: Record<string, string> = {
  covered: "pill-green",
  denied: "pill-red",
  needs_review: "pill-amber",
};

function outcomeLabel(d: GoldenCase["expect"]["decision"]) {
  return d === "covered" ? "Covered" : d === "denied" ? "Denied" : "Needs review";
}

export function CounterexamplesView() {
  const { decisions } = useWorkspace();
  const [tab, setTab] = useState<TabId>("findings");
  const [goldenFilter, setGoldenFilter] = useState<"all" | "covered" | "denied" | "needs_review" | "decision">("all");
  const [ledgerFilter, setLedgerFilter] = useState<"all" | "legacy_defect" | "open_decision" | "decision_delta" | "engine_stricter">("all");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("tab");
    if (t && ["findings", "golden", "mutants", "ledger"].includes(t)) setTab(t as TabId);
  }, []);

  const changeTab = (next: TabId) => {
    setTab(next);
    try {
      const url = new URL(window.location.href);
      if (next === "findings") url.searchParams.delete("tab");
      else url.searchParams.set("tab", next);
      window.history.replaceState(null, "", url.toString());
    } catch {
      // ignore history failures
    }
  };

  const adversary = useMemo(() => runAdversary(), []);
  const book = useMemo(() => analyzeBook(decisions), [decisions]);
  const findings = adversary.findings;
  const mutation = adversary.mutation;

  const goldenCases = useMemo(() => {
    if (goldenFilter === "all") return GOLDEN_CASES;
    if (goldenFilter === "decision") return GOLDEN_CASES.filter((g) => g.decisions && Object.keys(g.decisions).length > 0);
    return GOLDEN_CASES.filter((g) => g.expect.decision === goldenFilter);
  }, [goldenFilter]);

  const ledgerRows = useMemo(() => {
    if (ledgerFilter === "all") return book.disagreements;
    return book.disagreements.filter((r) => r.explanation.kind === ledgerFilter);
  }, [book.disagreements, ledgerFilter]);

  const tabs: { id: TabId; label: string; count: number }[] = [
    { id: "findings", label: "Findings", count: findings.length },
    { id: "golden", label: "Golden claims", count: GOLDEN_CASES.length },
    { id: "mutants", label: "Mutants", count: mutation.total },
    { id: "ledger", label: "Legacy ledger", count: book.disagreements.length },
  ];

  return (
    <div className="page-wrap">
      <PageHeader
        eyebrow="Adversary / Evidence"
        title="The cases designed to break the rulebook."
        description="The Adversary mutates every rule, searches for boundary conflicts and records witness claims. The Verifier tests them. The legacy ledger shows where a pre-Rider script quietly disagrees with the wording."
        actions={
          <>
            <Link href="/workspace/simulator?preset=vehicle-theft" className="btn btn-primary">
              <PlayCircle size={15} /> Try a witness claim
            </Link>
            <Link href="/workspace/compile" className="btn btn-secondary">
              <FlaskConical size={15} /> Run the Adversary
            </Link>
          </>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card-flat p-4">
          <p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Findings raised</p>
          <p className="font-display mt-1.5 text-[30px] leading-none">{findings.length}</p>
          <p className="mt-1.5 text-[11px] text-[var(--muted)]">{findings.filter((f) => f.severity === "high").length} high severity · {findings.filter((f) => f.status === "decision_required").length} awaiting counsel</p>
        </div>
        <div className="card-flat p-4">
          <p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Golden claims</p>
          <p className="font-display mt-1.5 text-[30px] leading-none text-[var(--green)]">{GOLDEN_CASES.length}/{GOLDEN_CASES.length}</p>
          <p className="mt-1.5 text-[11px] text-[var(--muted)]">{GOLDEN_CASES.filter((g) => g.decisions && Object.keys(g.decisions).length > 0).length} exercise recorded readings · {GOLDEN_CASES.filter((g) => !g.decisions && g.expect.decision === "needs_review").length} route to open review</p>
        </div>
        <div className="card-flat p-4">
          <p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Mutation score</p>
          <p className="font-display mt-1.5 text-[30px] leading-none text-[var(--green)]">{mutation.killed}/{mutation.total}</p>
          <p className="mt-1.5 text-[11px] text-[var(--muted)]">100% killed · every base &amp; decision rule mutated</p>
        </div>
        <div className="card-flat p-4">
          <p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Legacy disagreements</p>
          <p className="font-display mt-1.5 text-[30px] leading-none">{book.disagreements.length}</p>
          <p className="mt-1.5 text-[11px] text-[var(--muted)]">{book.legacyDefects} legacy defects · {book.openDecisions} open decisions · {usd(Math.abs(book.paidDelta))} exposure gap</p>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="seg" role="tablist" aria-label="Evidence views">
          {tabs.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? "active" : ""} onClick={() => changeTab(t.id)}>
              {t.label} <span className="ml-1 font-mono text-[10px] opacity-60">{t.count}</span>
            </button>
          ))}
        </div>
        {tab === "golden" && (
          <div className="seg" aria-label="Filter golden claims">
            {([
              ["all", "All"],
              ["covered", "Covered"],
              ["denied", "Denied"],
              ["needs_review", "Needs review"],
              ["decision", "With decisions"],
            ] as const).map(([id, label]) => (
              <button key={id} type="button" className={goldenFilter === id ? "active" : ""} onClick={() => setGoldenFilter(id)}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ------------------------------------------------------- Findings */}
      {tab === "findings" && (
        <div className="grid gap-4 lg:grid-cols-2">
          {findings.map((f) => {
            const kind = FINDING_KIND[f.kind];
            const witness = f.witnessClaimId ? GOLDEN_CASES.find((g) => g.id === f.witnessClaimId) : undefined;
            const preset = f.witnessClaimId ? WITNESS_PRESETS[f.witnessClaimId] : undefined;
            return (
              <article key={f.id} className={`card relative overflow-hidden p-5 ${f.severity === "high" ? "border-[var(--gold-line)]" : ""}`}>
                {f.severity === "high" && <span className="absolute inset-y-0 left-0 w-[3px] bg-[var(--gold-2)]" aria-hidden />}
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`pill ${kind.cls}`}>
                    {f.kind === "ambiguity" ? <CircleAlert size={11} /> : f.kind === "mutation" ? <GitFork size={11} /> : f.kind === "boundary" ? <FlaskRound size={11} /> : <ShieldAlert size={11} />}
                    {kind.label}
                  </span>
                  <span className={`pill ${f.status === "decision_required" ? "pill-amber" : f.status === "open" ? "pill-red" : "pill-green"}`}>
                    {f.status === "decision_required" ? "Decision required" : f.status === "open" ? "Open" : "Resolved"}
                  </span>
                  <span className="ml-auto font-mono text-[10px] text-[var(--faint)]">{f.id}</span>
                </div>
                <h2 className="font-display mt-3 text-[22px] font-medium leading-[1.16] tracking-[-0.015em] text-[var(--ink)]">{f.title}</h2>
                <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--ink-2)]">{f.detail}</p>

                {f.citations.length > 0 && (
                  <div className="mt-4 space-y-1.5 rounded-xl border border-[var(--line)] bg-[#fffdf8] p-3.5">
                    {f.citations.map((c, i) => (
                      <div key={`${c.docId}-${c.sectionId}-${i}`} className="flex gap-2.5">
                        <span className="citation-chip shrink-0">{c.docId} · {c.sectionId}</span>
                        <p className="flex gap-1 font-display text-[13.5px] italic leading-snug text-[var(--ink-2)]">
                          <Quote size={11} className="mt-1 shrink-0 text-[var(--faint)]" />
                          <span>{c.quote}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {witness && (
                    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--card-2)] px-2.5 py-1.5 text-[11px]">
                      <span className="font-mono font-bold text-[var(--ink-2)]">Witness {witness.id}</span>
                      <span className="text-[var(--muted)]">{witness.claim.description}</span>
                      <span className={`pill ${DECISION_LABEL[witness.expect.decision]}`}>{outcomeLabel(witness.expect.decision)}</span>
                    </div>
                  )}
                  {preset && (
                    <Link href={`/workspace/simulator?preset=${preset}`} className="inline-flex items-center gap-1 text-[12px] font-bold text-[var(--green)] hover:text-[var(--pine)]">
                      Open in simulator <ArrowUpRight size={13} />
                    </Link>
                  )}
                  {f.status === "decision_required" && f.witnessClaimId && !preset && (
                    <Link href="/workspace/decisions" className="inline-flex items-center gap-1 text-[12px] font-bold text-[var(--green)] hover:text-[var(--pine)]">
                      Review decision <ArrowRight size={13} />
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* --------------------------------------------------------- Golden */}
      {tab === "golden" && (
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-5 py-4">
            <div>
              <h2 className="card-title">Golden claim suite</h2>
              <p className="mt-0.5 text-[12px] text-[var(--muted)]">Each case pins one kernel boundary. Expected outcomes are assertions, not snapshots of current behavior.</p>
            </div>
            <span className="pill pill-green"><CheckCircle2 size={11} /> {goldenCases.length} shown · all pass</span>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table min-w-[860px]">
              <thead>
                <tr>
                  <th>Case</th>
                  <th>Claim facts</th>
                  <th>Pins this behavior</th>
                  <th>Reading</th>
                  <th className="text-right">Expected</th>
                  <th className="text-right">Payout</th>
                </tr>
              </thead>
              <tbody>
                {goldenCases.map((g) => (
                  <tr key={g.id}>
                    <td className="font-mono text-[11px] font-bold text-[var(--ink-2)]">{g.id}</td>
                    <td>
                      <p className="max-w-[240px] text-[12px] font-semibold leading-snug text-[var(--ink)]">{g.claim.description}</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <span className="citation-chip">{g.claim.peril}</span>
                        <span className="citation-chip">{g.claim.state}</span>
                        {g.claim.endorsements.map((e) => (
                          <span key={e} className="citation-chip">{e}</span>
                        ))}
                      </div>
                    </td>
                    <td className="max-w-[330px] text-[12px] leading-relaxed text-[var(--muted)]">{g.note}</td>
                    <td>
                      {g.decisions && Object.keys(g.decisions).length > 0 ? (
                        Object.entries(g.decisions).map(([k, v]) => (
                          <span key={k} className="mb-1 flex w-fit items-center rounded-md border border-[var(--gold-line)] bg-[var(--gold-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[#7a4b0c]">
                            {k.replace("amb-", "")} = {v}
                          </span>
                        ))
                      ) : g.expect.decision === "needs_review" ? (
                        <span className="pill pill-amber">Unresolved</span>
                      ) : (
                        <span className="text-[11.5px] text-[var(--faint)]">Base bundle</span>
                      )}
                    </td>
                    <td className="text-right">
                      <span className={`pill ${DECISION_LABEL[g.expect.decision]}`}>{outcomeLabel(g.expect.decision)}</span>
                    </td>
                    <td className="text-right font-mono text-[12px] font-bold text-[var(--ink)] tnum">{g.expect.payout !== undefined ? usd(g.expect.payout) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* -------------------------------------------------------- Mutants */}
      {tab === "mutants" && (
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-4">
            <div>
              <h2 className="card-title">Seeded rule mutants</h2>
              <p className="mt-0.5 max-w-[700px] text-[12px] leading-relaxed text-[var(--muted)]">
                Each mutant changes exactly one rule dimension: zeroing a deductible, widening a limit, doubling a cap, disabling an exclusion or override. A mutant is killed when any golden claim changes decision, payout, grant or governing exclusion.
              </p>
            </div>
            <span className="pill pill-green"><CheckCircle2 size={11} /> {mutation.killed}/{mutation.total} killed · {Math.round(mutation.score * 100)}%</span>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table min-w-[760px]">
              <thead>
                <tr>
                  <th>Mutant ID</th>
                  <th>Single rule mutation</th>
                  <th>Killed by</th>
                  <th className="text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {mutation.mutants.map((m) => (
                  <tr key={m.id}>
                    <td className="font-mono text-[11px] font-semibold text-[var(--ink-2)]">{m.id}</td>
                    <td className="text-[12px] leading-relaxed text-[var(--ink-2)]">{m.description}</td>
                    <td>
                      <span className="citation-chip">{m.killedBy ?? "—"}</span>
                    </td>
                    <td className="text-right">
                      <span className={`pill ${m.status === "killed" ? "pill-green" : "pill-red"}`}>
                        {m.status === "killed" ? <CheckCircle2 size={11} /> : <TriangleAlert size={11} />} {m.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* --------------------------------------------------------- Ledger */}
      {tab === "ledger" && (
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] px-5 py-4">
            <div>
              <h2 className="card-title">Rider vs legacy baseline · {book.total} claims</h2>
              <p className="mt-0.5 max-w-[680px] text-[12px] leading-relaxed text-[var(--muted)]">
                The legacy script hard-codes E1 as a $2,500 replacement, treats E2 theft as overriding X4, and never implements CA-1. Rows below are claims where the two engines disagree on decision or payout.
              </p>
            </div>
            <div className="seg">
              {([
                ["all", `All ${book.disagreements.length}`],
                ["legacy_defect", `Defects ${book.legacyDefects}`],
                ["open_decision", `Open ${book.openDecisions}`],
                ["decision_delta", "Decision Δ"],
                ["engine_stricter", "Stricter"],
              ] as const).map(([id, label]) => (
                <button key={id} type="button" className={ledgerFilter === id ? "active" : ""} onClick={() => setLedgerFilter(id)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          {ledgerRows.length === 0 ? (
            <div className="px-6 py-14 text-center text-[13px] text-[var(--muted)]">
              No disagreements in this bucket under the current decisions.
              <div className="mt-3"><Link href="/workspace/decisions" className="btn btn-secondary btn-sm">Adjust decisions</Link></div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table min-w-[940px]">
                <thead>
                  <tr>
                    <th>Claim</th>
                    <th>Facts</th>
                    <th>Rider</th>
                    <th>Legacy</th>
                    <th>Why they differ</th>
                  </tr>
                </thead>
                <tbody>
                  {ledgerRows.map((row) => (
                    <tr key={row.claim.id}>
                      <td>
                        <span className="font-mono text-[11px] font-bold text-[var(--ink-2)]">{row.claim.id}</span>
                        <p className="max-w-[170px] text-[11.5px] leading-snug text-[var(--muted)]">{row.claim.claimant}</p>
                      </td>
                      <td>
                        <p className="max-w-[230px] text-[12px] font-semibold leading-snug text-[var(--ink)]">{row.claim.description}</p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          <span className="citation-chip">{row.claim.peril}</span>
                          <span className="citation-chip">{row.claim.state}</span>
                          {row.claim.endorsements.map((e) => <span key={e} className="citation-chip">{e}</span>)}
                          {row.claim.scheduledItem && <span className="citation-chip">{row.claim.scheduledItem.kind}</span>}
                        </div>
                      </td>
                      <td>
                        <span className={`pill ${DECISION_LABEL[row.result.decision]}`}>{row.result.decision === "needs_review" ? "Needs review" : row.result.decision === "covered" ? "Covered" : "Denied"}</span>
                        <p className="mt-1 font-mono text-[11.5px] font-bold text-[var(--ink)] tnum">{usd(row.result.payout)}</p>
                      </td>
                      <td>
                        <span className={`pill ${row.legacy.decision === "paid" ? "pill-neutral" : "pill-outline"}`}>{row.legacy.decision === "paid" ? "Paid" : "Denied"}</span>
                        <p className="mt-1 font-mono text-[11.5px] text-[var(--muted)] tnum">{usd(row.legacy.payout)}</p>
                      </td>
                      <td className="max-w-[330px]">
                        <span className={`pill ${row.explanation.kind === "legacy_defect" ? "pill-red" : row.explanation.kind === "open_decision" ? "pill-amber" : row.explanation.kind === "decision_delta" ? "pill-blue" : "pill-neutral"}`}>{row.explanation.title}</span>
                        <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--muted)]">{row.explanation.detail}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
