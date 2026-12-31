"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  CircleAlert,
  Copy,
  Download,
  FileJson,
  Gavel,
  LockKeyhole,
  Printer,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { BrandMark } from "@/components/Brand";
import { PageHeader } from "./PageHeader";
import { useWorkspace } from "./WorkspaceProvider";
import { buildCertificate } from "@/core/certificate";

function formatDate(iso: string, withTime = false): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
    ...(withTime ? { hour: "numeric", minute: "2-digit", hour12: true, timeZoneName: "short" } : {}),
  });
}

function Seal() {
  return (
    <div className="relative flex h-[132px] w-[132px] shrink-0 items-center justify-center" aria-hidden>
      <div className="absolute inset-2 rounded-full bg-amber-300/10 blur-xl" />
      <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full">
        <defs>
          <path id="seal-top" d="M 60,60 m -44,0 a 44,44 0 1,1 88,0" />
          <path id="seal-bottom" d="M 60,60 m -46,0 a 46,46 0 0,0 92,0" />
        </defs>
        <circle cx="60" cy="60" r="57" fill="none" stroke="#fbbf24" strokeOpacity="0.55" strokeWidth="1.2" />
        <circle cx="60" cy="60" r="53.5" fill="none" stroke="#fbbf24" strokeOpacity="0.35" strokeWidth="0.6" strokeDasharray="1.6 2.4" />
        <circle cx="60" cy="60" r="36" fill="rgba(251,191,36,.1)" stroke="#fbbf24" strokeOpacity="0.6" strokeWidth="1.1" />
        <circle cx="60" cy="60" r="31.5" fill="none" stroke="#fbbf24" strokeOpacity="0.3" strokeWidth="0.5" />
        <text fontSize="7" fontWeight="800" letterSpacing="1.2" fill="#fcd34d">
          <textPath href="#seal-top" startOffset="50%" textAnchor="middle">RIDER · DETERMINISTIC</textPath>
        </text>
        <text fontSize="6.6" fontWeight="800" letterSpacing="1.3" fill="#fcd34d">
          <textPath href="#seal-bottom" startOffset="50%" textAnchor="middle">SYNTHETIC DEMO</textPath>
        </text>
      </svg>
      <div className="relative z-10 flex flex-col items-center justify-center text-center">
        <Award size={20} className="text-amber-300" />
        <span className="mt-0.5 font-mono text-[8.5px] font-extrabold leading-tight tracking-[0.04em] text-amber-200">6 / 6<br />GATES</span>
      </div>
    </div>
  );
}

