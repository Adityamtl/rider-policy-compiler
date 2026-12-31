"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  ChevronDown,
  Gauge,
  Quote,
  Repeat,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { PageHeader } from "./PageHeader";
import { useWorkspace } from "./WorkspaceProvider";
import { AMBIGUITIES, BASE_RULES } from "@/core/bundle";
import { describePred, predToCode } from "@/core/predicates";
import { usd } from "@/core/money";
import type { Rule } from "@/core/types";

const STAGE_META: Record<Rule["stage"], { label: string; cls: string; bar: string; Icon: React.ComponentType<{ size?: number }> }> = {
  grant: { label: "Grant", cls: "pill-green", bar: "bg-[var(--green)]", Icon: ShieldCheck },
  exclude: { label: "Exclusion", cls: "pill-red", bar: "bg-rose-400", Icon: Ban },
  limit: { label: "Limit", cls: "pill-amber", bar: "bg-[var(--gold-2)]", Icon: Gauge },
  override: { label: "Override", cls: "pill-blue", bar: "bg-[var(--blue)]", Icon: Repeat },
};

const ORIGIN_META: Record<Rule["origin"], { label: string; cls: string }> = {
  base: { label: "Base form", cls: "pill-neutral" },
  endorsement: { label: "Endorsement", cls: "pill-blue" },
  state_amendment: { label: "State amendment", cls: "pill-amber" },
  decision: { label: "Human decision", cls: "pill-amber" },
};

const DECISION_RULE_INFO = new Map<string, { ambiguityId: string; ambiguityTitle: string; optionId: string; optionLabel: string }>();
for (const amb of AMBIGUITIES) {
  for (const opt of amb.options) {
    for (const rule of opt.resolutionRules) {
      DECISION_RULE_INFO.set(rule.id, { ambiguityId: amb.id, ambiguityTitle: amb.title, optionId: opt.id, optionLabel: opt.label });
    }
  }
}

const ALL_RULES: Rule[] = [...BASE_RULES, ...AMBIGUITIES.flatMap((a) => a.options.flatMap((o) => o.resolutionRules))];

function effectText(rule: Rule): string {
  if (rule.grant) {
    const limit = rule.grant.limit.kind === "fixed" ? usd(rule.grant.limit.amount) : "the scheduled item value";
    const neutral = rule.grant.neutralizes?.length ? ` Replaces exclusion ${rule.grant.neutralizes.join(", ")}.` : "";
    return `Grant ${rule.grant.label} with a limit of ${limit} and a ${usd(rule.grant.deductible)} deductible.${neutral}`;
  }
  if (rule.exclude) return `Exclude the loss under “${rule.exclude.label}”. An active exclusion defeats an otherwise active grant.`;
  if (rule.limit) return `Cap ${rule.limit.target === "all" ? "every active grant" : rule.limit.target} at ${usd(rule.limit.max)} (${rule.limit.label}) before the deductible is applied.`;
  if (rule.override) return `Neutralise ${rule.override.neutralizes.join(", ")}: ${rule.override.label}.`;
  return "";
}

const inputStages: ("all" | Rule["stage"])[] = ["all", "grant", "exclude", "limit", "override"];
const inputOrigins: ("all" | Rule["origin"])[] = ["all", "base", "endorsement", "state_amendment", "decision"];

