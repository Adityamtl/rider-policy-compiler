"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  CircleSlash,
  FileWarning,
  FlaskConical,
  Gavel,
  Info,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  XCircle,
} from "lucide-react";
import { PageHeader } from "./PageHeader";
import { useWorkspace } from "./WorkspaceProvider";
import { evaluateLegacy, explainDisagreement } from "@/core/claims";
import { evaluateSandboxClaim } from "@/core/analyze";
import { changedLevers } from "@/core/levers";
import { usd } from "@/core/money";
import { SCHEDULED_ITEMS } from "@/core/policy";
import { describePred } from "@/core/predicates";
import type { Claim, ClaimCategory, ClaimState, DwellingType, EndorsementCode, LossLocation, Peril } from "@/core/types";

interface FormState {
  description: string;
  state: ClaimState;
  dwellingType: DwellingType;
  stories: number;
  endorsements: EndorsementCode[];
  peril: Peril;
  location: LossLocation;
  businessUse: boolean;
  category: ClaimCategory;
  scheduledKind: "" | "laptop" | "camera" | "ebike";
  amount: string;
}

interface Preset {
  id: string;
  title: string;
  tag: string;
  blurb: string;
  form: FormState;
}

const PERILS: { value: Peril; label: string }[] = [
  { value: "fire", label: "Fire" },
  { value: "theft", label: "Theft" },
  { value: "water_backup", label: "Water backup" },
  { value: "accidental_damage", label: "Accidental damage" },
  { value: "accidental_water", label: "Accidental water" },
  { value: "hail", label: "Hail" },
  { value: "windstorm", label: "Windstorm" },
  { value: "lightning", label: "Lightning" },
  { value: "explosion", label: "Explosion" },
  { value: "riot", label: "Riot / civil commotion" },
  { value: "vandalism", label: "Vandalism" },
  { value: "flood", label: "Flood / surface water" },
  { value: "mysterious_disappearance", label: "Mysterious disappearance" },
  { value: "intentional", label: "Intentional loss" },
];

const STATES: { value: ClaimState; label: string }[] = [
  { value: "TX", label: "Texas (TX)" },
  { value: "CA", label: "California (CA)" },
  { value: "WA", label: "Washington (WA)" },
  { value: "NY", label: "New York (NY)" },
  { value: "IL", label: "Illinois (IL)" },
];

const CATEGORIES: { value: ClaimCategory; label: string }[] = [
  { value: "general", label: "General property" },
  { value: "furniture", label: "Furniture" },
  { value: "electronics", label: "Electronics" },
  { value: "jewelry", label: "Jewelry / watches / furs" },
  { value: "money", label: "Money / securities" },
  { value: "documents", label: "Documents" },
];

const ENDORSEMENTS: { code: EndorsementCode; label: string; hint: string }[] = [
  { code: "E1", label: "Home business", hint: "Business property" },
  { code: "E2", label: "Scheduled electronics", hint: "Worldwide theft & accident" },
  { code: "E3", label: "Water backup", hint: "Sewer / sump overflow" },
];

const BASE_FORM: FormState = {
  description: "Aperture X2 camera kit stolen from a locked car outside a trailhead.",
  state: "TX",
  dwellingType: "house",
  stories: 2,
  endorsements: ["E2"],
  peril: "theft",
  location: "in_vehicle",
  businessUse: false,
  category: "electronics",
  scheduledKind: "camera",
  amount: "3200",
};

