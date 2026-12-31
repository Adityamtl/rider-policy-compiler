"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Award,
  Braces,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Database,
  FileCheck2,
  FileText,
  GitBranch,
  History,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import replayJson from "@/agents/replay.json";
import { PageHeader } from "./PageHeader";
import { AGENTS, agentMeta, type AdversaryArtifact, type AgentId, type AgentSource, type CompileEvent, type CompilerArtifact, type LibrarianArtifact, type ReaderArtifact, type ScribeArtifact, type VerifierArtifact } from "@/agents/types";
import type { RunSummary } from "@/agents/types";
import { usd } from "@/core/money";

const AGENT_ICONS: Record<AgentId, React.ComponentType<{ size?: number }>> = {
  reader: FileText,
  librarian: GitBranch,
  compiler: Braces,
  adversary: ShieldAlert,
  verifier: ShieldCheck,
  scribe: FileCheck2,
};

const AGENT_ACCENTS: Record<AgentId, { bg: string; fg: string }> = {
  reader: { bg: "rgba(52,211,153,.14)", fg: "#6ee7b7" },
  librarian: { bg: "rgba(34,211,238,.14)", fg: "#67e8f9" },
  compiler: { bg: "rgba(167,139,250,.14)", fg: "#c4b5fd" },
  adversary: { bg: "rgba(251,191,36,.14)", fg: "#fcd34d" },
  verifier: { bg: "rgba(52,211,153,.14)", fg: "#6ee7b7" },
  scribe: { bg: "rgba(148,163,184,.14)", fg: "#cbd5e1" },
};

type StageStatus = "idle" | "running" | "done" | "error";

interface ReplayShape {
  recordedAt: string;
  provider: string;
  model: string;
  status: "passed" | "failed";
  durationMs: number;
  productVersion: string;
  memo: string;
  caveats: string[];
  gates: { id: string; label: string; kind: string; passed: boolean; detail: string; metric?: { value: number; total: number; unit: string } }[];
  stages: { stage: AgentId; summary: string; detail?: string; durationMs: number; model?: string; artifact: unknown }[];
}

const replay = replayJson as unknown as ReplayShape;

interface StageState {
  status: StageStatus;
  summary?: string;
  detail?: string;
  durationMs?: number;
  model?: string;
  artifact?: unknown;
}

function initialStages(): Record<AgentId, StageState> {
  const out = {} as Record<AgentId, StageState>;
  for (const agent of AGENTS) {
    const rec = replay.stages.find((s) => s.stage === agent.id);
    out[agent.id] = rec
      ? { status: "done", summary: rec.summary, detail: rec.detail, durationMs: rec.durationMs, model: rec.model, artifact: rec.artifact }
      : { status: "idle" };
  }
  return out;
}

/**
 * Format a timestamp deterministically in UTC. The compile view is server-rendered,
 * so using the browser's local timezone here would produce a React hydration mismatch
 * (server in UTC vs. viewer's timezone).
 */
function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" })} UTC`;
}

function sourceLabel(source: AgentSource): string {
  return source === "live" ? "Live · Groq" : source === "replay" ? "Recorded replay" : "Deterministic";
}

const DECISION_STYLE: Record<string, string> = {
  covered: "pill-green",
  denied: "pill-red",
  needs_review: "pill-amber",
};