export function CertificateView() {
  const { decisions, records, openCount } = useWorkspace();
  const cert = useMemo(() => buildCertificate(decisions, records), [decisions, records]);
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const passedGates = cert.gates.filter((g) => g.passed).length;
  const firstOpen = cert.openAmbiguities[0];

  const copyDigest = async () => {
    try {
      await navigator.clipboard.writeText(cert.digest);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const downloadJson = () => {
    const payload = {
      certificate: "Rider Certificate of Coverage Logic",
      disclaimer: "Synthetic demo product. Implementation fidelity only; not legal advice, not an insurance policy, not a regulatory filing.",
      ...cert,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rider-certificate-harbor-2026-${cert.digest.slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 1800);
  };

  return (
    <div className="page-wrap print-full">
      <div className="no-print">
        <PageHeader
          eyebrow="Proof / Implementation certificate"
          title="A payout you can reproduce. A bundle you can hash."
          description="The certificate binds the compiled rules, recorded decisions and verification gates to a SHA-256 digest. Change a decision and the digest changes. Download the JSON or print to PDF for the file."
          actions={
            <>
              {openCount > 0 ? (
                <Link href={`/workspace/decisions?focus=${firstOpen?.id ?? ""}`} className="btn btn-secondary">
                  <Gavel size={14} /> Review open decisions
                </Link>
              ) : (
                <Link href="/workspace/decisions" className="btn btn-secondary">
                  <Gavel size={14} /> Decision register
                </Link>
              )}
              <button type="button" className="btn btn-secondary" onClick={downloadJson}>
                {downloaded ? <CheckCircle2 size={15} /> : <Download size={15} />} {downloaded ? "Downloaded" : "Download JSON"}
              </button>
              <button type="button" className="btn btn-primary" onClick={() => window.print()}>
                <Printer size={15} /> Print / Save PDF
              </button>
            </>
          }
        />

        {!cert.allGatesPassed && (
          <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-[var(--red-line)] bg-[var(--red-bg)] px-4 py-3 text-[12.5px] font-semibold text-rose-200">
            <XCircle size={16} /> Verification failed: at least one gate did not pass. This bundle is not certifiable until the failing gate is resolved.
          </div>
        )}
        {cert.allGatesPassed && openCount > 0 && (
          <div className="mb-5 flex flex-col gap-2 rounded-xl border border-[var(--gold-line)] bg-[var(--gold-bg)] px-4 py-3.5 text-[12.5px] leading-relaxed text-amber-200 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-start gap-2.5">
              <CircleAlert size={16} className="mt-0.5 shrink-0" />
              <span>
                <span className="font-bold">Implementation is certified; {openCount} interpretation{openCount === 1 ? " is" : "s are"} still open.</span> Matching claims route to a named human decision and pay $0 until a reading is recorded. The digest below covers that gate.
              </span>
            </span>
            <Link href="/workspace/decisions" className="btn btn-secondary btn-sm shrink-0">Resolve decisions <ArrowRight size={13} /></Link>
          </div>
        )}
        {cert.allGatesPassed && openCount === 0 && (
          <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-[var(--mint-line)] bg-[var(--mint)] px-4 py-3 text-[12.5px] font-semibold text-emerald-200">
            <CheckCircle2 size={16} /> All decisions are recorded. Every ambiguity trigger now resolves through armed rules in version {cert.version}.
          </div>
        )}
      </div>

      {/* ---------------------------------------------------------- Sheet */}
      <article className="print-sheet relative mx-auto max-w-[1000px] overflow-hidden rounded-[28px] border border-white/[0.1] bg-[linear-gradient(180deg,#0a1122_0%,#060b16_65%)] shadow-[0_60px_140px_-60px_rgba(0,0,0,.95)]">
        {/* top accent rule */}
        <div className="h-1 w-full bg-[linear-gradient(90deg,#34d399_0%,#22d3ee_40%,#fbbf24_78%,#f59e0b_100%)]" aria-hidden />
        {/* ambient glows */}
        <div className="pointer-events-none absolute -right-28 -top-28 h-80 w-80 rounded-full bg-amber-300/[0.07] blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -left-28 top-40 h-80 w-80 rounded-full bg-emerald-400/[0.06] blur-3xl" aria-hidden />

        <div className="relative px-6 py-9 sm:px-10 sm:py-11 lg:px-14 lg:py-12">
          {/* header */}
          <header className="flex flex-col gap-6 border-b border-white/[0.08] pb-7 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <BrandMark size={42} />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Rider · Policy compiler</p>
                <p className="mt-0.5 text-[12.5px] font-semibold text-white">Implementation fidelity, made inspectable.</p>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <p className="font-mono text-[10.5px] font-bold tracking-[0.06em] text-slate-300">CERTIFICATE NO. RDR-HR26-{cert.digest.slice(0, 6).toUpperCase()}</p>
              <p className="mt-1 text-[11.5px] text-slate-400">Issued {formatDate(cert.issuedAt)}</p>
            </div>
          </header>

          <div className="mt-9 flex flex-col gap-7 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-[560px]">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-amber-300">Certificate of coverage logic</p>
              <h1 className="font-display mt-2.5 text-[42px] font-semibold leading-[1.02] tracking-[-0.035em] text-white sm:text-[52px]">{cert.product.name}</h1>
              <p className="mt-3.5 max-w-[520px] text-[13.5px] leading-relaxed text-slate-300">
                Coverage C personal property, exclusions X1–X5, and endorsements E1, E2, E3 and CA-1, compiled into {cert.ruleCount} executable rules, independently verified, and bound to the digest opposite.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className={`pill ${cert.allGatesPassed ? "pill-green" : "pill-red"}`}><ShieldCheck size={11} /> {cert.statusLabel}</span>
                <span className="pill pill-neutral font-mono">bundle v{cert.version.length > 42 ? `${cert.baseVersion} + ${Object.keys(cert.decisionsMap).length} decisions` : cert.version}</span>
              </div>
            </div>
            <Seal />
          </div>

          {/* digest + product grid */}
          <div className="mt-9 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="relative overflow-hidden rounded-2xl border border-emerald-300/20 bg-[linear-gradient(150deg,rgba(52,211,153,.12),rgba(34,211,238,.04)_55%,rgba(4,9,18,.4))] p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-emerald-300">SHA-256 · rules + decisions + gates</p>
                <button type="button" onClick={copyDigest} className="no-print inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/[0.06] px-2 py-1 text-[10px] font-bold text-slate-100 transition-colors hover:bg-white/10">
                  {copied ? <CheckCircle2 size={11} className="text-emerald-300" /> : <Copy size={11} />} {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <p className="mt-3 break-all font-mono text-[13px] font-semibold leading-relaxed text-white">{cert.digest}</p>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/[0.1] pt-3.5 text-[10.5px]">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-emerald-200/60">Decisions digest</p>
                  <p className="mt-1 break-all font-mono text-slate-200">{cert.decisionsDigest.slice(0, 32)}…</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-emerald-200/60">Armed decision rules</p>
                  <p className="mt-1 font-mono text-slate-200">{cert.ruleCount} total · {cert.decisionRuleCount} decision-armed</p>
                </div>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-x-5 gap-y-3.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 text-[12px]">
              {[
                ["Carrier", cert.product.carrier],
                ["Product code", cert.product.code],
                ["Line", cert.product.line],
                ["Effective", cert.product.effective],
                ["Jurisdiction", cert.product.jurisdiction],
                ["Base bundle", `v${cert.baseVersion}`],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[9px] font-bold uppercase tracking-[0.13em] text-slate-500">{k}</dt>
                  <dd className="mt-1 font-semibold leading-snug text-slate-100">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* 1. Scope */}
          <section className="mt-11" style={{ breakInside: "avoid" }}>
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-[11px] font-bold text-amber-300">01</span>
              <h2 className="font-display text-[26px] font-semibold leading-none tracking-[-0.025em] text-white">Scope of certification</h2>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-emerald-300/20 bg-emerald-300/[0.055] p-5">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-300"><CheckCircle2 size={14} /> Compiled &amp; certified</p>
                <ul className="mt-3.5 space-y-2.5">
                  {cert.scope.inScope.map((s) => (
                    <li key={s} className="flex items-start gap-2.5 text-[12.5px] leading-snug text-slate-200">
                      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-300" /> {s}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400"><LockKeyhole size={14} /> Explicitly out of scope</p>
                <ul className="mt-3.5 space-y-2.5">
                  {cert.scope.outOfScope.map((s) => (
                    <li key={s} className="flex items-start gap-2.5 text-[12.5px] leading-snug text-slate-400">
                      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-slate-600" /> {s}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* 2. Verification record */}
          <section className="mt-11" style={{ breakInside: "avoid" }}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-[11px] font-bold text-amber-300">02</span>
                <h2 className="font-display text-[26px] font-semibold leading-none tracking-[-0.025em] text-white">Verification record</h2>
              </div>
              <span className={`pill ${passedGates === cert.gates.length ? "pill-green" : "pill-red"}`}>{passedGates}/{cert.gates.length} independent gates passed</span>
            </div>
            <div className="mt-4 overflow-hidden rounded-2xl border border-white/[0.08]">
              {cert.gates.map((g) => (
                <div key={g.id} className="grid gap-1 border-b border-white/[0.06] bg-white/[0.02] px-4 py-3.5 last:border-b-0 sm:grid-cols-[190px_minmax(0,1fr)_86px] sm:items-start sm:gap-4">
                  <div className="flex items-center gap-2">
                    {g.passed ? <CheckCircle2 size={15} className="shrink-0 text-emerald-300" /> : <XCircle size={15} className="shrink-0 text-rose-300" />}
                    <span className="text-[12.5px] font-bold text-white">{g.label}</span>
                  </div>
                  <p className="text-[12px] leading-relaxed text-slate-400">{g.detail}</p>
                  <span className="text-left font-mono text-[11px] font-bold text-slate-200 sm:text-right">{g.metric ? `${g.metric.value}/${g.metric.total}` : g.passed ? "PASS" : "FAIL"}</span>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Decision register */}
          <section className="mt-11" style={{ breakInside: "avoid" }}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-[11px] font-bold text-amber-300">03</span>
                <h2 className="font-display text-[26px] font-semibold leading-none tracking-[-0.025em] text-white">Decision register</h2>
              </div>
              <span className="text-[11.5px] text-slate-400">{cert.decisions.length} recorded · {cert.openAmbiguities.length} open</span>
            </div>

            <div className="mt-4 space-y-3">
              {cert.openAmbiguities.map((a) => (
                <div key={a.id} className="rounded-2xl border border-amber-300/25 bg-amber-300/[0.06] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="pill pill-amber"><CircleAlert size={11} /> Open decision</span>
                    <span className="font-mono text-[10px] text-amber-200/70">{a.id}</span>
                  </div>
                  <p className="mt-2.5 font-display text-[20px] font-semibold leading-tight tracking-[-0.015em] text-white">{a.title}</p>
                  <p className="mt-1.5 max-w-[780px] text-[12.5px] leading-relaxed text-amber-100/75">{a.question}</p>
                  <p className="mt-2.5 text-[11.5px] leading-snug text-amber-200/80">
                    <span className="font-bold">Effect until recorded:</span> matching claims route to a named human decision and no payout is computed. Precedent scope: {a.scope}
                  </p>
                </div>
              ))}

              {cert.decisions.map((d, i) => (
                <div key={`${d.ambiguityId}-${i}`} className="rounded-2xl border border-emerald-300/20 bg-emerald-300/[0.045] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="pill pill-green"><CheckCircle2 size={11} /> Recorded reading</span>
                    <span className="pill pill-neutral">{d.optionLabel}</span>
                    <span className="ml-auto font-mono text-[10.5px] text-slate-500">{d.ambiguityId}</span>
                  </div>
                  <p className="mt-2.5 font-display text-[19px] font-semibold leading-tight tracking-[-0.01em] text-white">{d.ambiguityTitle}</p>
                  <p className="mt-2 font-display text-[15.5px] italic leading-[1.55] text-slate-200">“{d.rationale || "No rationale was supplied with this record."}”</p>
                  <p className="mt-3 border-t border-white/[0.07] pt-3 text-[11.5px] text-slate-400">
                    <span className="font-bold text-slate-200">{d.decidedBy}</span> · {d.decidedAt ? formatDate(d.decidedAt, true) : "time not recorded"} · recorded against v{d.bundleVersion}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 4. Attestation */}
          <section className="mt-11" style={{ breakInside: "avoid" }}>
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-[11px] font-bold text-amber-300">04</span>
              <h2 className="font-display text-[26px] font-semibold leading-none tracking-[-0.025em] text-white">Attestation</h2>
            </div>
            <div className="mt-4 grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
              <div>
                <p className="text-[13px] leading-[1.75] text-slate-300">
                  The bundle identified by the digest above was produced by Rider&apos;s six-agent compiler, independently recomputed by the deterministic Verifier, and tested against the golden claim suite and seeded mutation suite. This certificate attests to <strong className="font-bold text-white">implementation fidelity</strong> between the synthetic Harbor Renters 2026 wording and the executable rules. It is not a legal opinion, regulatory filing, or contract of insurance, and the underlying wording is not a real product.
                </p>
                <p className="mt-3.5 text-[12px] leading-relaxed text-slate-400">
                  Reproduce this certificate by recomputing the digest over the canonical JSON of the composed rules, the decision map, and the gate outcomes. Any change to a rule, citation, recorded decision or gate produces a different SHA-256 digest.
                </p>
              </div>
              <div className="grid gap-5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5">
                <div>
                  <div className="h-px w-full bg-white/[0.12]" />
                  <p className="mt-2.5 text-[12px] font-bold text-white">Rider deterministic Verifier</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{passedGates}/{cert.gates.length} gates passed · {formatDate(cert.issuedAt)}</p>
                </div>
                <div>
                  <div className="h-px w-full bg-white/[0.12]" />
                  <p className="mt-2.5 text-[12px] font-bold text-white">
                    {cert.decisions.length > 0 ? Array.from(new Set(cert.decisions.map((d) => d.decidedBy))).join(" · ") : "Product Counsel"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {cert.openAmbiguities.length === 0 ? "All contested readings recorded" : `${cert.openAmbiguities.length} open question${cert.openAmbiguities.length === 1 ? "" : "s"} reserved to a named reviewer`}
                  </p>
                </div>
              </div>
            </div>
          </section>

          <footer className="mt-11 flex flex-col gap-2 border-t border-white/[0.08] pt-5 text-[10.5px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <span className="inline-flex items-center gap-1.5"><FileJson size={12} /> Synthetic demo · Harbor Renters 2026 is authored for this build · not legal advice</span>
            <span className="font-mono">digest {cert.digest.slice(0, 16)}… · {cert.ruleCount} rules · no rule, no payout</span>
          </footer>
        </div>
      </article>
    </div>
  );
}
