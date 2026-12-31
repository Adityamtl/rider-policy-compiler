"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { ArrowUpRight, CheckCircle2, CircleAlert, FileWarning, LockKeyhole, Scale, ShieldAlert } from "lucide-react";
import { evaluateClaim } from "@/core/engine";
import { usd } from "@/core/money";
import { BOOK_CLAIMS } from "@/core/claims";
import type { Claim, EvaluationResult } from "@/core/types";

type Mode = "open" | "e2_controls" | "exclusion_controls";

const MODES: { id: Mode; label: string }[] = [
  { id: "open", label: "No decision yet" },
  { id: "e2_controls", label: "E2 controls" },
  { id: "exclusion_controls", label: "Exclusion controls" },
];

const TONES = {
  amber: {
    badge: "pill-amber",
    soft: "border-amber-400/20 bg-amber-400/[0.06]",
    icon: "bg-amber-400/15 text-amber-300",
    text: "text-amber-300",
    stroke: "#fbbf24",
  },
  green: {
    badge: "pill-green",
    soft: "border-emerald-400/20 bg-emerald-400/[0.06]",
    icon: "bg-emerald-400/15 text-emerald-300",
    text: "text-emerald-300",
    stroke: "#34d399",
  },
  red: {
    badge: "pill-red",
    soft: "border-rose-400/20 bg-rose-400/[0.06]",
    icon: "bg-rose-400/15 text-rose-300",
    text: "text-rose-300",
    stroke: "#fb7185",
  },
} as const;

