"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, BookOpenCheck, FileText, Quote, ShieldCheck } from "lucide-react";
import { PageHeader } from "./PageHeader";
import { AMBIGUITIES, BASE_RULES } from "@/core/bundle";
import { ALL_SECTIONS, POLICY_DOCUMENTS } from "@/core/policy";
import type { DocId, PolicySection, Rule } from "@/core/types";

type Chunk = { text: string; mark: boolean };

function highlightChunks(text: string, quotes: string[]): Chunk[] {
  const ranges: [number, number][] = [];
  for (const q of [...new Set(quotes)].sort((a, b) => b.length - a.length)) {
    if (!q) continue;
    let from = 0;
    while (from <= text.length) {
      const idx = text.indexOf(q, from);
      if (idx < 0) break;
      ranges.push([idx, idx + q.length]);
      from = idx + Math.max(1, q.length);
    }
  }
  if (ranges.length === 0) return [{ text, mark: false }];
  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const merged: [number, number][] = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([r[0], r[1]]);
  }
  const chunks: Chunk[] = [];
  let cursor = 0;
  for (const [start, end] of merged) {
    if (start > cursor) chunks.push({ text: text.slice(cursor, start), mark: false });
    chunks.push({ text: text.slice(start, end), mark: true });
    cursor = end;
  }
  if (cursor < text.length) chunks.push({ text: text.slice(cursor), mark: false });
  return chunks;
}

function Highlighted({ text, quotes }: { text: string; quotes: string[] }) {
  return (
    <>
      {highlightChunks(text, quotes).map((c, i) =>
        c.mark ? (
          <mark key={i} className="rider-mark" title="Quoted verbatim by a compiled rule">
            {c.text}
          </mark>
        ) : (
          <span key={i}>{c.text}</span>
        ),
      )}
    </>
  );
}

const KIND_META: Record<PolicySection["kind"], { label: string; cls: string }> = {
  operative: { label: "Operative · compiled", cls: "pill-green" },
  definition: { label: "Definition", cls: "pill-blue" },
  procedural: { label: "Procedural", cls: "pill-neutral" },
  not_modeled: { label: "Not modeled · out of scope", cls: "pill-outline" },
};

const DOC_STATUS: Record<string, { label: string; cls: string }> = {
  base: { label: "Base form", cls: "pill-neutral" },
  endorsement: { label: "Endorsement", cls: "pill-blue" },
  state_amendment: { label: "State amendment", cls: "pill-amber" },
};

const ALL_RULES: Rule[] = [...BASE_RULES, ...AMBIGUITIES.flatMap((a) => a.options.flatMap((o) => o.resolutionRules))];