const PRESETS: Preset[] = [
  {
    id: "vehicle-theft",
    title: "Scheduled camera stolen from a car",
    tag: "Ambiguity witness",
    blurb: "E2 worldwide theft vs Exclusion X4.",
    form: BASE_FORM,
  },
  {
    id: "business-fire",
    title: "Home-office inventory destroyed by fire",
    tag: "Ambiguity witness",
    blurb: "$4,000 loss with E1 attached: replace or stack?",
    form: {
      description: "Home-office inventory destroyed in a kitchen fire.",
      state: "TX",
      dwellingType: "house",
      stories: 2,
      endorsements: ["E1"],
      peril: "fire",
      location: "residence",
      businessUse: true,
      category: "general",
      scheduledKind: "",
      amount: "4000",
    },
  },
  {
    id: "ca-two-story",
    title: "Water backup in a CA two-story apartment",
    tag: "State amendment",
    blurb: "CA-1 ¶3 caps E3 at $2,500; $500 deductible.",
    form: {
      description: "Sewer backup in a second-floor California apartment.",
      state: "CA",
      dwellingType: "apartment",
      stories: 2,
      endorsements: ["E3"],
      peril: "water_backup",
      location: "residence",
      businessUse: false,
      category: "general",
      scheduledKind: "",
      amount: "4000",
    },
  },
  {
    id: "ca-upper",
    title: "Water backup above the 2nd story in CA",
    tag: "State amendment",
    blurb: "CA-1 ¶2 removes E3 entirely for apartments above two stories.",
    form: {
      description: "Sewer backup in a fourth-floor California apartment.",
      state: "CA",
      dwellingType: "apartment",
      stories: 4,
      endorsements: ["E3"],
      peril: "water_backup",
      location: "residence",
      businessUse: false,
      category: "general",
      scheduledKind: "",
      amount: "4000",
    },
  },
  {
    id: "laptop-abroad",
    title: "Scheduled laptop stolen abroad",
    tag: "Clean E2 grant",
    blurb: "Scheduled value caps the payout; $100 deductible.",
    form: {
      description: "Summit 14 laptop stolen from a hotel room in Lisbon.",
      state: "NY",
      dwellingType: "apartment",
      stories: 3,
      endorsements: ["E2"],
      peril: "theft",
      location: "away",
      businessUse: false,
      category: "electronics",
      scheduledKind: "laptop",
      amount: "3000",
    },
  },
  {
    id: "laptop-fire",
    title: "Scheduled laptop destroyed in a fire",
    tag: "Scope edge",
    blurb: "E2 covers theft and accidental damage, not fire. Coverage C answers.",
    form: {
      description: "Scheduled laptop destroyed in a kitchen fire.",
      state: "TX",
      dwellingType: "house",
      stories: 1,
      endorsements: ["E2"],
      peril: "fire",
      location: "residence",
      businessUse: false,
      category: "electronics",
      scheduledKind: "laptop",
      amount: "2000",
    },
  },
  {
    id: "jewelry-theft",
    title: "Jewelry box taken in a break-in",
    tag: "Special sublimit",
    blurb: "Theft of jewelry is capped at $1,500 before the $250 deductible.",
    form: {
      description: "Jewelry box taken during an apartment break-in.",
      state: "IL",
      dwellingType: "apartment",
      stories: 4,
      endorsements: [],
      peril: "theft",
      location: "residence",
      businessUse: false,
      category: "jewelry",
      scheduledKind: "",
      amount: "2400",
    },
  },
  {
    id: "money-fire",
    title: "Cash lost in a kitchen fire",
    tag: "Below deductible",
    blurb: "Covered, but the $200 special limit sits below the $250 deductible.",
    form: {
      description: "Cash kept in a desk drawer lost in a kitchen fire.",
      state: "WA",
      dwellingType: "house",
      stories: 2,
      endorsements: [],
      peril: "fire",
      location: "residence",
      businessUse: false,
      category: "money",
      scheduledKind: "",
      amount: "500",
    },
  },
  {
    id: "ca-townhouse",
    title: "Water backup in a CA townhouse",
    tag: "Precedence boundary",
    blurb: "CA-1 names apartments only. A three-story townhouse keeps the full E3 limit.",
    form: {
      description: "Sewer backup in a three-story California townhouse.",
      state: "CA",
      dwellingType: "townhouse",
      stories: 3,
      endorsements: ["E3"],
      peril: "water_backup",
      location: "residence",
      businessUse: false,
      category: "general",
      scheduledKind: "",
      amount: "4500",
    },
  },
  {
    id: "e1-boundary",
    title: "E1 business loss at exactly $2,500",
    tag: "Threshold boundary",
    blurb: "At $2,500 the two readings agree. At $2,500.01 they diverge.",
    form: {
      description: "Home-office equipment damaged by fire, claimed at exactly $2,500.",
      state: "TX",
      dwellingType: "house",
      stories: 2,
      endorsements: ["E1"],
      peril: "fire",
      location: "residence",
      businessUse: true,
      category: "general",
      scheduledKind: "",
      amount: "2500",
    },
  },
];