export function CompileView() {
  const [stages, setStages] = useState<Record<AgentId, StageState>>(() => initialStages());
  const [source, setSource] = useState<AgentSource>("replay");
  const [model, setModel] = useState<string>(replay.model);
  const [provider, setProvider] = useState<string>(replay.provider);
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(true);
  const [reference, setReference] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [elapsedMs, setElapsedMs] = useState<number>(replay.durationMs);
  const [gates, setGates] = useState<ReplayShape["gates"]>(replay.gates);
  const [memo, setMemo] = useState<string>(replay.memo);
  const [caveats, setCaveats] = useState<string[]>(replay.caveats);
  const [health, setHealth] = useState<{ configured: boolean; model: string | null; fastModel: string | null; provider: string | null; storage: string } | null>(null);
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [runsLoaded, setRunsLoaded] = useState(false);
  const [expandedArtifacts, setExpandedArtifacts] = useState<Record<string, boolean>>({});
  const abortRef = useRef<AbortController | null>(null);

  const loadRuns = useCallback(async () => {
    try {
      const res = await fetch("/api/runs", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { runs: RunSummary[]; storage?: { mode: string } };
        setRuns(data.runs ?? []);
      }
    } catch {
      // Non-critical: history is illustrative.
    } finally {
      setRunsLoaded(true);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/health", { cache: "no-store" });
        if (!res.ok) throw new Error("health failed");
        const data = (await res.json()) as { llm: { configured: boolean; model: string | null; fastModel: string | null; provider: string | null }; storage: { mode: string } };
        if (!cancelled) setHealth({ ...data.llm, storage: data.storage.mode });
      } catch {
        if (!cancelled) setHealth({ configured: false, model: null, fastModel: null, provider: null, storage: "memory" });
      }
    })();
    loadRuns();
    return () => {
      cancelled = true;
    };
  }, [loadRuns]);

  const handleEvent = useCallback(
    (ev: CompileEvent) => {
      if (ev.type === "run_start") {
        setSource(ev.source);
        setModel(ev.model ?? replay.model);
        setError(null);
        setReference(false);
        setCompleted(false);
      } else if (ev.type === "stage_start" && ev.stage) {
        setStages((prev) => ({ ...prev, [ev.stage!]: { status: "running", model: ev.model } }));
      } else if (ev.type === "stage_done" && ev.stage) {
        setStages((prev) => ({
          ...prev,
          [ev.stage!]: { status: "done", summary: ev.summary, detail: ev.detail, durationMs: ev.durationMs, model: ev.model, artifact: ev.artifact },
        }));
        if (ev.stage === "verifier" && ev.artifact) {
          const artifact = ev.artifact as VerifierArtifact;
          setGates(artifact.gates);
        }
        if (ev.stage === "scribe" && ev.artifact) {
          const artifact = ev.artifact as ScribeArtifact;
          setMemo(artifact.memo);
          setCaveats(artifact.caveats ?? []);
        }
      } else if (ev.type === "run_done") {
        setRunning(false);
        setCompleted(true);
        setElapsedMs(ev.durationMs ?? 0);
        window.setTimeout(loadRuns, 600);
      } else if (ev.type === "run_error") {
        setRunning(false);
        setError(ev.error ?? "Compile run failed");
        if (ev.stage) {
          setStages((prev) => ({ ...prev, [ev.stage!]: { ...prev[ev.stage!], status: "error" } }));
        }
      }
    },
    [loadRuns],
  );

  const runCompile = useCallback(
    async (mode: "auto" | "replay") => {
      if (running) return;
      const controller = new AbortController();
      abortRef.current = controller;
      setRunning(true);
      setError(null);
      setCompleted(false);
      setReference(false);
      setElapsedMs(0);
      setGates([]);
      setMemo("");
      setCaveats([]);
      const idle = {} as Record<AgentId, StageState>;
      for (const a of AGENTS) idle[a.id] = { status: "idle" };
      setStages(idle);
      setSource(mode === "replay" ? "replay" : health?.configured ? "live" : "replay");
      try {
        const res = await fetch("/api/compile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode }),
          signal: controller.signal,
        });
        if (!res.ok || !res.body) {
          let message = `Compile request failed (${res.status})`;
          try {
            const j = (await res.json()) as { error?: string };
            if (j.error) message = j.error;
          } catch {
            // ignore
          }
          throw new Error(message);
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let idx: number;
          while ((idx = buffer.indexOf("\n")) >= 0) {
            const line = buffer.slice(0, idx).trim();
            buffer = buffer.slice(idx + 1);
            if (!line) continue;
            try {
              handleEvent(JSON.parse(line) as CompileEvent);
            } catch {
              // skip malformed line
            }
          }
        }
        if (buffer.trim()) {
          try {
            handleEvent(JSON.parse(buffer.trim()) as CompileEvent);
          } catch {
            // ignore trailing partial line
          }
        }
        setRunning(false);
        window.setTimeout(loadRuns, 700);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          setError("Run stopped before completion. The previous verified artifacts are unchanged.");
        } else {
          setError(err instanceof Error ? err.message : "Compile run failed");
        }
        setRunning(false);
        window.setTimeout(loadRuns, 500);
      } finally {
        abortRef.current = null;
      }
    },
    [handleEvent, health?.configured, loadRuns, running],
  );

  const stop = () => abortRef.current?.abort();

  const completedStages = useMemo(() => AGENTS.filter((a) => stages[a.id].status === "done").length, [stages]);
  const passedGates = gates.filter((g) => g.passed).length;
  const liveAvailable = Boolean(health?.configured);
  const primaryLabel = running ? "Compiling…" : liveAvailable ? "Run live compile" : "Run recorded compile";
  const totalDuration = useMemo(() => AGENTS.reduce((sum, a) => sum + (stages[a.id].durationMs ?? 0), 0), [stages]);

  return (
    <div className="page-wrap">
      <PageHeader
        eyebrow="Agent pipeline / Compile run"
        title="Six agents. One verifiable bundle."
        description="Reader, Librarian, Adversary and Scribe use a language model for language work. Compiler and Verifier are deterministic tools. No agent can alter a citation, a gate or a payout — the stream below is the real pipeline, not a mock."
        actions={
          <>
            {running ? (
              <button type="button" className="btn btn-secondary" onClick={stop}>
                <Square size={13} /> Stop run
              </button>
            ) : null}
            {liveAvailable && !running && (
              <button type="button" className="btn btn-secondary" onClick={() => runCompile("replay")}>
                <History size={14} /> Replay recorded
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={() => runCompile("auto")} disabled={running}>
              {running ? <span className="spinner spinner-light" /> : <Play size={15} />}
              {primaryLabel}
            </button>
          </>
        }
        >
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {health === null ? (
            <span className="pill pill-neutral"><span className="spinner !h-3 !w-3" /> Checking provider…</span>
          ) : health.configured ? (
            <span className="pill pill-green"><Sparkles size={11} /> Live LLM configured · {health.provider} / {health.model}</span>
          ) : (
            <span className="pill pill-amber"><History size={11} /> No server LLM key · recorded replay only</span>
          )}
          <span className="pill pill-outline"><Database size={11} /> Checkpoints · {health?.storage === "turso" ? "Turso (libSQL)" : "in-memory"}</span>
          <span className="pill pill-outline">Scoring is never delegated to a model</span>
        </div>
      </PageHeader>

      {/* run header */}
      <div className="card-flat mb-5 flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between lg:px-5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className={`pill ${source === "live" ? "pill-green" : "pill-blue"}`}>
            {source === "live" ? <Sparkles size={11} /> : <History size={11} />}
            {reference ? "Recorded reference run" : sourceLabel(source)}
          </span>
          <div className="flex items-center gap-1.5 text-[12px] text-[var(--muted)]">
            <Clock3 size={13} />
            <span className="font-mono font-bold text-[var(--ink-2)]">{(elapsedMs / 1000).toFixed(1)}s</span> total
            {running && <span className="ml-1 text-[11px]">· {completedStages}/6 stages complete</span>}
          </div>
          <div className="text-[12px] text-[var(--muted)]">
            Provider <span className="font-mono font-semibold text-[var(--ink-2)]">{reference ? "groq" : provider}</span> · primary <span className="font-mono font-semibold text-[var(--ink-2)]">{model}</span>
          </div>
          {reference && <span className="text-[11.5px] text-[var(--muted)]">recorded {formatTime(replay.recordedAt)}</span>}
        </div>
        <div className="flex items-center gap-2">
          {completed && gates.length > 0 && (
            <span className={`pill ${passedGates === gates.length ? "pill-green" : "pill-red"}`}>
              {passedGates === gates.length ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
              {passedGates}/{gates.length} gates · {passedGates === gates.length ? "certified" : "failed"}
            </span>
          )}
          {running && <span className="pill pill-amber"><span className="spinner !h-3 !w-3" /> Pipeline running</span>}
        </div>
      </div>

      {error && (
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-[var(--red-line)] bg-[var(--red-bg)] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-[12.5px] text-rose-300">
            <CircleAlert size={16} className="mt-0.5 shrink-0" />
            <p><span className="font-bold">Run issue:</span> {error}</p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm shrink-0" onClick={() => runCompile("replay")}>
            <History size={13} /> Replay recorded compile
          </button>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-12">
        {/* ------------------------------------------------------ Pipeline */}
        <div className="space-y-3.5 xl:col-span-7">
          {AGENTS.map((agent, i) => {
            const meta = agentMeta(agent.id);
            const st = stages[agent.id];
            const Icon = AGENT_ICONS[agent.id];
            const accent = AGENT_ACCENTS[agent.id];
            return (
              <article
                key={agent.id}
                className={`card relative overflow-hidden transition-all ${
                  st.status === "running" ? "border-[var(--green-2)] shadow-[0_0_0_3px_rgba(45,138,107,.13),var(--shadow-card)]" : ""
                }`}
              >
                {st.status === "running" && <span className="absolute inset-x-0 top-0 h-0.5 animate-pulse bg-[var(--green-2)]" aria-hidden />}
                <div className="flex gap-0">
                  <div className={`w-1.5 shrink-0 ${st.status === "done" ? "bg-[var(--green)]" : st.status === "running" ? "bg-[var(--gold-2)]" : st.status === "error" ? "bg-[var(--red)]" : "bg-[var(--line-strong)]"}`} aria-hidden />
                  <div className="min-w-0 flex-1 p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3.5">
                        <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: accent.bg, color: accent.fg }}>
                          <Icon size={18} />
                          <span className="absolute -right-1.5 -top-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--card)] font-mono text-[9px] font-bold text-[var(--muted)]">{i + 1}</span>
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <h2 className="font-display text-[23px] font-medium leading-none tracking-[-0.02em] text-[var(--ink)]">{meta.name}</h2>
                            <span className="text-[11.5px] font-bold text-[var(--muted)]">{meta.role}</span>
                            <span className={`pill ${meta.mode === "Tools only" ? "pill-neutral" : "pill-green"}`}>
                              {meta.mode === "Tools only" ? <Braces size={10} /> : <Sparkles size={10} />}
                              {meta.mode === "Tools only" ? "Deterministic · 0 tokens" : meta.mode === "Hybrid" ? "LLM + verified tools" : "LLM + tools"}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 whitespace-nowrap sm:flex-col sm:items-end">
                        {st.status === "running" ? (
                          <span className="pill pill-amber"><span className="spinner !h-3 !w-3" /> working</span>
                        ) : st.status === "done" ? (
                          <span className="pill pill-green"><CheckCircle2 size={11} /> done</span>
                        ) : st.status === "error" ? (
                          <span className="pill pill-red"><TriangleAlert size={11} /> error</span>
                        ) : (
                          <span className="pill pill-neutral">queued</span>
                        )}
                        {st.status === "done" && (
                          <span className="font-mono text-[10px] text-[var(--faint)]">
                            {st.durationMs !== undefined ? `${(st.durationMs / 1000).toFixed(2)}s` : ""}
                            {st.durationMs !== undefined && st.model ? " · " : ""}
                            {st.model ?? ""}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="mt-3 max-w-[640px] text-[12.5px] leading-relaxed text-[var(--muted)] sm:pl-[54px]">{meta.blurb}</p>

                    {st.status === "idle" && (
                      <div className="mt-3.5 flex flex-wrap gap-1.5">
                        {meta.tools.map((t) => (
                          <span key={t} className="citation-chip">{t}()</span>
                        ))}
                      </div>
                    )}

                    {st.status === "running" && (
                      <div className="mt-3.5 space-y-2 rounded-xl border border-dashed border-[var(--line-strong)] bg-[var(--card-2)] p-3.5">
                        <div className="h-2.5 w-2/3 animate-pulse rounded-full bg-white/[0.1]" />
                        <div className="h-2.5 w-1/2 animate-pulse rounded-full bg-white/[0.07]" />
                        <p className="text-[11px] font-semibold text-[var(--muted)]">Calling {meta.tools[0]}()…</p>
                      </div>
                    )}

                    {st.status === "done" && (
                      <div className="mt-3.5">
                        <p className="text-[12.5px] font-bold leading-snug text-[var(--ink)]">{st.summary}</p>
                        {st.detail && <p className="mt-1 text-[12px] leading-relaxed text-[var(--muted)]">{st.detail}</p>}
                        <StageArtifact
                          stage={agent.id}
                          artifact={st.artifact}
                          expanded={Boolean(expandedArtifacts[agent.id])}
                          onToggle={() => setExpandedArtifacts((p) => ({ ...p, [agent.id]: !p[agent.id] }))}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* ------------------------------------------------------ Run output */}
        <div className="space-y-5 xl:col-span-5">
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
              <div>
                <h2 className="card-title">Independent verification gates</h2>
                <p className="mt-0.5 text-[12px] text-[var(--muted)]">Recomputed by the Verifier; models have no vote.</p>
              </div>
              {gates.length > 0 && <span className={`pill ${passedGates === gates.length ? "pill-green" : "pill-red"}`}>{passedGates}/{gates.length} pass</span>}
            </div>
            {gates.length === 0 ? (
              <div className="space-y-2.5 p-5">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-9 animate-pulse rounded-lg bg-white/[0.06]" />
                ))}
                <p className="text-[11.5px] text-[var(--muted)]">Waiting for the Verifier…</p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--line)]">
                {gates.map((g) => (
                  <div key={g.id} className="flex items-start gap-3 px-5 py-3">
                    {g.passed ? <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[var(--green)]" /> : <XCircle size={15} className="mt-0.5 shrink-0 text-[var(--red)]" />}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-bold text-[var(--ink)]">{g.label}</span>
                        {g.metric && <span className="font-mono text-[10.5px] font-bold text-[var(--ink-2)]">{g.metric.value}/{g.metric.total}</span>}
                      </div>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-[var(--muted)]">{g.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
              <div>
                <h2 className="card-title">Scribe · implementation memo</h2>
                <p className="mt-0.5 text-[12px] text-[var(--muted)]">Plain-language handoff for Product Counsel. Documentation only.</p>
              </div>
              <Award size={17} className="text-[var(--gold)]" />
            </div>
            <div className="p-5">
              {memo ? (
                <>
                  <p className="font-display text-[15.5px] leading-[1.62] text-[var(--ink-2)]">{memo}</p>
                  {caveats.length > 0 && (
                    <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--card-2)] p-3.5">
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Caveats attached</p>
                      <ul className="mt-1.5 space-y-1">
                        {caveats.map((c, i) => (
                          <li key={i} className="flex items-start gap-1.5 text-[11.5px] leading-snug text-[var(--muted)]">
                            <span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-[var(--faint)]" /> {c}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-2">
                  <div className="h-3 w-full animate-pulse rounded-full bg-white/[0.08]" />
                  <div className="h-3 w-11/12 animate-pulse rounded-full bg-white/[0.07]" />
                  <div className="h-3 w-4/5 animate-pulse rounded-full bg-white/[0.07]" />
                  <p className="pt-2 text-[11.5px] text-[var(--muted)]">Scribe writes the memo after the Verifier closes the gates.</p>
                </div>
              )}
              <div className="mt-4 flex items-center justify-between border-t border-[var(--line)] pt-3 text-[11px] text-[var(--muted)]">
                <span className="font-mono">bundle {replay.productVersion}</span>
                <span>{totalDuration > 0 ? `${(totalDuration / 1000).toFixed(1)}s stage time` : ""}</span>
              </div>
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
              <div>
                <h2 className="card-title">Recent compile runs</h2>
                <p className="mt-0.5 text-[12px] text-[var(--muted)]">Stored to libSQL/Turso when configured; otherwise kept in memory for this instance.</p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={loadRuns} aria-label="Refresh runs">
                <RefreshCw size={13} />
              </button>
            </div>
            <div className="divide-y divide-[var(--line)]">
              {runs.length === 0 ? (
                <div className="px-5 py-4 text-[12px] leading-relaxed text-[var(--muted)]">
                  {runsLoaded ? "No persisted runs yet on this instance. Run a compile to create the first checkpoint; the recorded reference run above is bundled with the app." : "Loading run history…"}
                </div>
              ) : (
                runs.slice(0, 6).map((r) => (
                  <div key={r.id} className="flex items-center gap-3 px-5 py-3">
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${r.status === "passed" ? "bg-[var(--mint)] text-emerald-300" : "bg-[var(--red-bg)] text-[var(--red)]"}`}>
                      {r.status === "passed" ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-1.5 text-[12px] font-bold text-[var(--ink)]">
                        <span className="font-mono text-[10.5px]">{r.id}</span>
                        <span className={`pill ${r.source === "live" ? "pill-green" : "pill-blue"}`}>{sourceLabel(r.source)}</span>
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-[var(--muted)]">{formatTime(r.createdAt)} · {r.gatesPassed}/{r.gatesTotal} gates · {(r.durationMs / 1000).toFixed(1)}s · {r.model}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="flex items-center justify-between border-t border-[var(--line)] bg-[var(--card-2)] px-5 py-3 text-[11px] text-[var(--muted)]">
              <span className="inline-flex items-center gap-1.5"><History size={12} /> Exhibit only — compile runs never change claim decisions.</span>
              <a href="/api/runs" className="font-mono font-bold text-[var(--green)] hover:text-white/90" target="_blank" rel="noreferrer">/api/runs</a>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function StageArtifact({
  stage,
  artifact,
  expanded,
  onToggle,
}: {
  stage: AgentId;
  artifact: unknown;
  expanded: boolean;
  onToggle: () => void;
}) {
  if (!artifact) return null;

  if (stage === "reader") {
    const a = artifact as ReaderArtifact;
    return (
      <div className="mt-3 rounded-xl border border-[var(--line)] bg-white/[0.035] p-3.5">
        <div className="flex flex-wrap gap-1.5">
          <span className="pill pill-neutral">{a.sectionsParsed}/{a.sectionsTotal} parsed</span>
          <span className={`pill ${a.agreement === a.sectionsTotal ? "pill-green" : "pill-amber"}`}>{a.agreement}/{a.sectionsTotal} kind agreement</span>
          <span className="pill pill-green">{a.operative} operative</span>
          <span className="pill pill-blue">{a.definitions} definitions</span>
          <span className="pill pill-neutral">{a.procedural} procedural</span>
          <span className="pill pill-outline">{a.notModeled} out of scope</span>
        </div>
        {a.disagreements.length > 0 && (
          <div className="mt-2.5 space-y-1">
            {a.disagreements.map((d) => (
              <p key={d.id} className="text-[11px] leading-snug text-[var(--muted)]">
                <span className="font-mono font-bold text-[var(--ink-2)]">{d.id}</span>: model suggested <span className="font-semibold">{d.suggested}</span>; verified inventory says <span className="font-semibold">{d.canonical}</span>.
              </p>
            ))}
          </div>
        )}
        {a.modelSummary && <p className="mt-2 border-t border-[var(--line)] pt-2 font-display text-[13.5px] italic leading-snug text-[var(--ink-2)]">“{a.modelSummary}”</p>}
      </div>
    );
  }

  if (stage === "librarian") {
    const a = artifact as LibrarianArtifact;
    return (
      <div className="mt-3 rounded-xl border border-[var(--line)] bg-white/[0.035] p-3.5">
        <div className="flex flex-wrap gap-1.5">
          <span className="pill pill-neutral">{a.documents} forms</span>
          <span className="pill pill-neutral">{a.sectionsIndexed} sections indexed</span>
          <span className="pill pill-neutral">{a.rulesLinked} rules linked</span>
          <span className="pill pill-green">{a.verbatimQuotes} verbatim quotes</span>
          <span className="pill pill-blue">{a.precedenceNotes.length} precedence notes</span>
        </div>
        <button type="button" onClick={onToggle} className="mt-2.5 text-[11.5px] font-bold text-[var(--green)] hover:text-white/90">
          {expanded ? "Hide precedence notes" : `Read ${a.precedenceNotes.length} precedence notes`}
        </button>
        {expanded && (
          <div className="mt-2.5 space-y-2 border-t border-[var(--line)] pt-2.5">
            {a.precedenceNotes.map((n, i) => (
              <div key={i}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11.5px] font-bold text-[var(--ink)]">{n.title}</span>
                  {n.documents.map((d) => <span key={d} className="citation-chip">{d}</span>)}
                </div>
                <p className="mt-0.5 font-display text-[13.5px] leading-snug text-[var(--ink-2)]">{n.note}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (stage === "compiler") {
    const a = artifact as CompilerArtifact;
    return (
      <div className="mt-3 rounded-xl border border-[var(--line)] bg-white/[0.035] p-3.5">
        <div className="flex flex-wrap gap-1.5">
          <span className="pill pill-green">{a.baseRules} base rules</span>
          <span className="pill pill-amber">{a.decisionRules} decision-armed</span>
          <span className="pill pill-neutral">{a.byStage.grant} grants</span>
          <span className="pill pill-neutral">{a.byStage.exclude} exclusions</span>
          <span className="pill pill-neutral">{a.byStage.limit} limits</span>
          <span className="pill pill-neutral">{a.byStage.override} overrides</span>
          <span className="pill pill-outline">{a.operativeCovered}/{a.operativeTotal} operative clauses</span>
        </div>
      </div>
    );
  }

  if (stage === "adversary") {
    const a = artifact as AdversaryArtifact;
    return (
      <div className="mt-3 rounded-xl border border-[var(--line)] bg-white/[0.035] p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="pill pill-green"><ShieldAlert size={11} /> {a.mutantsKilled}/{a.mutantsTotal} mutants killed</span>
          <span className="pill pill-neutral">{Math.round(a.mutationScore * 100)}% mutation score</span>
          <span className="pill pill-blue">{a.probes.length} probes executed</span>
          {a.modelPredictionsTotal > 0 && (
            <span className={`pill ${a.modelPredictionsCorrect === a.modelPredictionsTotal ? "pill-green" : "pill-amber"}`}>
              kernel confirmed {a.modelPredictionsCorrect}/{a.modelPredictionsTotal} model predictions
            </span>
          )}
        </div>
        <div className="mt-3 space-y-2">
          {a.probes.map((p) => (
            <div key={p.id} className="rounded-lg border border-[var(--line)] bg-[var(--card-2)] px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] font-bold text-[var(--faint)]">{p.id}</span>
                <span className="text-[11.5px] font-bold leading-snug text-[var(--ink)]">{p.note}</span>
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-[var(--muted)]">{p.claimSummary}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                <span className={`pill ${DECISION_STYLE[p.verdict.decision] ?? "pill-neutral"}`}>Kernel: {p.verdict.decision.replace("_", " ")} · {usd(p.verdict.payout)}</span>
                {p.predicted?.decision && (
                  <span className="pill pill-outline">
                    Model predicted: {p.predicted.decision.replace("_", " ")}{p.predicted.payout !== undefined ? ` · ${usd(p.predicted.payout)}` : ""}
                  </span>
                )}
                {p.predictionCorrect === true && <span className="inline-flex items-center gap-1 font-bold text-[var(--green)]"><CheckCircle2 size={11} /> confirmed</span>}
                {p.predictionCorrect === false && <span className="inline-flex items-center gap-1 font-bold text-amber-300"><CircleAlert size={11} /> kernel overruled model</span>}
                {p.origin === "canonical" && <span className="pill pill-neutral">canonical probe</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (stage === "verifier") {
    const a = artifact as VerifierArtifact;
    return (
      <div className="mt-3 flex flex-wrap gap-1.5">
        {a.gates.map((g) => (
          <span key={g.id} className={`pill ${g.passed ? "pill-green" : "pill-red"}`}>
            {g.passed ? <CheckCircle2 size={10} /> : <XCircle size={10} />}
            {g.label}{g.metric ? ` · ${g.metric.value}/${g.metric.total}` : ""}
          </span>
        ))}
      </div>
    );
  }

  if (stage === "scribe") {
    const a = artifact as ScribeArtifact;
    return (
      <div className="mt-3 rounded-xl border border-[var(--line)] bg-white/[0.035] p-3.5">
        <p className="text-[11.5px] leading-relaxed text-[var(--muted)]">The memo below is documentation only. It is not part of the certificate digest and cannot alter rules, gates or verdicts.</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {a.caveats.map((c, i) => <span key={i} className="pill pill-neutral !whitespace-normal !text-left">{c}</span>)}
        </div>
      </div>
    );
  }

  return null;
}