const REFS_BY_SECTION = (() => {
  const map = new Map<string, { rule: Rule; decisionId?: string }[]>();
  for (const rule of ALL_RULES) {
    const seen = new Set<string>();
    for (const c of rule.sources) {
      const key = `${c.docId}/${c.sectionId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const arr = map.get(key) ?? [];
      arr.push({ rule, decisionId: rule.decisionId });
      map.set(key, arr);
    }
  }
  return map;
})();

export function WordingView() {
  const [docId, setDocId] = useState<DocId>("HR-100");
  const [filter, setFilter] = useState<"all" | "operative" | "accounted">("all");
  const doc = POLICY_DOCUMENTS.find((d) => d.id === docId)!;
  const allSections = doc.sections;
  const sections = useMemo(
    () =>
      allSections.filter((s) => (filter === "all" ? true : filter === "operative" ? s.kind === "operative" : s.kind !== "operative")),
    [allSections, filter],
  );

  const operativeCount = allSections.filter((s) => s.kind === "operative").length;
  const totalOperative = ALL_SECTIONS.filter((s) => s.kind === "operative").length;
  const totalQuotes = ALL_RULES.reduce((n, r) => n + r.sources.length, 0);

  return (
    <div className="page-wrap">
      <PageHeader
        eyebrow="Source of truth / Wording"
        title="The wording, exactly as written."
        description={
          <>
            Five synthetic forms, {ALL_SECTIONS.length} sections. {totalOperative} operative sections compile to rules; the other {ALL_SECTIONS.length - totalOperative} carry an explicit disposition so nothing is silently ignored.{" "}
            <span className="font-semibold text-[var(--ink-2)]">Highlighted phrases are quoted verbatim by a compiled rule.</span>
          </>
        }
        actions={
          <>
            <span className="pill pill-green"><ShieldCheck size={11} /> {totalQuotes} verbatim quotes verified</span>
            <Link href="/workspace/rules" className="btn btn-secondary">
              Open rulebook <ArrowRight size={14} />
            </Link>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[270px_minmax(0,1fr)]">
        {/* Document index */}
        <aside className="space-y-2 lg:sticky lg:top-6 lg:self-start">
          <p className="eyebrow px-1 pb-1">Form library</p>
          {POLICY_DOCUMENTS.map((d) => {
            const active = d.id === docId;
            const op = d.sections.filter((s) => s.kind === "operative").length;
            const status = DOC_STATUS[d.status];
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setDocId(d.id);
                  setFilter("all");
                }}
                className={`w-full rounded-xl border px-3.5 py-3 text-left transition-all ${
                  active
                    ? "border-emerald-300/45 bg-emerald-300/[0.09] text-white shadow-[0_0_0_1px_rgba(52,211,153,.15),0_18px_40px_-24px_rgba(52,211,153,.4)]"
                    : "border-[var(--line)] bg-[var(--card)] hover:border-[var(--line-strong)] hover:bg-white/[0.06]"
                }`}
                aria-pressed={active}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono text-[10.5px] font-bold ${active ? "text-[#a8dfc3]" : "text-[var(--faint)]"}`}>{d.id}</span>
                  <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.08em] ${active ? "bg-white/10 text-white" : status.cls}`}>
                    {d.status === "state_amendment" ? "State" : status.label}
                  </span>
                </div>
                <p className={`mt-1.5 text-[13px] font-bold leading-snug ${active ? "text-[#fbf8f1]" : "text-[var(--ink)]"}`}>{d.title}</p>
                <p className={`mt-1 text-[10.5px] ${active ? "text-[#eae4d7]/55" : "text-[var(--muted)]"}`}>
                  {d.sections.length} sections · {op} operative
                </p>
              </button>
            );
          })}
          <div className="mt-4 rounded-xl border border-dashed border-[var(--line-strong)] bg-white/[0.03] p-3.5 text-[11px] leading-relaxed text-[var(--muted)]">
            <span className="mb-1 flex items-center gap-1.5 font-bold text-[var(--ink-2)]"><BookOpenCheck size={13} /> Accounting rule</span>
            Every operative section needs at least one rule that cites it. Every non-operative section needs a written disposition: definition, procedural, or out of scope.
          </div>
        </aside>

        {/* Document reader */}
        <section className="card overflow-hidden">
          <div className="border-b border-[var(--line)] bg-[linear-gradient(160deg,rgba(52,211,153,.09),rgba(255,255,255,.015))] px-5 py-5 sm:px-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="citation-chip">{doc.formNumber}</span>
                  <span className={`pill ${DOC_STATUS[doc.status].cls}`}>{DOC_STATUS[doc.status].label}</span>
                  <span className="font-mono text-[10.5px] text-[var(--faint)]">edition {doc.edition}</span>
                </div>
                <h2 className="font-display mt-2.5 text-[30px] font-medium leading-none tracking-[-0.02em] text-[var(--ink)]">{doc.title}</h2>
                <p className="mt-1.5 text-[12.5px] text-[var(--muted)]">{doc.subtitle}</p>
              </div>
              <div className="flex shrink-0 gap-4 sm:text-right">
                <div>
                  <p className="font-display text-[26px] leading-none text-[var(--ink)]">{allSections.length}</p>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--muted)]">Sections</p>
                </div>
                <div>
                  <p className="font-display text-[26px] leading-none text-[var(--green)]">{operativeCount}</p>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--muted)]">Operative</p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-3 sm:px-7">
            <div className="seg" role="tablist" aria-label="Filter sections">
              {[
                { id: "all" as const, label: `All ${allSections.length}` },
                { id: "operative" as const, label: `Operative ${operativeCount}` },
                { id: "accounted" as const, label: `Accounted ${allSections.length - operativeCount}` },
              ].map((f) => (
                <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} className={filter === f.id ? "active" : ""} onClick={() => setFilter(f.id)}>
                  {f.label}
                </button>
              ))}
            </div>
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-[var(--muted)]">
              <span className="inline-block h-2.5 w-5 rounded-sm bg-[rgba(217,164,65,.34)]" /> cited verbatim by a compiled rule
            </span>
          </div>

          <div className="divide-y divide-[var(--line)]">
            {sections.map((s) => {
              const meta = KIND_META[s.kind];
              const refs = REFS_BY_SECTION.get(`${s.docId}/${s.id}`) ?? [];
              const quotes = refs.flatMap((r) => r.rule.sources.filter((c) => c.docId === s.docId && c.sectionId === s.id).map((c) => c.quote));
              return (
                <article key={s.id} className="grid gap-4 px-5 py-6 sm:px-7 md:grid-cols-[86px_minmax(0,1fr)]">
                  <div>
                    <span className="inline-flex items-center rounded-md border border-[var(--line)] bg-[var(--paper)] px-2 py-1 font-mono text-[10px] font-bold text-[var(--ink-2)]">{s.ord}</span>
                    <p className="mt-1.5 hidden font-mono text-[9.5px] text-[var(--faint)] md:block">{s.id}</p>
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-[14px] font-extrabold tracking-[-0.005em] text-[var(--ink)]">{s.heading}</h3>
                      <span className={`pill ${meta.cls}`}>{meta.label}</span>
                    </div>
                    <p className="mt-2.5 max-w-[760px] font-display text-[16.5px] leading-[1.62] text-[var(--ink-2)]">
                      <Highlighted text={s.text} quotes={quotes} />
                    </p>

                    {refs.length > 0 && (
                      <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                        <span className="mr-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-[var(--faint)]">Compiled into</span>
                        {refs.map(({ rule, decisionId }) => (
                          <Link
                            key={rule.id}
                            href={`/workspace/rules#${rule.id}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-white/[0.035] px-2 py-1 font-mono text-[10.5px] font-semibold text-[var(--ink-2)] transition-colors hover:border-[var(--green-2)] hover:text-[var(--green)]"
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${rule.origin === "decision" ? "bg-[var(--gold-2)]" : rule.stage === "grant" ? "bg-[var(--green)]" : rule.stage === "exclude" ? "bg-rose-400" : "bg-[var(--blue)]"}`} />
                            {rule.id}
                            {decisionId && <span className="rounded bg-[var(--gold-bg)] px-1 text-[9px] font-bold text-amber-300">decision</span>}
                          </Link>
                        ))}
                      </div>
                    )}

                    {s.dispositionNote && (
                      <div className="mt-3.5 flex items-start gap-2 rounded-lg border border-[var(--line)] bg-[var(--card-2)] px-3 py-2 text-[11.5px] leading-relaxed text-[var(--muted)]">
                        <Quote size={12} className="mt-0.5 shrink-0 text-[var(--faint)]" />
                        <span><span className="font-bold text-[var(--ink-2)]">Disposition:</span> {s.dispositionNote}</span>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] bg-[var(--card-2)] px-5 py-3.5 text-[11.5px] text-[var(--muted)] sm:px-7">
            <span className="inline-flex items-center gap-1.5"><FileText size={13} /> Harbor wording is synthetic and authored for this hackathon build.</span>
            <Link href="/workspace/rules" className="inline-flex items-center gap-1 font-bold text-[var(--green)] hover:text-white/90">
              See how these sections compile <ArrowRight size={13} />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
