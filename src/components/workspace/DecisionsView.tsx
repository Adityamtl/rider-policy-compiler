"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  CircleAlert,
  FileSignature,
  Gavel,
  Info,
  LockKeyhole,
  Quote,
  RotateCcw,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { PageHeader } from "./PageHeader";
import { useWorkspace } from "./WorkspaceProvider";
import { BASE_BUNDLE } from "@/core/bundle";
import { analyzeBook, optionImpacts, type OptionImpact } from "@/core/analyze";
import { usd } from "@/core/money";
import type { Ambiguity, DecisionRecord } from "@/core/types";

const SUGGESTED_RATIONALE: Record<string, string> = {
  "amb-business-limit:replace":
    "E1's $2,500 limit is specific to Business Property under this endorsement and supersedes the $500 special limit in Coverage C. Reading it as a replacement keeps the endorsement's stated maximum as the true ceiling.",
  "amb-business-limit:stack":
    "E1 increases the Business Property limit by $2,500 rather than replacing the base $500 special limit, so the insured has $3,000 of total Business Property coverage before the Coverage C deductible.",
  "amb-vehicle-theft:e2_controls":
    "E2's specific grant of worldwide theft coverage for Scheduled Items conflicts with the general unattended-vehicle exclusion in X4. The specific endorsement controls and pays the scheduled value less the $100 E2 deductible.",
  "amb-vehicle-theft:exclusion_controls":
    "E2 expressly remains subject to the Base Form exclusions except where inconsistent, and it does not expressly override X4. The unattended-vehicle exclusion therefore bars theft of Scheduled Items from a vehicle.",
};

function formatWhen(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  }) + " UTC";
}

interface AmbData {
  baseBook: ReturnType<typeof analyzeBook>;
  impacts: OptionImpact[];
  atStakeCount: number;
  atStakeAmount: number;
}

