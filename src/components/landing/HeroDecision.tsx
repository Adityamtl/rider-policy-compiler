"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { ArrowUpRight, CheckCircle2, CircleAlert, FileWarning, LockKeyhole, Scale, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
    badge: "warning" as const,
    soft: "border-amber-200 bg-amber-50",
    icon: "bg-amber-100 text-amber-700",
    text: "text-amber-700",
  },
  green: {
    badge: "success" as const,
    soft: "border-emerald-200 bg-emerald-50",
    icon: "bg-emerald-100 text-emerald-700",
    text: "text-emerald-700",
  },
  red: {
    badge: "destructive" as const,
    soft: "border-rose-200 bg-rose-50",
    icon: "bg-rose-100 text-rose-700",
    text: "text-rose-700",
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
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.21, 0.9, 0.25, 1] }}
        className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-[0_24px_60px_-24px_rgba(16,24,40,0.25)]"
      >
        {/* header */}
        <div className="relative flex items-center justify-between gap-3 border-b border-zinc-200 bg-zinc-50 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-zinc-900 text-white">
              <Scale size={14} strokeWidth={2.2} />
            </span>
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-zinc-900">Live ruling</span>
            <span className="font-mono text-[10.5px] text-zinc-400">HR-2026-0412</span>
          </div>
          <Badge variant="secondary">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> 0 model calls
          </Badge>
        </div>

        <div className="relative p-5 sm:p-6">
          {/* claim header */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Claim / scheduled camera kit</p>
              <p className="mt-1.5 max-w-[320px] text-[13.5px] font-semibold leading-snug text-zinc-950">
                Aperture X2 camera kit stolen from a locked car outside a trailhead.
              </p>
              <p className="mt-1.5 text-[11.5px] text-zinc-500">Endorsement E2 · scheduled value $3,200 · claimed $3,200 · Texas</p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Kernel payout</p>
              <motion.p
                key={result.payout}
                initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="font-display mt-1 text-[44px] font-semibold leading-none tracking-[-0.04em] text-zinc-950 tnum"
              >
                {usd(result.payout)}
              </motion.p>
            </div>
          </div>

          {/* mode tabs */}
          <div className="mt-5">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Interpretation of the record</p>
            <div className="grid grid-cols-3 gap-1 rounded-lg border border-zinc-200 bg-zinc-100 p-1">
              {MODES.map((m) => {
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`relative rounded-md px-2 py-2 text-[11.5px] font-medium leading-tight transition-colors ${
                      active ? "text-white" : "text-zinc-500 hover:text-zinc-950"
                    }`}
                    aria-pressed={active}
                  >
                    {active && (
                      <motion.span
                        layoutId="hero-mode-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        className="absolute inset-0 rounded-md bg-zinc-900 shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* verdict */}
          <div className={`mt-4 rounded-xl border p-4 transition-colors duration-300 ${tone.soft}`}>
            <div className="flex items-start gap-3">
              <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tone.icon}`}>
                {isOpen ? <FileWarning size={16} /> : result.decision === "covered" ? <CheckCircle2 size={16} /> : <ShieldAlert size={16} />}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={tone.badge}>{isOpen ? "Needs review" : result.decision === "covered" ? "Covered" : "Denied"}</Badge>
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
                <p className="mt-2 text-[12.5px] leading-relaxed text-zinc-600">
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
              <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Clauses in tension</p>
                <div className="mt-3 space-y-2.5">
                  {clauses.map((c) => (
                    <div key={c.sectionId} className="flex gap-2.5">
                      <span className="citation-chip shrink-0">{c.docId} · {c.sectionId}</span>
                      <p className="text-[12.5px] font-medium italic leading-snug text-zinc-700">“{c.quote}”</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Decision trace</p>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-700">
                    <LockKeyhole size={10} /> deterministic
                  </span>
                </div>
                <div className="mt-3 space-y-2">
                  {shownTrace.map((t) => (
                    <div key={`${t.ruleId}-${t.role}`} className="flex items-start gap-2.5 text-[12px]">
                      <span
                        className={`mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${
                          t.role === "grant"
                            ? "bg-emerald-500"
                            : t.role === "neutralized"
                              ? "bg-amber-500"
                              : t.role === "limit"
                                ? "bg-sky-500"
                                : "bg-rose-500"
                        }`}
                      />
                      <span className="min-w-0">
                        <span className="font-semibold text-zinc-950">{t.ruleTitle}</span>
                        <span className="ml-1.5 font-mono text-[10px] text-zinc-400">{t.role}</span>
                        <span className="block text-[11.5px] leading-snug text-zinc-500">{t.effect}</span>
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 border-t border-zinc-200 pt-3">
                  {result.citations.slice(0, 1).map((c) => (
                    <div key={`${c.sectionId}-${c.quote.slice(0, 20)}`} className="flex gap-2.5">
                      <span className="citation-chip shrink-0">{c.docId} · {c.sectionId}</span>
                      <p className="line-clamp-2 text-[12.5px] font-medium italic leading-snug text-zinc-700">“{c.quote}”</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-[10.5px] text-zinc-400">
              bundle 1.4.0{mode !== "open" ? ` + d.vehicle-theft.${mode}` : ""}
            </span>
            <a
              href="/workspace/simulator?preset=vehicle-theft"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-emerald-700 transition-colors hover:text-emerald-600"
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
        className="absolute -bottom-12 -left-4 hidden items-center gap-2.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 shadow-[0_16px_40px_-16px_rgba(16,24,40,0.3)] sm:flex lg:-left-12"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
          <CircleAlert size={15} />
        </span>
        <div className="leading-tight">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-zinc-400">When wording is contested</p>
          <p className="mt-0.5 text-[12px] font-semibold text-zinc-950">Route to a named human. Never guess.</p>
        </div>
      </motion.div>
    </div>
  );
}
