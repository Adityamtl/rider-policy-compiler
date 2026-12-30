"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, CheckCircle2, FileWarning, Scale } from "lucide-react";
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

export function HeroDecision() {
  const [mode, setMode] = useState<Mode>("open");
  const claim = useMemo(() => BOOK_CLAIMS.find((c) => c.id === "CLM-0042") ?? BOOK_CLAIMS[0], []);
  // Ensure the hero always shows the scheduled-camera-in-vehicle scenario, not whatever CLM-0042 happens to be.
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
  const tone = isOpen ? "amber" : result.decision === "covered" ? "green" : "red";
  const toneClasses = {
    amber: { badge: "pill-amber", bar: "bg-[#d9a441]", soft: "bg-[#f8eedb]", text: "text-[#7a4b0c]" },
    green: { badge: "pill-green", bar: "bg-[#1e6b52]", soft: "bg-[#e7f2ec]", text: "text-[#16553f]" },
    red: { badge: "pill-red", bar: "bg-[#a23b2a]", soft: "bg-[#f7e6e1]", text: "text-[#8a2f20]" },
  }[tone];

  const shownTrace = result.trace.filter((t) => t.role !== "not_applicable").slice(0, 5);
  const clauses = result.ambiguity
    ? [
        { docId: "E2", sectionId: "E2-I", quote: "We cover Scheduled Items for direct physical loss, including theft and accidental damage, anywhere in the world." },
        { docId: "HR-100", sectionId: "XR-4", quote: "We do not cover theft of property from an unattended vehicle." },
      ]
    : result.citations.slice(0, 2).map((c) => ({ docId: c.docId, sectionId: c.sectionId, quote: c.quote }));

  return (
    <div className="relative">
      <div className="absolute -inset-3 rounded-[28px] bg-[radial-gradient(closest-side,rgba(30,107,82,.14),transparent)] blur-xl" aria-hidden />
      <div className="relative overflow-hidden rounded-[20px] border border-[var(--line-strong)] bg-[var(--card)] shadow-[0_34px_80px_-42px_rgba(14,42,33,.6)]">
        {/* header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] bg-[#f4efe4] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--pine)] text-[#f3efe6]">
              <Scale size={13} />
            </span>
            <span className="text-[10.5px] font-extrabold uppercase tracking-[0.15em] text-[var(--ink-2)]">Live ruling</span>
            <span className="font-mono text-[10.5px] text-[var(--muted)]">HR-2026-0412</span>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--card)] px-2.5 py-1 text-[10px] font-bold text-[var(--muted)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--green-2)]" /> 0 model calls
          </span>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[var(--muted)]">Claim / scheduled camera kit</p>
              <p className="mt-1 max-w-[310px] text-[13.5px] font-semibold leading-snug text-[var(--ink)]">
                Aperture X2 camera kit stolen from a locked car outside a trailhead.
              </p>
              <p className="mt-1.5 text-[11.5px] text-[var(--muted)]">Endorsement E2 · scheduled value $3,200 · claimed $3,200 · Texas</p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[var(--muted)]">Kernel payout</p>
              <p className="font-display text-[42px] font-medium leading-none tracking-[-0.03em] text-[var(--ink)] tnum">{usd(result.payout)}</p>
            </div>
          </div>

          {/* mode tabs */}
          <div className="mt-5">
            <p className="mb-2 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[var(--muted)]">Interpretation of the record</p>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--line)] bg-[#eee8db] p-1">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`rounded-lg px-2 py-2 text-[11.5px] font-bold leading-tight transition-all ${
                    mode === m.id ? "bg-[var(--card)] text-[var(--ink)] shadow-[0_1px_6px_rgba(19,32,25,.14)]" : "text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                  aria-pressed={mode === m.id}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* verdict */}
          <div className={`mt-4 rounded-xl border border-[var(--line)] ${toneClasses.soft} p-4`}>
            <div className="flex items-start gap-3">
              <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/70 ${toneClasses.text}`}>
                {isOpen ? <FileWarning size={15} /> : result.decision === "covered" ? <CheckCircle2 size={15} /> : <FileWarning size={15} />}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`pill ${toneClasses.badge}`}>{isOpen ? "Needs review" : result.decision === "covered" ? "Covered" : "Denied"}</span>
                  <span className={`text-[11px] font-bold ${toneClasses.text}`}>
                    {isOpen ? "human decision required" : result.decision === "covered" ? "E2 scheduled grant applies" : mode === "exclusion_controls" ? "Exclusion X4 applies" : "No active grant"}
                  </span>
                </div>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--ink-2)]">
                  {isOpen
                    ? "E2 promises worldwide theft coverage for Scheduled Items. Exclusion X4 bars theft from an unattended vehicle. Rider refuses to pick a side — the claim goes to Product Counsel with $0 paid until a resolution is recorded."
                    : mode === "e2_controls"
                      ? "Product Counsel read E2's specific worldwide theft grant as overriding the general vehicle exclusion. Payout = min($3,200 claimed, $3,200 scheduled) − $100 E2 deductible = $3,100."
                      : "Product Counsel read E2 as remaining subject to Base Form exclusions. Exclusion X4 bars the loss and the kernel pays $0."}
                </p>
              </div>
            </div>
          </div>

          {/* trace / clauses */}
          <div className="mt-4 grid gap-2.5">
            {isOpen ? (
              <div className="rounded-xl border border-dashed border-[var(--line-strong)] bg-[#fffdf8] p-3.5">
                <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[var(--muted)]">Clauses in tension</p>
                <div className="mt-2 space-y-2">
                  {clauses.map((c) => (
                    <div key={c.sectionId} className="flex gap-2.5">
                      <span className="citation-chip shrink-0">{c.docId} · {c.sectionId}</span>
                      <p className="font-display text-[13.5px] italic leading-snug text-[var(--ink-2)]">“{c.quote}”</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--line)] bg-[#fffdf8] p-3.5">
                <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[var(--muted)]">Decision trace</p>
                <div className="mt-2 space-y-1.5">
                  {shownTrace.map((t) => (
                    <div key={`${t.ruleId}-${t.role}`} className="flex items-start gap-2.5 text-[12px]">
                      <span
                        className={`mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${
                          t.role === "grant" ? "bg-[var(--green)]" : t.role === "neutralized" ? "bg-[var(--gold-2)]" : t.role === "limit" ? "bg-[var(--blue)]" : "bg-[var(--red)]"
                        }`}
                      />
                      <span className="min-w-0">
                        <span className="font-semibold text-[var(--ink)]">{t.ruleTitle}</span>
                        <span className="ml-1.5 font-mono text-[10px] text-[var(--faint)]">{t.role}</span>
                        <span className="block text-[11.5px] leading-snug text-[var(--muted)]">{t.effect}</span>
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 border-t border-[var(--line)] pt-2.5">
                  {result.citations.slice(0, 1).map((c) => (
                    <div key={`${c.sectionId}-${c.quote.slice(0, 20)}`} className="flex gap-2.5">
                      <span className="citation-chip shrink-0">{c.docId} · {c.sectionId}</span>
                      <p className="line-clamp-2 font-display text-[13px] italic leading-snug text-[var(--ink-2)]">“{c.quote}”</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-[10.5px] text-[var(--muted)]">
              bundle 1.4.0{mode !== "open" ? ` + d.vehicle-theft.${mode}` : ""}
            </span>
            <a href="/workspace/simulator?preset=vehicle-theft" className="inline-flex items-center gap-1 text-[12px] font-bold text-[var(--green)] hover:text-[var(--pine)]">
              Open this claim in the simulator <ArrowUpRight size={13} />
            </a>
          </div>
        </div>
      </div>

      {/* floating annotation */}
      <div className="absolute -bottom-5 -left-3 hidden items-center gap-2 rounded-xl border border-[var(--line-strong)] bg-[var(--card)] px-3 py-2 shadow-[var(--shadow-pop)] sm:flex lg:-left-8">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--gold-bg)] text-[var(--gold)]">
          <FileWarning size={14} />
        </span>
        <div className="leading-tight">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-[var(--muted)]">When wording is contested</p>
          <p className="text-[12px] font-bold text-[var(--ink)]">Route to a named human. Never guess.</p>
        </div>
      </div>
    </div>
  );
}