export function RulesView() {
  const { decisions, records, composed } = useWorkspace();
  const [stage, setStage] = useState<"all" | Rule["stage"]>("all");
  const [origin, setOrigin] = useState<"all" | Rule["origin"]>("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  useEffect(() => {
    const hash = decodeURIComponent(window.location.hash.replace(/^#/, ""));
    if (hash && ALL_RULES.some((r) => r.id === hash)) {
      setExpanded(new Set([hash]));
      window.setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
    }
  }, []);

  const isArmed = (rule: Rule): boolean => {
    const info = DECISION_RULE_INFO.get(rule.id);
    if (!info) return true;
    return decisions[info.ambiguityId] === info.optionId;
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_RULES.filter((r) => {
      if (stage !== "all" && r.stage !== stage) return false;
      if (origin !== "all" && r.origin !== origin) return false;
      if (q) {
        const hay = `${r.id} ${r.title} ${r.sources.map((s) => `${s.docId} ${s.sectionId} ${s.quote}`).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [stage, origin, query]);

  const activeCount = composed.rules.length;
  const activeDecisionRules = composed.resolutionRules.length;
  const totalQuotes = ALL_RULES.reduce((n, r) => n + r.sources.length, 0);

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="page-wrap">
      <PageHeader
        eyebrow="Compiled artifact / Rulebook"
        title="Every clause, lowered into a rule you can read."
        description="Four rule stages share one semantics: grants activate coverage, exclusions defeat it, limits cap it, overrides neutralise exclusions. Decision-armed rules stay dormant until a named reviewer chooses that reading."
        actions={
          <>
            <span className="pill pill-green"><CheckCircle2 size={11} /> {totalQuotes} citations locked</span>
            <Link href="/workspace/counterexamples" className="btn btn-secondary">
              How rules are tested <ArrowRight size={14} />
            </Link>
          </>
        }
      />

      {/* summary strip */}
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card-flat flex items-center justify-between p-4">
          <div><p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Base bundle</p><p className="font-display mt-1 text-[30px] leading-none">{BASE_RULES.length}</p></div>
          <span className="text-[11px] text-[var(--muted)]">rules from wording</span>
        </div>
        <div className="card-flat flex items-center justify-between p-4">
          <div><p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Decision rules</p><p className="font-display mt-1 text-[30px] leading-none">{ALL_RULES.length - BASE_RULES.length}</p></div>
          <span className="text-[11px] text-[var(--muted)]">{activeDecisionRules} currently armed</span>
        </div>
        <div className="card-flat flex items-center justify-between p-4">
          <div><p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Active in this bundle</p><p className="font-display mt-1 text-[30px] leading-none text-[var(--green)]">{activeCount}</p></div>
          <span className="font-mono text-[10px] text-[var(--faint)]">v{composed.version.split("+")[0]}</span>
        </div>
        <div className="card-flat flex items-center justify-between p-4">
          <div><p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Selected readings</p><p className="font-display mt-1 text-[30px] leading-none">{composed.resolved.length}/{AMBIGUITIES.length}</p></div>
          <span className="text-[11px] text-[var(--muted)]">by Product Counsel</span>
        </div>
      </div>

      {/* filter bar */}
      <div className="card-flat mb-5 flex flex-col gap-3 p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="seg" role="tablist" aria-label="Filter by stage">
            {inputStages.map((s) => (
              <button key={s} type="button" className={stage === s ? "active" : ""} onClick={() => setStage(s)}>
                {s === "all" ? "All stages" : `${STAGE_META[s].label}s`}
              </button>
            ))}
          </div>
          <div className="seg hidden sm:inline-flex" role="tablist" aria-label="Filter by origin">
            {inputOrigins.map((o) => (
              <button key={o} type="button" className={origin === o ? "active" : ""} onClick={() => setOrigin(o)}>
                {o === "all" ? "Any origin" : ORIGIN_META[o].label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative flex-1 lg:w-[230px]">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--faint)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="input !pl-8"
              placeholder="Search rule, clause, quote…"
              aria-label="Search rules"
            />
          </div>
          <span className="shrink-0 text-[11.5px] font-semibold text-[var(--muted)]">{filtered.length} of {ALL_RULES.length}</span>
        </div>
      </div>

      {/* rules */}
      <div className="space-y-3">
        {filtered.map((rule) => {
          const stageMeta = STAGE_META[rule.stage];
          const originMeta = ORIGIN_META[rule.origin];
          const info = DECISION_RULE_INFO.get(rule.id);
          const armed = isArmed(rule);
          const open = expanded.has(rule.id);
          const choice = info ? decisions[info.ambiguityId] : undefined;
          const record = info ? records.find((r) => r.ambiguityId === info.ambiguityId) : undefined;
          const decisionPill = info
            ? armed
              ? { text: `Armed · ${info.optionLabel}`, cls: "pill-green" }
              : choice
                ? { text: `Not selected · ${info.optionLabel}`, cls: "pill-neutral" }
                : { text: "Awaiting human decision", cls: "pill-amber" }
            : null;

          return (
            <article key={rule.id} id={rule.id} className={`card overflow-hidden scroll-mt-6 transition-opacity ${armed ? "" : "opacity-[0.72]"}`}>
              <div className="flex flex-col gap-0">
                <div className="flex items-stretch">
                  <div className={`w-1.5 shrink-0 ${stageMeta.bar}`} aria-hidden />
                  <div className="min-w-0 flex-1">
                    {/* header */}
                    <div className="flex flex-col gap-3 px-5 pb-3 pt-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-[var(--ink-2)]">{rule.id}</span>
                          <span className={`pill ${stageMeta.cls}`}><stageMeta.Icon size={10} /> {stageMeta.label}</span>
                          <span className={`pill ${originMeta.cls}`}>{originMeta.label}</span>
                          {decisionPill && <span className={`pill ${decisionPill.cls}`}>{decisionPill.text}</span>}
                          {rule.tags?.map((t) => (
                            <span key={t} className="pill pill-outline font-mono">{t}</span>
                          ))}
                        </div>
                        <h2 className="font-display mt-2 text-[22px] font-medium leading-[1.15] tracking-[-0.015em] text-[var(--ink)]">{rule.title}</h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggle(rule.id)}
                        className="btn btn-ghost btn-sm shrink-0 self-start"
                        aria-expanded={open}
                        aria-controls={`${rule.id}-detail`}
                      >
                        {open ? "Hide proof" : "Proof & citations"} <ChevronDown size={13} className={`transition-transform ${open ? "rotate-180" : ""}`} />
                      </button>
                    </div>

                    {/* body */}
                    <div className="grid gap-3 px-5 pb-4 lg:grid-cols-[1.05fr_0.95fr]">
                      <div className="rounded-xl border border-[var(--line)] bg-white/[0.035] px-3.5 py-3">
                        <p className="text-[9.5px] font-extrabold uppercase tracking-[0.13em] text-[var(--faint)]">When</p>
                        <p className="mt-1 text-[12.5px] font-semibold leading-snug text-[var(--ink-2)]">{describePred(rule.when)}</p>
                      </div>
                      <div className="rounded-xl border border-[var(--line)] bg-[var(--card-2)] px-3.5 py-3">
                        <p className="text-[9.5px] font-extrabold uppercase tracking-[0.13em] text-[var(--faint)]">Then</p>
                        <p className="mt-1 text-[12.5px] font-semibold leading-snug text-[var(--ink-2)]">{effectText(rule)}</p>
                      </div>
                    </div>

                    {/* citations strip */}
                    <div className="flex flex-wrap items-center gap-1.5 px-5 pb-4">
                      <span className="mr-1 text-[9.5px] font-extrabold uppercase tracking-[0.13em] text-[var(--faint)]">Sources</span>
                      {[...new Set(rule.sources.map((s) => `${s.docId}/${s.sectionId}`))].map((key) => (
                        <span key={key} className="citation-chip">{key}</span>
                      ))}
                    </div>

                    {/* expanded proof */}
                    {open && (
                      <div id={`${rule.id}-detail`} className="animate-fade border-t border-[var(--line)] bg-[var(--card-2)] px-5 py-4">
                        <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
                          <div>
                            <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.13em] text-[var(--muted)]">Typed predicate</p>
                            <pre className="code-block whitespace-pre-wrap !text-[11px]">{`// ${rule.id}\nwhen(${predToCode(rule.when)})`}</pre>
                            {info && (
                              <div className="mt-3 rounded-xl border border-[var(--line)] bg-white/[0.035] p-3.5 text-[11.5px] leading-relaxed text-[var(--muted)]">
                                <p className="font-bold text-[var(--ink)]">Armed by human decision</p>
                                <p className="mt-1">{info.ambiguityTitle}</p>
                                <p className="mt-1.5">
                                  Option <span className="font-semibold text-[var(--ink-2)]">{info.optionLabel}</span> ·{" "}
                                  {choice === info.optionId ? "recorded" : choice ? "another option was recorded" : "no option recorded yet"}
                                </p>
                                {record?.rationale && <p className="mt-1.5 border-t border-[var(--line)] pt-1.5 italic">“{record.rationale}”</p>}
                                {!choice && (
                                  <Link href={`/workspace/decisions?focus=${info.ambiguityId}`} className="mt-2 inline-flex items-center gap-1 font-bold text-[var(--green)] hover:text-white/90">
                                    Review this decision <ArrowRight size={12} />
                                  </Link>
                                )}
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.13em] text-[var(--muted)]">Verbatim citations ({rule.sources.length})</p>
                            <div className="space-y-2">
                              {rule.sources.map((c, i) => (
                                <div key={`${c.sectionId}-${i}`} className="rounded-xl border border-[var(--line)] bg-white/[0.035] p-3">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="citation-chip">{c.docId} · {c.sectionId}</span>
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--green)]"><CheckCircle2 size={11} /> verbatim</span>
                                  </div>
                                  <p className="mt-1.5 flex gap-1.5 font-display text-[14px] italic leading-snug text-[var(--ink-2)]">
                                    <Quote size={12} className="mt-1 shrink-0 text-[var(--faint)]" />
                                    <span>“{c.quote}”</span>
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}

        {filtered.length === 0 && (
          <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
            <SlidersHorizontal size={22} className="text-[var(--faint)]" />
            <p className="font-display text-[22px] text-[var(--ink)]">No rules match that filter.</p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setStage("all"); setOrigin("all"); setQuery(""); }}>
              Clear filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