function itemFor(kind: string) {
  return Object.values(SCHEDULED_ITEMS).find((i) => i.kind === kind);
}

function buildClaim(form: FormState): Claim {
  const parsed = Number.parseFloat(form.amount);
  const amount = Number.isFinite(parsed) ? Math.max(0, Math.round(parsed * 100)) : 0;
  const item = form.scheduledKind ? itemFor(form.scheduledKind) : undefined;
  return {
    id: "SIM-0001",
    policyNo: "HR-2026-0412",
    claimant: "Simulator",
    lossDate: "2026-12-08",
    reportedDate: "2026-12-10",
    description: form.description.trim() || "Simulated claim",
    state: form.state,
    dwellingType: form.dwellingType,
    stories: form.stories,
    endorsements: form.endorsements,
    peril: form.peril,
    location: form.location,
    businessUse: form.businessUse,
    category: form.category,
    scheduledItem: item ? { id: item.id, kind: item.kind, value: item.value, businessUse: form.businessUse } : undefined,
    amount,
    source: "manual",
  };
}

function OutcomePill({ decision }: { decision: "covered" | "denied" | "needs_review" }) {
  if (decision === "covered") return <span className="pill pill-green"><CheckCircle2 size={12} /> Covered</span>;
  if (decision === "denied") return <span className="pill pill-red"><XCircle size={12} /> Denied</span>;
  return <span className="pill pill-amber"><FileWarning size={12} /> Needs review</span>;
}

function roleStyles(role: string) {
  switch (role) {
    case "grant":
      return { dot: "bg-[var(--green)]", pill: "pill-green", label: "Grant" };
    case "exclude":
      return { dot: "bg-rose-400", pill: "pill-red", label: "Exclusion" };
    case "neutralized":
      return { dot: "bg-[var(--gold-2)]", pill: "pill-amber", label: "Neutralised" };
    case "limit":
      return { dot: "bg-[var(--blue)]", pill: "pill-blue", label: "Limit" };
    case "override":
      return { dot: "bg-[var(--blue)]", pill: "pill-blue", label: "Override" };
    default:
      return { dot: "bg-[var(--faint)]", pill: "pill-neutral", label: role };
  }
}