export function HeroDecision() {
  const [mode, setMode] = useState<Mode>("open");
  const claim = useMemo(() => BOOK_CLAIMS.find((c) => c.id === "CLM-0042") ?? BOOK_CLAIMS[0], []);
  // The hero always shows the scheduled-camera-in-vehicle witness, not whatever CLM-0042 happens to be.
  const witness: Claim = useMemo(
    () => ({
      ...claim,
      id: "HERO-G17",
      policyNo: "HR-2026-0412",
      claimant: "A. Rivera",
      lossDate: "2026-11-08",
      reportedDate: "2026-11-10",
      description: "Scheduled camera kit stolen from a locked car outside a trailhead.",
      state: "TX",
      dwellingType: "house",
      stories: 2,
      endorsements: ["E2"],
      peril: "theft",
      location: "in_vehicle",
      businessUse: false,
      category: "electronics",
      scheduledItem: { id: "SCH-CAMERA", kind: "camera", value: 320_000, businessUse: false },
      amount: 320_000,
    }),
    [claim],
  );

  const result: EvaluationResult = useMemo(
    () => evaluateClaim(witness, mode === "open" ? {} : { "amb-vehicle-theft": mode }),
    [witness, mode],
  );

  const isOpen = result.decision === "needs_review";
  const tone = TONES[isOpen ? "amber" : result.decision === "covered" ? "green" : "red"];
  const shownTrace = result.trace.filter((t) => t.role !== "not_applicable").slice(0, 5);
  const clauses = result.ambiguity
    ? [
        { docId: "E2", sectionId: "E2-I", quote: "We cover Scheduled Items for direct physical loss, including theft and accidental damage, anywhere in the world." },
        { docId: "HR-100", sectionId: "XR-4", quote: "We do not cover theft of property from an unattended vehicle." },
      ]
    : result.citations.slice(0, 2).map((c) => ({ docId: c.docId, sectionId: c.sectionId, quote: c.quote }));

  return (
    <div className="relative">
      {/* ambient glow */}
      <div
        className="pointer-events-none absolute -inset-10 -z-10 rounded-[48px] opacity-70 blur-3xl"
        style={{
          background:
            "radial-gradient(45% 45% at 70% 20%, rgba(52,211,153,.22), transparent 70%), radial-gradient(40% 40% at 20% 85%, rgba(99,102,241,.22), transparent 70%)",
        }}
        aria-hidden
      />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.21, 0.9, 0.25, 1] }}
        className="relative overflow-hidden rounded-[26px] border border-white/10 bg-[#070d1a]/90 shadow-[0_50px_120px_-50px_rgba(0,0,0,.95),0_0_0_1px_rgba(52,211,153,.05)] backdrop-blur-2xl"
      >
        {/* top sheen */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-300/60 to-transparent" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-emerald-400/10 blur-3xl" />

        {/* header */}
        <div className="relative flex items-center justify-between gap-3 border-b border-white/[0.07] bg-white/[0.025] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-400 text-[#03130f] shadow-[0_8px_20px_-8px_rgba(52,211,153,.8)]">
              <Scale size={14} strokeWidth={2.4} />
            </span>
            <span className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-slate-200">Live ruling</span>
            <span className="font-mono text-[10.5px] text-slate-500">HR-2026-0412</span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-semibold text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,.9)]" /> 0 model calls
          </span>
        </div>

        <div className="relative p-5 sm:p-6">
          {/* claim header */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Claim / scheduled camera kit</p>
              <p className="mt-1.5 max-w-[320px] text-[13.5px] font-semibold leading-snug text-slate-100">
                Aperture X2 camera kit stolen from a locked car outside a trailhead.
              </p>
              <p className="mt-1.5 text-[11.5px] text-slate-400">Endorsement E2 · scheduled value $3,200 · claimed $3,200 · Texas</p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Kernel payout</p>
              <motion.p
                key={result.payout}
                initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="font-display mt-1 text-[46px] font-semibold leading-none tracking-[-0.045em] text-white tnum"
                style={{ textShadow: `0 0 34px ${tone.stroke}33` }}
              >
                {usd(result.payout)}
              </motion.p>
            </div>
          </div>

          {/* mode tabs */}
          <div className="mt-5">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Interpretation of the record</p>
            <div className="grid grid-cols-3 gap-1 rounded-2xl border border-white/[0.07] bg-black/30 p-1">
              {MODES.map((m) => {
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`relative rounded-xl px-2 py-2.5 text-[11.5px] font-semibold leading-tight transition-colors ${
                      active ? "text-[#03130f]" : "text-slate-400 hover:text-slate-100"
                    }`}
                    aria-pressed={active}
                  >
                    {active && (
                      <motion.span
                        layoutId="hero-mode-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-emerald-300 to-cyan-300 shadow-[0_10px_24px_-12px_rgba(52,211,153,.9)]"
                      />
                    )}
                    <span className="relative z-10">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* verdict */}
          <div className={`mt-4 rounded-2xl border p-4 transition-colors duration-300 ${tone.soft}`}>
            <div className="flex items-start gap-3">
              <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${tone.icon}`}>
                {isOpen ? <FileWarning size={16} /> : result.decision === "covered" ? <CheckCircle2 size={16} /> : <ShieldAlert size={16} />}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`pill ${tone.badge}`}>{isOpen ? "Needs review" : result.decision === "covered" ? "Covered" : "Denied"}</span>
                  <span className={`text-[11px] font-semibold ${tone.text}`}>
                    {isOpen
                      ? "human decision required"
                      : result.decision === "covered"
                        ? "E2 scheduled grant applies"
                        : mode === "exclusion_controls"
                          ? "Exclusion X4 applies"
                          : "No active grant"}
                  </span>
                </div>
                <p className="mt-2 text-[12.5px] leading-relaxed text-slate-300">
                  {isOpen
                    ? "E2 promises worldwide theft coverage for Scheduled Items. Exclusion X4 bars theft from an unattended vehicle. Rider refuses to pick a side — the claim goes to Product Counsel with $0 paid until a resolution is recorded."
                    : mode === "e2_controls"
                      ? "Product Counsel read E2's specific worldwide theft grant as overriding the general vehicle exclusion. Payout = min($3,200 claimed, $3,200 scheduled) − $100 E2 deductible = $3,100."
                      : "Product Counsel read E2 as remaining subject to Base Form exclusions. Exclusion X4 bars the loss and the kernel pays $0."}
                </p>
              </div>
            </div>
          </div>

          {/* clauses / trace */}
          <div className="mt-4">
            {isOpen ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.025] p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Clauses in tension</p>
                <div className="mt-3 space-y-2.5">
                  {clauses.map((c) => (
                    <div key={c.sectionId} className="flex gap-2.5">
                      <span className="citation-chip shrink-0">{c.docId} · {c.sectionId}</span>
                      <p className="text-[12.5px] font-medium italic leading-snug text-slate-300">“{c.quote}”</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Decision trace</p>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-300/80">
                    <LockKeyhole size={10} /> deterministic
                  </span>
                </div>
                <div className="mt-3 space-y-2">
                  {shownTrace.map((t) => (
                    <div key={`${t.ruleId}-${t.role}`} className="flex items-start gap-2.5 text-[12px]">
                      <span
                        className={`mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${
                          t.role === "grant"
                            ? "bg-emerald-400"
                            : t.role === "neutralized"
                              ? "bg-amber-400"
                              : t.role === "limit"
                                ? "bg-sky-400"
                                : "bg-rose-400"
                        }`}
                      />
                      <span className="min-w-0">
                        <span className="font-semibold text-slate-100">{t.ruleTitle}</span>
                        <span className="ml-1.5 font-mono text-[10px] text-slate-500">{t.role}</span>
                        <span className="block text-[11.5px] leading-snug text-slate-400">{t.effect}</span>
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 border-t border-white/[0.07] pt-3">
                  {result.citations.slice(0, 1).map((c) => (
                    <div key={`${c.sectionId}-${c.quote.slice(0, 20)}`} className="flex gap-2.5">
                      <span className="citation-chip shrink-0">{c.docId} · {c.sectionId}</span>
                      <p className="line-clamp-2 text-[12.5px] font-medium italic leading-snug text-slate-300">“{c.quote}”</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-[10.5px] text-slate-500">
              bundle 1.4.0{mode !== "open" ? ` + d.vehicle-theft.${mode}` : ""}
            </span>
            <a
              href="/workspace/simulator?preset=vehicle-theft"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-emerald-300 transition-colors hover:text-cyan-200"
            >
              Open this claim in the simulator <ArrowUpRight size={13} />
            </a>
          </div>
        </div>
      </motion.div>

      {/* floating annotation */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.5 }}
        className="absolute -bottom-6 -left-3 hidden items-center gap-2.5 rounded-2xl border border-white/10 bg-[#0b1324]/90 px-3.5 py-2.5 shadow-[0_24px_50px_-20px_rgba(0,0,0,.9)] backdrop-blur-xl sm:flex lg:-left-10"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
          <CircleAlert size={15} />
        </span>
        <div className="leading-tight">
          <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-500">When wording is contested</p>
          <p className="mt-0.5 text-[12px] font-semibold text-slate-100">Route to a named human. Never guess.</p>
        </div>
      </motion.div>
    </div>
  );
}