export function DecisionsView() {
  const { decisions, records, composed, recordDecision, clearDecision, openCount, decisionCount } = useWorkspace();
  const [focus, setFocus] = useState<string | null>(null);
  const [editing, setEditing] = useState<Record<string, boolean>>({});
  const cards = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const f = params.get("focus");
    if (f) {
      setFocus(f);
      window.setTimeout(() => cards.current[f]?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    }
  }, []);

  const dataByAmb = useMemo(() => {
    const out: Record<string, AmbData> = {};
    for (const amb of BASE_BUNDLE.ambiguities) {
      const without: Record<string, string> = { ...decisions };
      delete without[amb.id];
      const baseBook = analyzeBook(without);
      const impacts = optionImpacts(amb.id, without);
      const atStake = baseBook.rows.filter((r) => r.result.ambiguity?.id === amb.id);
      out[amb.id] = {
        baseBook,
        impacts,
        atStakeCount: atStake.length,
        atStakeAmount: atStake.reduce((s, r) => s + r.claim.amount, 0),
      };
    }
    return out;
  }, [decisions]);

  return (
    <div className="page-wrap">
      <PageHeader
        eyebrow="Human in the loop / Decision register"
        title="The questions Rider refuses to guess."
        description="Each contested wording is pre-compiled into bounded readings. Until Product Counsel records one, claims matching the trigger are routed to review and pay $0. A recorded decision arms its resolution rules, changes the bundle version, and changes the certificate digest."
        actions={
          <>
            <Link href="/workspace/certificate" className="btn btn-secondary">
              <Award size={15} /> Certificate
            </Link>
            <Link href="/workspace/simulator?preset=vehicle-theft" className="btn btn-primary">
              Test the witness claim <ArrowRight size={14} />
            </Link>
          </>
        }
      />

      {/* status bar */}
      <div className="card-flat mb-6 flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="flex items-center gap-2">
            <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${openCount > 0 ? "bg-[var(--gold-bg)] text-amber-300" : "bg-[var(--mint)] text-emerald-300"}`}>
              <Gavel size={15} />
            </span>
            <div className="leading-tight">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Decision state</p>
              <p className="text-[12.5px] font-bold text-[var(--ink)]">{openCount} open · {decisionCount} recorded</p>
            </div>
          </div>
          <div className="hidden h-8 w-px bg-[var(--line)] sm:block" />
          <div className="leading-tight">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Composed bundle</p>
            <p className="max-w-[520px] break-all font-mono text-[11px] font-semibold text-[var(--ink-2)]">v{composed.version}</p>
          </div>
        </div>
        <span className="pill pill-outline w-fit"><LockKeyhole size={11} /> Demo records persist in this browser</span>
      </div>

      <div className="space-y-6">
        {BASE_BUNDLE.ambiguities.map((amb, index) => (
          <AmbiguityCard
            key={amb.id}
            amb={amb}
            index={index}
            data={dataByAmb[amb.id]}
            choice={decisions[amb.id]}
            record={records.find((r) => r.ambiguityId === amb.id)}
            focused={focus === amb.id}
            editing={Boolean(editing[amb.id]) || !decisions[amb.id]}
            onEdit={() => setEditing((prev) => ({ ...prev, [amb.id]: true }))}
            onCancelEdit={() => setEditing((prev) => ({ ...prev, [amb.id]: false }))}
            onRecord={(optionId, rationale, decidedBy) => {
              recordDecision(amb.id, optionId, rationale, decidedBy);
              setEditing((prev) => ({ ...prev, [amb.id]: false }));
            }}
            onClear={() => {
              clearDecision(amb.id);
              setEditing((prev) => ({ ...prev, [amb.id]: true }));
            }}
            registerRef={(el) => {
              cards.current[amb.id] = el;
            }}
          />
        ))}
      </div>

      {/* all resolved banner */}
      {openCount === 0 && (
        <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-[var(--mint-line)] bg-[var(--mint)]/60 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-300" />
            <div>
              <p className="font-display text-[21px] font-medium leading-tight text-[var(--ink)]">Every contested wording now has a recorded reading.</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--muted)]">
                The composed bundle arms {composed.resolutionRules.length} resolution rules. The 120-claim book re-priced to {usd(analyzeBook(decisions).enginePaid)} with {analyzeBook(decisions).counts.needs_review} claims left in review.
              </p>
            </div>
          </div>
          <Link href="/workspace/certificate" className="btn btn-primary shrink-0">
            Open the certificate <ArrowRight size={14} />
          </Link>
        </div>
      )}

      <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-[var(--line)] bg-white/[0.03] px-4 py-3 text-[11.5px] leading-relaxed text-[var(--muted)]">
        <Info size={14} className="mt-0.5 shrink-0 text-[var(--faint)]" />
        <p>
          A decision is an interpretation of <em>this synthetic demo wording</em>, not legal advice or a coverage opinion. In production, decision records are written to durable storage (libSQL/Turso) with reviewer identity and timestamp, and every certificate carries the decision digest.
        </p>
      </div>
    </div>
  );
}

function AmbiguityCard({
  amb,
  index,
  data,
  choice,
  record,
  focused,
  editing,
  onEdit,
  onCancelEdit,
  onRecord,
  onClear,
  registerRef,
}: {
  amb: Ambiguity;
  index: number;
  data: AmbData;
  choice?: string;
  record?: DecisionRecord;
  focused: boolean;
  editing: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onRecord: (optionId: string, rationale: string, decidedBy: string) => void;
  onClear: () => void;
  registerRef: (el: HTMLElement | null) => void;
}) {
  const [selected, setSelected] = useState<string>(choice ?? "");
  const [rationale, setRationale] = useState(record?.rationale ?? "");
  const [decidedBy, setDecidedBy] = useState(record?.decidedBy ?? "Maya Okafor · Product Counsel");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editing) {
      setSelected(choice ?? "");
      setRationale(record?.rationale ?? "");
      if (record?.decidedBy) setDecidedBy(record.decidedBy);
      setError("");
    }
  }, [editing, choice, record]);

  const selectedImpact = data.impacts.find((i) => i.optionId === selected);
  const resolvedOption = choice ? amb.options.find((o) => o.id === choice) : undefined;
  const resolvedRules = resolvedOption?.resolutionRules ?? [];
  const isResolved = Boolean(choice) && !editing;

  const choose = (optionId: string) => {
    setSelected(optionId);
    setError("");
    if (!rationale.trim() || Object.values(SUGGESTED_RATIONALE).includes(rationale.trim())) {
      setRationale(SUGGESTED_RATIONALE[`${amb.id}:${optionId}`] ?? "");
    }
  };

  const submit = () => {
    if (!selected) {
      setError("Choose one of the readings first.");
      return;
    }
    if (rationale.trim().length < 20) {
      setError("Write at least 20 characters explaining why this reading is the right one.");
      return;
    }
    onRecord(selected, rationale.trim(), decidedBy.trim() || "Named reviewer");
  };

  return (
    <article
      ref={registerRef}
      id={amb.id}
      className={`card scroll-mt-6 overflow-hidden transition-shadow ${focused ? "ring-2 ring-[var(--green-2)] ring-offset-2 ring-offset-[var(--paper)]" : ""}`}
    >
      {/* top strip */}
      <div className="flex flex-col gap-3 border-b border-[var(--line)] bg-[linear-gradient(155deg,rgba(52,211,153,.09),rgba(255,255,255,.015))] px-5 py-5 sm:px-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md border border-emerald-300/25 bg-emerald-300/15 font-mono text-[10.5px] font-bold text-emerald-200">{index + 1}</span>
          {isResolved ? (
            <span className="pill pill-green"><CheckCircle2 size={11} /> Reading recorded · {resolvedOption?.label}</span>
          ) : (
            <span className="pill pill-amber"><CircleAlert size={11} /> Decision required</span>
          )}
          <span className="font-mono text-[10.5px] text-[var(--faint)]">{amb.id}</span>
          <span className="ml-auto text-[11px] font-semibold text-[var(--muted)]">{data.atStakeCount} claims at stake · {usd(data.atStakeAmount)} claimed</span>
        </div>
        <h2 className="font-display max-w-[820px] text-[27px] font-medium leading-[1.12] tracking-[-0.02em] text-[var(--ink)] sm:text-[31px]">{amb.title}</h2>
        <p className="max-w-[820px] text-[13.5px] leading-relaxed text-[var(--ink-2)]">{amb.question}</p>
      </div>

      <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Left: clauses + options/form */}
        <div className="border-b border-[var(--line)] p-5 sm:p-7 lg:border-b-0 lg:border-r">
          {/* clauses */}
          <p className="eyebrow mb-3">Clauses in tension</p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {amb.clauses.map((c, i) => (
              <div key={`${c.sectionId}-${i}`} className="rounded-xl border border-[var(--line)] bg-white/[0.035] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="citation-chip">{c.docId} · {c.sectionId}</span>
                  <Quote size={12} className="text-[var(--faint)]" />
                </div>
                <p className="mt-2 font-display text-[14.5px] italic leading-[1.5] text-[var(--ink-2)]">“{c.quote}”</p>
              </div>
            ))}
          </div>

          {/* why it matters */}
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[var(--gold-line)] bg-[var(--gold-bg)]/70 px-4 py-3">
            <Scale size={15} className="mt-0.5 shrink-0 text-amber-300" />
            <p className="text-[12.5px] leading-relaxed text-amber-200/85"><span className="font-bold">Why it matters:</span> {amb.whyItMatters}</p>
          </div>

          {/* resolved view */}
          {isResolved ? (
            <div className="mt-6 animate-fade">
              <div className="flex items-center justify-between gap-3">
                <p className="eyebrow">Recorded decision</p>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={onEdit} className="btn btn-ghost btn-sm"><FileSignature size={13} /> Change reading</button>
                  <button type="button" onClick={onClear} className="btn btn-ghost btn-sm text-[var(--red)]"><RotateCcw size={13} /> Reopen question</button>
                </div>
              </div>
              <div className="mt-3 rounded-2xl border border-[var(--mint-line)] bg-[var(--mint)]/45 p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="pill pill-green"><ShieldCheck size={11} /> {resolvedOption?.label}</span>
                  <span className="text-[12px] font-bold text-[var(--ink)]">{resolvedOption?.summary}</span>
                </div>
                <p className="mt-3 text-[13px] leading-relaxed text-[var(--ink-2)]">{resolvedOption?.detail}</p>
                <div className="mt-4 rounded-xl border border-[var(--mint-line)] bg-white/[0.035] p-3.5">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Rationale on record</p>
                  <p className="mt-1.5 font-display text-[16px] italic leading-[1.5] text-[var(--ink)]">“{record?.rationale ?? "No rationale recorded."}”</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--line)] pt-2.5 text-[11px] text-[var(--muted)]">
                    <span className="font-bold text-[var(--ink-2)]">{record?.decidedBy ?? "Reviewer"}</span>
                    <span>{record?.decidedAt ? formatWhen(record.decidedAt) : ""}</span>
                    <span className="font-mono text-[10px]">against v{record?.bundleVersion ?? BASE_BUNDLE.version}</span>
                  </div>
                </div>
                <div className="mt-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Rules now armed in the bundle</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {resolvedRules.map((r) => (
                      <Link key={r.id} href={`/workspace/rules#${r.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--mint-line)] bg-white/[0.035] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[var(--ink-2)] hover:border-[var(--green-2)]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--green)]" /> {r.id} <ArrowRight size={11} />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* editable/decision form */
            <div className="mt-6">
              <p className="eyebrow mb-3">{choice ? "Change the recorded reading" : "Choose a reading"}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {amb.options.map((opt) => {
                  const active = selected === opt.id;
                  const imp = data.impacts.find((i) => i.optionId === opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => choose(opt.id)}
                      aria-pressed={active}
                      className={`group rounded-2xl border-2 p-4 text-left transition-all ${
                        active
                          ? "border-[var(--green)] bg-[var(--mint)]/45 shadow-[0_1px_0_rgba(19,32,25,.03),0_18px_36px_-28px_rgba(14,42,33,.5)]"
                          : "border-[var(--line)] bg-white/[0.035] hover:border-[var(--line-strong)]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-extrabold text-[var(--ink)]">{opt.label}</span>
                        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${active ? "border-[var(--green)] bg-[var(--green)] text-white" : "border-[var(--line-strong)] bg-transparent text-transparent"}`}>
                          <CheckCircle2 size={11} />
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] font-semibold leading-snug text-[var(--ink-2)]">{opt.summary}</p>
                      <p className="mt-2 text-[11.5px] leading-relaxed text-[var(--muted)]">{opt.detail}</p>
                      {imp && (
                        <div className="mt-3 flex items-end justify-between gap-2 border-t border-[var(--line)] pt-2.5">
                          <div>
                            <p className="font-display text-[25px] font-medium leading-none tracking-[-0.02em] text-[var(--ink)] tnum">{usd(imp.paid)}</p>
                            <p className="mt-1 text-[10.5px] text-[var(--muted)]">book payout if this reading wins</p>
                          </div>
                          <span className="rounded-md bg-[var(--paper)] px-2 py-1 text-right font-mono text-[10px] leading-tight text-[var(--ink-2)]">
                            {imp.claimsAffected} claim{imp.claimsAffected === 1 ? "" : "s"} flip
                            <br />
                            <span className={imp.deltaVsOpen >= 0 ? "text-[var(--green)]" : "text-[var(--red)]"}>{imp.deltaVsOpen >= 0 ? "+" : "−"}{usd(Math.abs(imp.deltaVsOpen))}</span>
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* rationale */}
              <div className="mt-5 rounded-2xl border border-[var(--line)] bg-[var(--card-2)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor={`rationale-${amb.id}`} className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-[var(--ink-2)]">
                    Rationale for the record
                  </label>
                  {selected && (
                    <button
                      type="button"
                      className="text-[11px] font-bold text-[var(--green)] hover:text-white/90"
                      onClick={() => setRationale(SUGGESTED_RATIONALE[`${amb.id}:${selected}`] ?? "")}
                    >
                      Use suggested wording
                    </button>
                  )}
                </div>
                <textarea
                  id={`rationale-${amb.id}`}
                  className="textarea mt-2"
                  value={rationale}
                  onChange={(e) => setRationale(e.target.value)}
                  placeholder="Explain the reading in plain language. This text is stored with the decision, shown on the certificate, and hashed into the decision digest."
                  rows={4}
                />
                <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                  <div>
                    <label htmlFor={`by-${amb.id}`} className="field-label">Decided by</label>
                    <input id={`by-${amb.id}`} className="input" value={decidedBy} onChange={(e) => setDecidedBy(e.target.value)} maxLength={80} />
                  </div>
                  <div className="flex items-center gap-2">
                    {choice && (
                      <button type="button" className="btn btn-ghost" onClick={onCancelEdit}>Cancel</button>
                    )}
                    <button type="button" className="btn btn-primary" onClick={submit}>
                      <Gavel size={15} /> {choice ? "Update decision" : "Record decision & arm rules"}
                    </button>
                  </div>
                </div>
                {error && <p className="mt-2 text-[12px] font-semibold text-[var(--red)]">{error}</p>}
                <p className="mt-2.5 text-[11px] leading-relaxed text-[var(--muted)]">
                  Recording this reading adds {amb.options.find((o) => o.id === selected)?.resolutionRules.length ?? "its"} resolution rule(s) to the composed bundle and updates the certificate hash. You can reopen or replace the decision at any time.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right: live impact panel */}
        <aside className="bg-[var(--card-2)] p-5 sm:p-6">
          <p className="eyebrow">Live impact on the book</p>
          <p className="mt-2 text-[12px] leading-relaxed text-[var(--muted)]">
            Same 120 claims, current decisions on every other question, one reading varied at a time.
          </p>

          <div className="mt-4 rounded-2xl border border-[var(--line)] bg-white/[0.035] p-4">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">If this stays open</p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <p className="font-display text-[30px] font-medium leading-none tracking-[-0.02em] text-[var(--ink)] tnum">{usd(data.baseBook.enginePaid)}</p>
              <span className="text-[11px] font-semibold text-[var(--muted)]">book payout</span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-[var(--paper)] px-2 py-2">
                <p className="font-mono text-[14px] font-bold text-emerald-300">{data.baseBook.counts.covered}</p>
                <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">Covered</p>
              </div>
              <div className="rounded-lg bg-[var(--paper)] px-2 py-2">
                <p className="font-mono text-[14px] font-bold text-[var(--ink-2)]">{data.baseBook.counts.denied}</p>
                <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">Denied</p>
              </div>
              <div className="rounded-lg bg-[var(--gold-bg)] px-2 py-2">
                <p className="font-mono text-[14px] font-bold text-amber-300">{data.baseBook.counts.needs_review}</p>
                <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-amber-300">Review</p>
              </div>
            </div>
            <p className="mt-2.5 text-[11px] leading-snug text-[var(--muted)]">
              {data.atStakeCount} claim{data.atStakeCount === 1 ? "" : "s"} ({usd(data.atStakeAmount)} claimed) match this trigger and currently pay $0.
            </p>
          </div>

          <div className="mt-3 space-y-2">
            {amb.options.map((opt) => {
              const imp = data.impacts.find((i) => i.optionId === opt.id);
              if (!imp) return null;
              return (
                <div key={opt.id} className="rounded-xl border border-[var(--line)] bg-white/[0.035] px-3.5 py-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-[var(--muted)]">{opt.label}</p>
                  <div className="mt-1 flex items-baseline justify-between gap-2">
                    <span className="font-display text-[22px] font-medium leading-none tracking-[-0.02em] text-[var(--ink)] tnum">{usd(imp.paid)}</span>
                    <span className={`font-mono text-[10.5px] font-bold ${imp.deltaVsOpen >= 0 ? "text-[var(--green)]" : "text-[var(--red)]"}`}>{imp.deltaVsOpen >= 0 ? "+" : "−"}{usd(Math.abs(imp.deltaVsOpen))} vs open</span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-snug text-[var(--muted)]">
                    {imp.claimsAffected} claim{imp.claimsAffected === 1 ? "" : "s"} change outcome · {imp.covered} covered, {imp.denied} denied, {imp.needsReview} still in review
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-3 rounded-xl border border-dashed border-[var(--line-strong)] p-3.5 text-[11px] leading-relaxed text-[var(--muted)]">
            <span className="mb-1 block font-bold text-[var(--ink-2)]">Precedent scope</span>
            {amb.precedentScope}
          </div>

          {selectedImpact && (
            <div className="mt-3 rounded-xl border border-emerald-300/20 bg-emerald-300/[0.08] p-3.5 text-[11.5px] leading-relaxed text-slate-300">
              <span className="block text-[9.5px] font-bold uppercase tracking-[0.13em] text-emerald-300">Selected reading</span>
              <span className="mt-1 block font-bold text-white">{amb.options.find((o) => o.id === selected)?.label}</span>
              Would pay <span className="font-mono font-bold text-amber-300">{usd(selectedImpact.paid)}</span> across the book ({selectedImpact.deltaVsOpen >= 0 ? "+" : "−"}{usd(Math.abs(selectedImpact.deltaVsOpen))} vs leaving the question open).
            </div>
          )}
        </aside>
      </div>
    </article>
  );
}