export function SimulatorView() {
  const { decisions, levers, resetLevers, openCount, composed } = useWorkspace();
  const [form, setForm] = useState<FormState>(BASE_FORM);
  const [activePreset, setActivePreset] = useState<string>("vehicle-theft");
  const [showRequest, setShowRequest] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const preset = PRESETS.find((p) => p.id === params.get("preset"));
    if (preset) {
      setForm(preset.form);
      setActivePreset(preset.id);
    }
  }, []);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setActivePreset("custom");
  };

  const applyPreset = (p: Preset) => {
    setForm(p.form);
    setActivePreset(p.id);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("preset", p.id);
      window.history.replaceState(null, "", url.toString());
    } catch {
      // ignore
    }
  };

  const toggleEndorsement = (code: EndorsementCode) => {
    setForm((prev) => ({
      ...prev,
      endorsements: prev.endorsements.includes(code) ? prev.endorsements.filter((e) => e !== code) : [...prev.endorsements, code],
    }));
    setActivePreset("custom");
  };

  const setScheduled = (kind: FormState["scheduledKind"]) => {
    setForm((prev) => {
      const item = kind ? itemFor(kind) : undefined;
      const wasNone = prev.scheduledKind === "";
      return {
        ...prev,
        scheduledKind: kind,
        category: kind ? "electronics" : prev.category,
        amount: item && (wasNone || prev.amount === "" || Number(prev.amount) === 0) ? String(item.value / 100) : prev.amount,
      };
    });
    setActivePreset("custom");
  };

  const claim = useMemo(() => buildClaim(form), [form]);
  const result = useMemo(() => evaluateSandboxClaim(claim, decisions, levers), [claim, decisions, levers]);
  const legacy = useMemo(() => evaluateLegacy(claim), [claim]);
  const explanation = useMemo(
    () => explainDisagreement(claim, result.decision, result.payout, legacy, decisions),
    [claim, result, legacy, decisions],
  );
  const leversActive = changedLevers(levers).length > 0;

  const tone =
    result.decision === "covered"
      ? { badge: "pill-green", amount: "text-[var(--green)]", glow: "from-emerald-400/[0.14]", icon: <CheckCircle2 size={20} /> }
      : result.decision === "denied"
        ? { badge: "pill-red", amount: "text-[var(--red)]", glow: "from-rose-400/[0.12]", icon: <XCircle size={20} /> }
        : { badge: "pill-amber", amount: "text-amber-300", glow: "from-amber-300/[0.16]", icon: <FileWarning size={20} /> };

  const g = result.appliedGrant;
  const formula =
    result.decision === "covered" && g
      ? `min(${usd(result.claimed)}, ${usd(g.capLimit)}) − ${usd(g.deductible)} = ${usd(result.payout)}`
      : null;

  const currentPreset = PRESETS.find((p) => p.id === activePreset);

  return (
    <div className="page-wrap">
      <PageHeader
        eyebrow="Deterministic kernel / Claims simulator"
        title="Change the facts. Watch the rules answer."
        description="Every evaluation runs in your browser on the same zero-dependency TypeScript kernel that powers the API and the golden suite. Adjust the claim, flip a recorded decision, or move an Impact Studio lever — the payout, trace and citations recompute immediately."
        actions={
          <>
            <span className="pill pill-green"><Sparkles size={11} /> 0 model calls · pure kernel</span>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                const p = currentPreset ?? PRESETS[0];
                applyPreset(p);
              }}
            >
              <RotateCcw size={14} /> Reset facts
            </button>
          </>
        }
      />

      {/* Preset rail */}
      <div className="mb-5">
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="eyebrow">Scenario presets</p>
          <span className="text-[11px] text-[var(--muted)]">Pick a witness, then edit any fact · {openCount} open decision{openCount === 1 ? "" : "s"} in force</span>
        </div>
        <div className="flex gap-2.5 overflow-x-auto pb-2 [scrollbar-width:thin]">
          {PRESETS.map((p) => {
            const active = p.id === activePreset;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className={`w-[212px] shrink-0 rounded-xl border px-3.5 py-3 text-left transition-all ${
                  active
                    ? "border-emerald-300/45 bg-emerald-300/[0.09] text-white shadow-[0_0_0_1px_rgba(52,211,153,.15),0_18px_40px_-24px_rgba(52,211,153,.4)]"
                    : "border-[var(--line)] bg-[var(--card)] hover:border-[var(--line-strong)] hover:bg-white/[0.06]"
                }`}
                aria-pressed={active}
              >
                <span className={`inline-block rounded-full px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.08em] ${active ? "bg-white/10 text-[#c9e6d7]" : p.tag === "Ambiguity witness" ? "bg-[var(--gold-bg)] text-amber-300" : "bg-[var(--paper)] text-[var(--muted)]"}`}>
                  {p.tag}
                </span>
                <span className={`mt-2 block text-[12.5px] font-bold leading-snug ${active ? "text-[#fbf8f1]" : "text-[var(--ink)]"}`}>{p.title}</span>
                <span className={`mt-1 block text-[10.5px] leading-snug ${active ? "text-[#eae4d7]/60" : "text-[var(--muted)]"}`}>{p.blurb}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        {/* ------------------------------------------------------- Claim form */}
        <section className="card h-fit overflow-hidden xl:col-span-4">
          <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
            <div>
              <h2 className="card-title">Claim facts</h2>
              <p className="mt-0.5 text-[11.5px] text-[var(--muted)]">{activePreset === "custom" || !currentPreset ? "Custom scenario" : currentPreset.title}</p>
            </div>
            <span className="pill pill-neutral font-mono">SIM-0001</span>
          </div>

          {leversActive && (
            <div className="flex items-start gap-2.5 border-b border-[var(--gold-line)] bg-[var(--gold-bg)] px-5 py-3 text-[11.5px] leading-snug text-amber-200/85">
              <SlidersHorizontal size={14} className="mt-0.5 shrink-0" />
              <div className="flex-1">
                <span className="font-bold">Impact Studio levers are active.</span> Payouts here reflect your sandbox rewrite, not the certified bundle.
                <div className="mt-1 flex flex-wrap gap-3">
                  <Link href="/workspace/impact" className="font-bold underline underline-offset-2">Open Impact Studio</Link>
                  <button type="button" onClick={resetLevers} className="font-bold underline underline-offset-2">Reset levers</button>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-4 p-5">
            <div>
              <label htmlFor="sim-desc" className="field-label">What happened</label>
              <textarea id="sim-desc" className="textarea !min-h-[68px]" rows={2} value={form.description} onChange={(e) => update("description", e.target.value)} maxLength={280} />
            </div>

            <div>
              <span className="field-label">Endorsements attached</span>
              <div className="grid gap-2">
                {ENDORSEMENTS.map((e) => {
                  const on = form.endorsements.includes(e.code);
                  return (
                    <button
                      key={e.code}
                      type="button"
                      onClick={() => toggleEndorsement(e.code)}
                      className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all ${on ? "border-[var(--green)] bg-[var(--mint)]/55" : "border-[var(--line)] bg-white/[0.035] hover:border-[var(--line-strong)]"}`}
                      aria-pressed={on}
                    >
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold ${on ? "bg-[var(--green)] text-[#f7f3e9]" : "bg-[var(--paper)] text-[var(--ink-2)]"}`}>{e.code}</span>
                      <span className="min-w-0 flex-1 leading-tight">
                        <span className="block text-[12.5px] font-bold text-[var(--ink)]">{e.label}</span>
                        <span className="block text-[10.5px] text-[var(--muted)]">{e.hint}</span>
                      </span>
                      <span className={`flex h-4.5 w-4.5 items-center justify-center rounded-full border ${on ? "border-[var(--green)] bg-[var(--green)] text-white" : "border-[var(--line-strong)]"}`}>
                        {on && <CheckCircle2 size={11} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="sim-peril" className="field-label">Cause of loss</label>
                <select id="sim-peril" className="select" value={form.peril} onChange={(e) => update("peril", e.target.value as Peril)}>
                  {PERILS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="sim-location" className="field-label">Where</label>
                <select id="sim-location" className="select" value={form.location} onChange={(e) => update("location", e.target.value as LossLocation)}>
                  <option value="residence">At residence</option>
                  <option value="away">Away</option>
                  <option value="in_vehicle">Unattended vehicle</option>
                </select>
              </div>
              <div>
                <label htmlFor="sim-state" className="field-label">State</label>
                <select id="sim-state" className="select" value={form.state} onChange={(e) => update("state", e.target.value as ClaimState)}>
                  {STATES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="sim-dwelling" className="field-label">Dwelling type</label>
                <select id="sim-dwelling" className="select" value={form.dwellingType} onChange={(e) => update("dwellingType", e.target.value as DwellingType)}>
                  <option value="house">House</option>
                  <option value="apartment">Apartment</option>
                  <option value="townhouse">Townhouse</option>
                </select>
              </div>
              <div>
                <label htmlFor="sim-stories" className="field-label">Building stories</label>
                <select id="sim-stories" className="select" value={form.stories} onChange={(e) => update("stories", Number(e.target.value))}>
                  {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="sim-category" className="field-label">Property category</label>
                <select id="sim-category" className="select" value={form.category} onChange={(e) => update("category", e.target.value as ClaimCategory)}>
                  {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="sim-scheduled" className="field-label">Scheduled item</label>
                <select id="sim-scheduled" className="select" value={form.scheduledKind} onChange={(e) => setScheduled(e.target.value as FormState["scheduledKind"])}>
                  <option value="">None</option>
                  <option value="laptop">Summit 14 laptop · $2,400</option>
                  <option value="camera">Aperture X2 camera kit · $3,200</option>
                  <option value="ebike">Volta City e-bike · $1,600</option>
                </select>
              </div>
              <div>
                <label htmlFor="sim-amount" className="field-label">Claimed amount (USD)</label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-[var(--muted)]">$</span>
                  <input id="sim-amount" type="number" min={0} step={50} className="input !pl-6" value={form.amount} onChange={(e) => update("amount", e.target.value)} />
                </div>
              </div>
            </div>

            <label className="check rounded-lg border border-[var(--line)] bg-white/[0.035] px-3 py-2.5">
              <input type="checkbox" checked={form.businessUse} onChange={(e) => update("businessUse", e.target.checked)} />
              <span>Used primarily for business, professional or occupational purposes</span>
            </label>

            {form.scheduledKind && (
              <p className="flex items-start gap-2 rounded-lg bg-[var(--paper)] px-3 py-2 text-[11px] leading-snug text-[var(--muted)]">
                <Info size={12} className="mt-0.5 shrink-0" />
                Scheduled value for this item is {usd(itemFor(form.scheduledKind)?.value ?? 0)}. E2 caps payment at the scheduled value or the claimed amount, whichever is lower.
              </p>
            )}
          </div>
        </section>

        {/* ---------------------------------------------------------- Results */}
        <div className="space-y-5 xl:col-span-8">
          {/* result card */}
          <section className="card relative overflow-hidden">
            <div className={`pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b ${tone.glow} to-transparent`} aria-hidden />
            <div className="relative border-b border-[var(--line)] px-5 py-4 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="card-title">Kernel ruling</h2>
                  <OutcomePill decision={result.decision} />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="pill pill-neutral font-mono">v{result.bundleVersion.length > 38 ? `${composed.version.split("+")[0]}${leversActive ? "+sandbox" : ""}${decisions && Object.keys(decisions).length > 0 ? " + decisions" : ""}` : result.bundleVersion}</span>
                  <span className="pill pill-green"><Sparkles size={10} /> 0 LLM calls</span>
                </div>
              </div>
            </div>

            <div className="relative grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_230px]">
              <div className="min-w-0">
                <div className="flex items-start gap-3">
                  <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${result.decision === "covered" ? "bg-[var(--mint)] text-emerald-300" : result.decision === "denied" ? "bg-[var(--red-bg)] text-[var(--red)]" : "bg-[var(--gold-bg)] text-amber-300"}`}>
                    {tone.icon}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-[25px] font-medium leading-[1.14] tracking-[-0.02em] text-[var(--ink)] sm:text-[28px]">{result.headline}</h3>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--muted)]">
                      {result.decision === "covered"
                        ? `${g?.label ?? "Coverage"} is active. The payout is capped by the effective limit, then reduced by the deductible.`
                        : result.decision === "denied"
                          ? "No active grant survives the applicable exclusions. The payout is $0."
                          : "An unresolved wording ambiguity controls the outcome. No coverage rules execute and no payout is computed."}
                    </p>
                  </div>
                </div>

                {formula && (
                  <div className="mt-4 rounded-xl border border-[var(--line)] bg-white/[0.035] px-4 py-3">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Payout arithmetic</p>
                    <p className="mt-1 font-mono text-[13px] font-semibold text-[var(--ink)]">{formula}</p>
                    <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <div className="rounded-lg bg-[var(--paper)] px-2.5 py-2">
                        <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">Claimed</p>
                        <p className="mt-0.5 font-mono text-[12px] font-bold">{usd(result.claimed)}</p>
                      </div>
                      <div className="rounded-lg bg-[var(--paper)] px-2.5 py-2">
                        <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">Grant limit</p>
                        <p className="mt-0.5 font-mono text-[12px] font-bold">{usd(g?.limit ?? 0)}</p>
                      </div>
                      <div className="rounded-lg bg-[var(--paper)] px-2.5 py-2">
                        <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">Effective limit</p>
                        <p className="mt-0.5 font-mono text-[12px] font-bold">{usd(g?.capLimit ?? 0)}</p>
                      </div>
                      <div className="rounded-lg bg-[var(--paper)] px-2.5 py-2">
                        <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">Deductible</p>
                        <p className="mt-0.5 font-mono text-[12px] font-bold">{usd(g?.deductible ?? 0)}</p>
                      </div>
                    </div>
                  </div>
                )}

                {result.ambiguity && (
                  <div className="mt-4 rounded-xl border border-[var(--gold-line)] bg-[var(--gold-bg)] p-4">
                    <div className="flex items-center gap-2">
                      <CircleAlert size={14} className="text-amber-300" />
                      <span className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-amber-300">Ambiguity gate fired · {result.ambiguity.id}</span>
                    </div>
                    <p className="mt-1.5 text-[13px] font-bold leading-snug text-[var(--ink)]">{result.ambiguity.title}</p>
                    <p className="mt-1 text-[12px] leading-relaxed text-amber-200/85">{result.ambiguity.question}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link href={`/workspace/decisions?focus=${result.ambiguity.id}`} className="btn btn-primary btn-sm">
                        <Gavel size={13} /> Record a reading <ArrowRight size={12} />
                      </Link>
                      <span className="inline-flex items-center text-[11px] font-semibold text-amber-300">Payout stays $0 until Product Counsel decides.</span>
                    </div>
                  </div>
                )}

                {result.capsApplied.length > 0 && (
                  <div className="mt-4">
                    <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Caps applied</p>
                    <div className="flex flex-wrap gap-1.5">
                      {result.capsApplied.map((c) => (
                        <span key={c.ruleId} className="pill pill-amber">{c.label}</span>
                      ))}
                    </div>
                  </div>
                )}

                {result.activeExclusions.length > 0 && (
                  <div className="mt-4">
                    <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Active exclusions</p>
                    <div className="flex flex-wrap gap-1.5">
                      {result.activeExclusions.map((e) => (
                        <Link key={e.ruleId} href={`/workspace/rules#${e.ruleId}`} className="pill pill-red">{e.label}</Link>
                      ))}
                    </div>
                  </div>
                )}

                {result.neutralizedExclusions.length > 0 && (
                  <div className="mt-4">
                    <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Exclusions neutralised</p>
                    <div className="flex flex-wrap gap-1.5">
                      {result.neutralizedExclusions.map((e) => (
                        <Link key={e.ruleId} href={`/workspace/rules#${e.ruleId}`} className="pill pill-amber"><CircleSlash size={11} /> {e.label} · by {e.by}</Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* payout panel */}
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--line)] bg-white/[0.035] p-4 lg:border-l-[var(--line)]">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.13em] text-[var(--muted)]">Payable to claimant</p>
                  <p className={`font-display mt-1.5 text-[48px] font-medium leading-none tracking-[-0.035em] tnum ${tone.amount}`}>{usd(result.payout)}</p>
                  <p className="mt-1 text-[11px] text-[var(--muted)]">of {usd(result.claimed)} claimed</p>
                </div>
                <div className="space-y-1.5 border-t border-[var(--line)] pt-3">
                  {result.gates.map((gate, i) => (
                    <p key={i} className="flex items-start gap-1.5 text-[10.5px] leading-snug text-[var(--muted)]">
                      <CheckCircle2 size={11} className="mt-0.5 shrink-0 text-[var(--green)]" /> {gate}
                    </p>
                  ))}
                </div>
              </div>
            </div>

            {/* legacy comparison */}
            <div className="relative flex flex-col gap-3 border-t border-[var(--line)] bg-[var(--card-2)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--paper-deep)] text-[var(--ink-2)]">
                  <FlaskConical size={14} />
                </span>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Legacy baseline · same facts</p>
                  <p className="mt-0.5 text-[12.5px] font-bold text-[var(--ink)]">
                    {legacy.decision === "paid" ? `Paid ${usd(legacy.payout)}` : "Denied ($0)"}
                    <span className="ml-2 font-semibold text-[var(--muted)]">{legacy.note}</span>
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[var(--muted)]"><span className="font-bold text-[var(--ink-2)]">{explanation.title}:</span> {explanation.detail}</p>
                </div>
              </div>
              <span className={`pill shrink-0 ${explanation.kind === "legacy_defect" ? "pill-red" : explanation.kind === "open_decision" ? "pill-amber" : explanation.kind === "decision_delta" ? "pill-blue" : explanation.kind === "none" ? "pill-green" : "pill-neutral"}`}>
                {explanation.kind === "none" ? "Agrees" : explanation.title}
              </span>
            </div>
          </section>

          {/* trace card */}
          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-5 py-4 sm:px-6">
              <div>
                <h2 className="card-title">Decision trace</h2>
                <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                  {result.decision === "needs_review" ? "Ambiguity gate stopped evaluation before coverage rules ran." : `${result.trace.length} rule${result.trace.length === 1 ? "" : "s"} matched and fired. Every effect is tied to its source wording.`}
                </p>
              </div>
              <span className="pill pill-neutral font-mono">{result.trace.length} rule{result.trace.length === 1 ? "" : "s"}</span>
            </div>

            {result.decision === "needs_review" ? (
              <div className="p-5 sm:p-6">
                <div className="flex items-start gap-3 rounded-xl border border-dashed border-[var(--gold-line)] bg-[var(--gold-bg)]/60 p-4">
                  <Gavel size={16} className="mt-0.5 shrink-0 text-amber-300" />
                  <div>
                    <p className="text-[12.5px] font-bold text-[var(--ink)]">Step 1 of the kernel is the ambiguity gate.</p>
                    <p className="mt-1 text-[12px] leading-relaxed text-[var(--muted)]">
                      Before any grant or exclusion can dispose of the claim, Rider checks every unresolved ambiguity trigger. A match routes the claim to a named human decision and records the clauses in tension:
                    </p>
                    <div className="mt-3 space-y-2">
                      {result.citations.map((c, i) => (
                        <div key={i} className="flex gap-2.5 rounded-lg border border-[var(--line)] bg-white/[0.035] p-3">
                          <span className="citation-chip shrink-0">{c.docId} · {c.sectionId}</span>
                          <p className="font-display text-[14px] italic leading-snug text-[var(--ink-2)]">“{c.quote}”</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-[11.5px] text-[var(--muted)]">Recorded rules armed after a decision:</span>
                  <span className="pill pill-green">Coverage grant</span>
                  <span className="pill pill-red">Exclusion</span>
                  <span className="pill pill-blue">Override</span>
                  <span className="pill pill-amber">Limits</span>
                </div>
              </div>
            ) : (
              <ol className="relative p-5 sm:p-6">
                <span className="absolute bottom-8 left-[33px] top-8 w-px bg-[var(--line)] sm:left-[35px]" aria-hidden />
                <div className="space-y-3">
                  {result.trace.map((t, i) => {
                    const style = roleStyles(t.role);
                    return (
                      <li key={`${t.ruleId}-${i}`} className="relative flex gap-3.5">
                        <span className={`relative z-10 mt-3 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-[var(--card)] ${style.dot}`}>
                          <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
                        </span>
                        <div className={`min-w-0 flex-1 rounded-xl border p-3.5 ${t.role === "not_applicable" ? "border-dashed border-[var(--line)] bg-transparent opacity-65" : "border-[var(--line)] bg-white/[0.035]"}`}>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`pill ${style.pill}`}>{style.label}</span>
                            <Link href={`/workspace/rules#${t.ruleId}`} className="font-mono text-[11px] font-bold text-[var(--ink)] hover:text-[var(--green)] hover:underline">{t.ruleId}</Link>
                            {t.decisionId && <span className="pill pill-amber">decision · {t.decisionId.replace("amb-", "")}</span>}
                            <span className="ml-auto font-mono text-[10px] text-[var(--faint)]">step {i + 1}</span>
                          </div>
                          <p className="mt-1.5 text-[13px] font-bold leading-snug text-[var(--ink)]">{t.ruleTitle}</p>
                          <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--muted)]">{t.effect}</p>
                          {t.sources.length > 0 && (
                            <div className="mt-2.5 space-y-1.5 border-t border-[var(--line)] pt-2.5">
                              {t.sources.slice(0, 2).map((c, j) => (
                                <div key={j} className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-2.5">
                                  <span className="citation-chip w-fit shrink-0">{c.docId} · {c.sectionId}</span>
                                  <p className="font-display text-[13.5px] italic leading-snug text-[var(--ink-2)]">“{c.quote}”</p>
                                </div>
                              ))}
                              {t.sources.length > 2 && <p className="text-[10.5px] text-[var(--faint)]">+ {t.sources.length - 2} more citation{t.sources.length - 2 === 1 ? "" : "s"} in the rulebook</p>}
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </div>
              </ol>
            )}

            <div className="border-t border-[var(--line)] bg-[var(--card-2)] px-5 py-3 sm:px-6">
              <button type="button" onClick={() => setShowRequest((s) => !s)} className="flex w-full items-center justify-between gap-2 text-left text-[11.5px] font-bold text-[var(--ink-2)]">
                <span className="inline-flex items-center gap-1.5"><Info size={13} /> Reproduce this ruling with the public API</span>
                <ChevronDown size={14} className={`transition-transform ${showRequest ? "rotate-180" : ""}`} />
              </button>
              {showRequest && (
                <pre className="code-block mt-3 overflow-x-auto !text-[10.5px]">{`curl -X POST /api/evaluate \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify({ claim, decisions, ...(leversActive ? { levers } : {}) }, null, 2).replace(/\n/g, "\n  ")}'`}</pre>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
