import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Bot,
  Braces,
  Check,
  CircleDot,
  FileCheck2,
  FileText,
  GitBranch,
  GitFork,
  LockKeyhole,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Split,
  Terminal,
  X,
} from "lucide-react";
import { BrandLockup, BrandMark } from "@/components/Brand";
import { HeroDecision } from "@/components/landing/HeroDecision";
import { Reveal } from "@/components/landing/Reveal";
import { AGENTS } from "@/agents/types";
import { AMBIGUITIES, BASE_RULES } from "@/core/bundle";
import { GOLDEN_CASES } from "@/core/claims";
import { ALL_SECTIONS, POLICY_DOCUMENTS } from "@/core/policy";
import { runMutations } from "@/core/mutate";
import { checkCitations } from "@/core/verifyHelp";
import { SITE } from "@/lib/site";

const AGENT_ICONS = [FileText, GitBranch, Braces, ShieldAlert, ShieldCheck, FileCheck2];
const AGENT_ACCENTS = [
  { bg: "rgba(52,211,153,.14)", fg: "#6ee7b7" },
  { bg: "rgba(34,211,238,.14)", fg: "#67e8f9" },
  { bg: "rgba(167,139,250,.14)", fg: "#c4b5fd" },
  { bg: "rgba(251,191,36,.14)", fg: "#fcd34d" },
  { bg: "rgba(52,211,153,.14)", fg: "#6ee7b7" },
  { bg: "rgba(148,163,184,.14)", fg: "#cbd5e1" },
];

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Rider — Policy compiler with proof",
  applicationCategory: "BusinessApplication",
  applicationSubCategory: "Insurance policy implementation and verification",
  operatingSystem: "Web",
  url: SITE.demo,
  codeRepository: SITE.github,
  license: "https://opensource.org/license/mit",
  isAccessibleForFree: true,
  description:
    "Six-agent compiler that turns insurance wording into citation-locked executable coverage rules, attacks them with counterexamples, and certifies the result. Claims run on a deterministic TypeScript kernel with zero model calls.",
  featureList: [
    "Verbatim citation-locked coverage rules",
    "Seeded mutation testing and golden claim suite",
    "Explicit ambiguity gate with versioned human resolutions",
    "Deterministic SHA-256 implementation certificate",
    "Zero-LLM claim evaluation kernel",
    "Interactive claims simulator and Impact Studio",
  ],
};

export default function LandingPage() {
  const allRules = [...BASE_RULES, ...AMBIGUITIES.flatMap((a) => a.options.flatMap((o) => o.resolutionRules))];
  const citations = checkCitations(allRules);
  const mutation = runMutations();
  const operative = ALL_SECTIONS.filter((s) => s.kind === "operative").length;
  const openOptions = AMBIGUITIES.reduce((n, a) => n + a.options.length, 0);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#060913] text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA).replace(/</g, "\\u003c") }}
      />

      {/* ambient background */}
      <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden>
        <div className="absolute inset-0 rule-grid opacity-50 [mask-image:radial-gradient(ellipse_80%_60%_at_50%_0%,black,transparent)]" />
        <div className="absolute -top-40 left-1/2 h-[620px] w-[1100px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(52,211,153,.16),transparent)]" />
        <div className="absolute right-[-200px] top-[380px] h-[520px] w-[720px] rounded-full bg-[radial-gradient(closest-side,rgba(99,102,241,.13),transparent)]" />
        <div className="absolute bottom-[-260px] left-[-180px] h-[620px] w-[820px] rounded-full bg-[radial-gradient(closest-side,rgba(34,211,238,.09),transparent)]" />
      </div>

      {/* ------------------------------------------------------------ Nav */}
      <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#060913]/75 backdrop-blur-xl">
        <div className="landing-wrap landing-nav">
          <Link href="/" aria-label="Rider home">
            <BrandLockup />
          </Link>
          <nav className="hidden items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.03] p-1 text-[12.5px] font-semibold text-slate-300 md:flex">
            {[
              ["#why", "Why Rider"],
              ["#how", "How it works"],
              ["#agents", "Agents"],
              ["#architecture", "Architecture"],
            ].map(([href, label]) => (
              <a key={href} href={href} className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-white/[0.07] hover:text-white">
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <span className="hidden sm:block">
              <a
                href={SITE.github}
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost btn-sm"
                aria-label="Rider on GitHub"
              >
                <GitFork size={14} /> GitHub
              </a>
            </span>
            <Link href="/workspace" className="btn btn-primary btn-sm sm:h-[38px] sm:px-4">
              Open workspace <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      {/* ----------------------------------------------------------- Hero */}
      <section className="relative overflow-hidden">
        <div className="landing-wrap relative grid items-center gap-14 pb-24 pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:pb-32 lg:pt-20">
          <div className="animate-rise">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-2xl border border-white/[0.09] bg-white/[0.035] p-1.5 pr-3.5 text-[11px] font-semibold text-slate-300 backdrop-blur sm:rounded-full sm:py-1">
              <span className="rounded-full bg-gradient-to-r from-emerald-300 to-cyan-300 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#03130f]">
                Zyrelyx Global AI Hackathon 2026
              </span>
              <span>Insurance infrastructure track</span>
            </div>

            <h1 className="hero-title mt-7 text-white">
              Insurance wording, compiled into rules a machine can <em>defend.</em>
            </h1>

            <p className="hero-sub mt-6">
              Rider&apos;s six-agent compiler turns policy forms, endorsements and state amendments into citation-locked executable rules, attacks them with counterexamples, and issues a reproducible certificate. Claims then run on a deterministic kernel —{" "}
              <strong className="font-semibold text-white">no model in the decision path.</strong>
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/workspace" className="btn btn-primary btn-lg">
                Open the live workspace <ArrowRight size={16} />
              </Link>
              <Link href="/workspace/certificate" className="btn btn-secondary btn-lg">
                <Award size={16} /> View a live certificate
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] font-semibold text-slate-400">
              <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-emerald-300" /> No sign-up</span>
              <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-emerald-300" /> Real kernel, not a video</span>
              <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-emerald-300" /> Synthetic demo policy</span>
            </div>
          </div>

          <div className="animate-rise [animation-delay:120ms]">
            <HeroDecision />
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------- Proof strip */}
      <section className="relative border-y border-white/[0.07] bg-white/[0.018]">
        <div className="landing-wrap grid grid-cols-2 gap-y-8 py-10 sm:grid-cols-4">
          {[
            { value: `${GOLDEN_CASES.length}`, label: "golden claims passing", sub: "boundaries, precedence, ambiguity" },
            { value: `${mutation.killed}/${mutation.total}`, label: "seeded rule mutants killed", sub: "deductibles, limits, exclusions" },
            { value: `${citations.total}`, label: "verbatim citations locked", sub: `across ${allRules.length} compiled rules` },
            { value: "0", label: "LLM calls per claim", sub: "pure TypeScript kernel" },
          ].map((s, i) => (
            <Reveal key={s.label} delay={i * 0.06} className={`px-2 sm:px-6 ${i > 0 ? "sm:border-l sm:border-white/[0.07]" : ""}`}>
              <p className="font-display text-[40px] font-semibold leading-none tracking-[-0.04em] text-white tnum">{s.value}</p>
              <p className="mt-2.5 text-[12px] font-bold text-slate-200">{s.label}</p>
              <p className="text-[11px] text-slate-500">{s.sub}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ----------------------------------------------------------- Why */}
      <section id="why" className="landing-wrap scroll-mt-24 py-24 lg:py-32">
        <div className="grid gap-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-20">
          <Reveal>
            <p className="eyebrow">The gap isn&apos;t intelligence. It&apos;s proof.</p>
            <h2 className="font-display mt-4 text-[38px] font-semibold leading-[1.04] tracking-[-0.035em] text-white sm:text-[50px]">
              A policy is software. Most carriers still run it on <em className="text-gradient not-italic">assumptions.</em>
            </h2>
            <p className="mt-6 max-w-[500px] text-[15px] leading-relaxed text-slate-400">
              A clause changes. A state amendment lands. Someone hard-codes &ldquo;$2,500 replaces $500&rdquo; into a legacy script, and a thousand claims quietly inherit that guess. Auditors see the payout; nobody can see the reading behind it.
            </p>
            <p className="mt-4 max-w-[500px] text-[15px] leading-relaxed text-slate-400">
              Bolting a chatbot onto a policy PDF doesn&apos;t fix that. It adds a second source of uncertainty. Rider does the opposite: it compiles wording into rules that can be cited, attacked, versioned and — when the wording genuinely conflicts — escalated to a named human.
            </p>
            <Link href="/workspace/counterexamples" className="btn btn-secondary mt-8">
              See the counterexamples it finds <ArrowUpRight size={15} />
            </Link>
          </Reveal>

          <div className="space-y-4">
            {[
              {
                n: "01",
                icon: FileText,
                title: "Wording drifts faster than code",
                body: "Endorsements amend, replace and contradict each other. A rate table buried in code has no way to say which sentence it came from.",
              },
              {
                n: "02",
                icon: Split,
                title: "Legacy scripts hide the interpretation",
                body: "When E1 says the most we pay is $2,500 under this endorsement, does it replace the $500 base cap or stack on it? A hard-coded number decides silently.",
              },
              {
                n: "03",
                icon: LockKeyhole,
                title: "A payout without a proof is a liability",
                body: "Regulators, carriers and courts need reproducibility. The same claim, bundle version and decision record must always produce the same cent-exact answer.",
              },
            ].map((item, i) => (
              <Reveal key={item.n} delay={i * 0.08}>
                <div className="group card relative flex gap-5 overflow-hidden p-6 transition-all hover:-translate-y-0.5 hover:border-white/[0.16]">
                  <div className="pointer-events-none absolute -right-20 -top-20 h-40 w-40 rounded-full bg-emerald-400/[0.07] blur-2xl transition-opacity group-hover:opacity-100 sm:opacity-0" />
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-300/20 bg-emerald-300/10 text-emerald-300">
                    <item.icon size={19} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-[10.5px] font-bold text-slate-500">{item.n}</span>
                      <h3 className="text-[14.5px] font-semibold tracking-[-0.01em] text-white">{item.title}</h3>
                    </div>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-slate-400">{item.body}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- How */}
      <section id="how" className="relative scroll-mt-20 border-y border-white/[0.06] bg-[#070c18] py-24 lg:py-32">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-300/40 to-transparent" aria-hidden />
        <div className="landing-wrap">
          <Reveal className="max-w-[760px]">
            <p className="eyebrow">One loop · three verbs</p>
            <h2 className="font-display mt-4 text-[38px] font-semibold leading-[1.04] tracking-[-0.035em] text-white sm:text-[50px]">
              Compile. Counterexample. <em className="text-gradient not-italic">Certify.</em>
            </h2>
            <p className="mt-5 text-[15px] leading-relaxed text-slate-400">
              Every clause becomes a typed rule with a verbatim quote. Every rule is mutated to see whether the test suite notices. Every open question is pre-compiled into bounded options and held for a human.
            </p>
          </Reveal>

          <div className="mt-14 grid gap-5 lg:grid-cols-3">
            {/* Compile */}
            <Reveal delay={0}>
              <article className="card group flex h-full flex-col overflow-hidden transition-all hover:border-white/[0.15]">
                <div className="border-b border-white/[0.07] bg-white/[0.025] px-5 py-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2.5 text-[12.5px] font-bold text-white">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-300/15 font-mono text-[10px] text-emerald-300">01</span>
                      Compile
                    </span>
                    <span className="pill pill-green">21/21 clauses</span>
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[13px] leading-relaxed text-slate-400">
                    Reader and Librarian read the forms. The deterministic Compiler lowers every operative clause into a typed grant, exclusion, limit or override — each one pinned to its source words.
                  </p>
                  <div className="mt-6 space-y-2.5">
                    <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="citation-chip">E3 · E3-I</span>
                        <span className="font-mono text-[10px] text-slate-500">source</span>
                      </div>
                      <p className="font-display mt-2.5 text-[14px] italic leading-snug text-slate-300">
                        &ldquo;This coverage <mark className="rider-mark">replaces Exclusion X2</mark> of the Base Form.&rdquo;
                      </p>
                    </div>
                    <div className="flex justify-center text-slate-600"><ArrowRight size={14} className="rotate-90" /></div>
                    <div className="rounded-xl border border-emerald-300/20 bg-[#040912] p-4 font-mono text-[11px] leading-relaxed">
                      <p><span className="text-amber-300">rule</span> <span className="text-slate-100">e3_water_backup</span> <span className="text-emerald-300">[grant]</span></p>
                      <p className="text-slate-400">when has(&quot;E3&quot;) &amp;&amp; peril == &quot;water_backup&quot;</p>
                      <p className="text-slate-400">limit $5,000 · deductible $500</p>
                      <p className="text-cyan-300">neutralizes base_excl_water_backup</p>
                    </div>
                  </div>
                </div>
              </article>
            </Reveal>

            {/* Counterexample */}
            <Reveal delay={0.08}>
              <article className="card group flex h-full flex-col overflow-hidden transition-all hover:border-white/[0.15]">
                <div className="border-b border-white/[0.07] bg-white/[0.025] px-5 py-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2.5 text-[12.5px] font-bold text-white">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-300/15 font-mono text-[10px] text-amber-300">02</span>
                      Counterexample
                    </span>
                    <span className="pill pill-amber">2 open questions</span>
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[13px] leading-relaxed text-slate-400">
                    The Adversary mutates every rule and hunts for claims where the wording supports two answers. The kernel refuses to break the tie. A named reviewer records the reading, and it becomes versioned executable logic.
                  </p>
                  <div className="mt-6 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-slate-400">Witness · Scheduled camera stolen from car</p>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <div className="rounded-lg border border-emerald-300/20 bg-emerald-300/[0.08] p-2.5">
                        <p className="text-[10.5px] font-bold text-emerald-300">E2 controls</p>
                        <p className="font-display mt-1 text-[26px] font-semibold leading-none text-white tnum">$3,100</p>
                        <p className="mt-1 text-[10.5px] text-slate-400">$3,200 − $100</p>
                      </div>
                      <div className="rounded-lg border border-rose-300/20 bg-rose-300/[0.08] p-2.5">
                        <p className="text-[10.5px] font-bold text-rose-300">Exclusion X4 controls</p>
                        <p className="font-display mt-1 text-[26px] font-semibold leading-none text-white tnum">$0</p>
                        <p className="mt-1 text-[10.5px] text-slate-400">claim denied</p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-2 border-t border-white/[0.07] pt-3 text-[11.5px] font-bold text-amber-300">
                      <CircleDot size={13} /> Until decided: needs review, $0 paid.
                    </div>
                  </div>
                </div>
              </article>
            </Reveal>

            {/* Certify */}
            <Reveal delay={0.16}>
              <article className="card group flex h-full flex-col overflow-hidden transition-all hover:border-white/[0.15]">
                <div className="border-b border-white/[0.07] bg-white/[0.025] px-5 py-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2.5 text-[12.5px] font-bold text-white">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-cyan-300/15 font-mono text-[10px] text-cyan-300">03</span>
                      Certify
                    </span>
                    <span className="pill pill-green">6/6 gates</span>
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[13px] leading-relaxed text-slate-400">
                    The independent Verifier recomputes schema, citation lock, clause accounting, golden claims, mutation score and ambiguity routing. Scribe writes the memo. The certificate hashes the rules and decision record.
                  </p>
                  <div className="relative mt-6 overflow-hidden rounded-xl border border-amber-300/25 bg-[linear-gradient(150deg,rgba(251,191,36,.12),rgba(251,191,36,.02))] p-4">
                    <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full border border-amber-300/20" aria-hidden />
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-amber-300">Certificate of coverage logic</p>
                        <p className="font-display mt-1 text-[21px] font-semibold leading-tight text-white">Harbor Renters 2026</p>
                        <p className="mt-0.5 font-mono text-[10.5px] text-amber-200/70">bundle 1.4.0 · {allRules.length} rules</p>
                      </div>
                      <Award size={30} className="shrink-0 text-amber-300" />
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-amber-300/15 pt-3 text-[11px] font-semibold text-slate-300">
                      <span className="inline-flex items-center gap-1.5"><Check size={12} className="text-emerald-300" /> {citations.total} quotes verified</span>
                      <span className="inline-flex items-center gap-1.5"><Check size={12} className="text-emerald-300" /> {GOLDEN_CASES.length}/{GOLDEN_CASES.length} claims pass</span>
                      <span className="inline-flex items-center gap-1.5"><Check size={12} className="text-emerald-300" /> {mutation.total}/{mutation.total} mutants killed</span>
                      <span className="inline-flex items-center gap-1.5"><Check size={12} className="text-emerald-300" /> {openOptions} pre-built options</span>
                    </div>
                  </div>
                </div>
              </article>
            </Reveal>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------- Agents */}
      <section id="agents" className="landing-wrap scroll-mt-24 py-24 lg:py-32">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <Reveal className="max-w-[720px]">
            <p className="eyebrow">Six agents · one boundary</p>
            <h2 className="font-display mt-4 text-[38px] font-semibold leading-[1.04] tracking-[-0.035em] text-white sm:text-[50px]">
              Models read and challenge. <em className="text-gradient not-italic">Deterministic code proves.</em>
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="rounded-2xl border border-white/[0.09] bg-white/[0.03] px-4 py-3.5 text-[12px] leading-relaxed text-slate-400 backdrop-blur md:max-w-[280px]">
            <span className="font-bold text-white">At claim time, none of these agents run.</span> The decision path is pure TypeScript with no network, randomness or wall-clock reads.
          </Reveal>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {AGENTS.map((agent, i) => {
            const Icon = AGENT_ICONS[i];
            const accent = AGENT_ACCENTS[i];
            return (
              <Reveal key={agent.id} delay={(i % 3) * 0.07}>
                <article className="agent-node flex h-full flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.06]" style={{ background: accent.bg, color: accent.fg }}>
                      <Icon size={18} />
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">0{i + 1}</span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <h3 className="font-display text-[24px] font-semibold leading-none tracking-[-0.025em] text-white">{agent.name}</h3>
                    <span className="text-[11px] font-semibold text-slate-400">{agent.role}</span>
                  </div>
                  <p className="mt-2.5 flex-1 text-[12.5px] leading-relaxed text-slate-400">{agent.blurb}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-white/[0.07] pt-3">
                    <span className={`pill ${agent.mode === "Tools only" ? "pill-neutral" : "pill-green"}`}>
                      {agent.mode === "Tools only" ? <Braces size={10} /> : <Sparkles size={10} />}
                      {agent.mode === "Tools only" ? "Deterministic" : agent.mode === "Hybrid" ? "LLM + deterministic tools" : "LLM + tools"}
                    </span>
                    {agent.tools.slice(0, 2).map((t) => (
                      <span key={t} className="font-mono text-[10px] text-slate-500">{t}</span>
                    ))}
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* --------------------------------------------------- Architecture */}
      <section id="architecture" className="scroll-mt-20 px-4 pb-24 sm:px-6 lg:pb-32">
        <Reveal className="mx-auto max-w-[1160px]">
          <div className="relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-[linear-gradient(160deg,#0b1326_0%,#060b16_70%)] p-7 shadow-[0_60px_120px_-60px_rgba(0,0,0,.9)] sm:p-10 lg:p-14">
            <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-cyan-400/[0.09] blur-3xl" aria-hidden />
            <div className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-emerald-400/[0.08] blur-3xl" aria-hidden />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-300/50 to-transparent" aria-hidden />

            <div className="relative grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
              <div>
                <p className="eyebrow">Architecture for audit</p>
                <h2 className="font-display mt-4 text-[36px] font-semibold leading-[1.06] tracking-[-0.035em] text-white sm:text-[46px]">
                  Every payout comes with its <em className="text-gradient not-italic">receipts.</em>
                </h2>
                <p className="mt-5 max-w-[480px] text-[14px] leading-relaxed text-slate-400">
                  Rider separates four things that legacy policy administration glues together: the wording, the compiled rulebook, the human interpretation record, and the claim decision. Change one and the certificate hash changes.
                </p>

                <div className="mt-9 space-y-5">
                  {[
                    { icon: Braces, title: "Total predicate DSL", body: "Grants, exclusions, caps, overrides and ambiguity triggers are serialisable JSON predicates with no side effects." },
                    { icon: LockKeyhole, title: "Citation lock", body: "Every quote is checked character-for-character against its cited section. A paraphrased citation fails the compile." },
                    { icon: GitFork, title: "Mutation-tested rulebook", body: `Each rule dimension is mutated one at a time. The suite must kill ${mutation.total}/${mutation.total} mutants before the bundle can certify.` },
                    { icon: Scale, title: "Decisions are code, not folklore", body: "A reviewer picks a pre-compiled option and signs a rationale. Resolution rules enter the bundle under a new version." },
                  ].map((item) => (
                    <div key={item.title} className="flex gap-4">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-300/15 bg-emerald-300/[0.08] text-emerald-300">
                        <item.icon size={16} />
                      </span>
                      <div>
                        <h3 className="text-[13.5px] font-bold text-white">{item.title}</h3>
                        <p className="mt-1 text-[12.5px] leading-relaxed text-slate-400">{item.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#040810] shadow-[0_30px_60px_-30px_rgba(0,0,0,.9)]">
                  <div className="flex items-center justify-between border-b border-white/[0.07] bg-white/[0.025] px-4 py-3">
                    <span className="inline-flex items-center gap-2 font-mono text-[10.5px] text-slate-400"><Terminal size={12} className="text-emerald-300" /> POST /api/evaluate</span>
                    <span className="pill pill-dark">llmCalls: 0</span>
                  </div>
                  <pre className="code-block !rounded-none !border-0 !bg-transparent !p-4 text-[11px]">{`{
  "claim": {
    "state": "CA", "dwellingType": "apartment", "stories": 2,
    "endorsements": ["E3"], "peril": "water_backup",
    "amount": 400000
  }
}`}</pre>
                  <div className="border-t border-white/[0.07] bg-emerald-300/[0.035] px-4 py-3.5">
                    <p className="font-mono text-[10.5px] leading-relaxed text-emerald-200/90">
                      → covered · payout <span className="font-bold text-amber-300">$2,000.00</span> · grant e3_water_backup
                      <br />
                      → limit $5,000 capped at $2,500 by CA-1 ¶3
                      <br />
                      → min(400000, 250000) − 50000 = 200000
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Before Rider</p>
                    <div className="mt-3 space-y-2 text-[12px] text-slate-400">
                      <p className="flex gap-2"><X size={13} className="mt-0.5 shrink-0 text-rose-300" /> Legacy script ignores CA-1 and pays $4,500</p>
                      <p className="flex gap-2"><X size={13} className="mt-0.5 shrink-0 text-rose-300" /> Assumption is invisible in the payout</p>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-emerald-300/20 bg-emerald-300/[0.06] p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-300">With Rider</p>
                    <div className="mt-3 space-y-2 text-[12px] text-slate-200">
                      <p className="flex gap-2"><Check size={13} className="mt-0.5 shrink-0 text-emerald-300" /> State amendment compiles as a cap rule</p>
                      <p className="flex gap-2"><Check size={13} className="mt-0.5 shrink-0 text-emerald-300" /> Every dollar traced to CA-1 ¶3 and E3 ¶2–3</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-[11px] font-semibold text-slate-500">
                  <span className="inline-flex items-center gap-1.5"><Bot size={12} /> Groq compile agents</span>
                  <span className="inline-flex items-center gap-1.5"><Braces size={12} /> TypeScript kernel</span>
                  <span className="inline-flex items-center gap-1.5"><GitFork size={12} /> Next.js on Vercel</span>
                  <span className="inline-flex items-center gap-1.5"><LockKeyhole size={12} /> Optional Turso checkpoints</span>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* --------------------------------------------------------- CTA */}
      <section className="landing-wrap pb-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-[28px] border border-white/[0.09] bg-[linear-gradient(140deg,rgba(52,211,153,.12),rgba(34,211,238,.06)_45%,rgba(99,102,241,.1))] px-7 py-14 text-center sm:px-12">
            <div className="pointer-events-none absolute inset-0 rule-grid opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" aria-hidden />
            <div className="pointer-events-none absolute left-1/2 top-0 h-56 w-[560px] -translate-x-1/2 rounded-full bg-emerald-400/20 blur-3xl" aria-hidden />
            <div className="relative mx-auto max-w-[680px]">
              <div className="flex justify-center"><BrandMark size={46} /></div>
              <h2 className="font-display mt-6 text-[36px] font-semibold leading-[1.04] tracking-[-0.035em] text-white sm:text-[48px]">
                Try the claim that breaks a <em className="text-gradient not-italic">legacy script.</em>
              </h2>
              <p className="mx-auto mt-4 max-w-[540px] text-[14.5px] leading-relaxed text-slate-300">
                Open the workspace, pick a witness claim, and step through the rule trace, the open decision, and the state amendment that changes the payout. Then move a lever and watch all 120 claims re-price instantly.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link href="/workspace" className="btn btn-primary btn-lg">
                  Open the live workspace <ArrowRight size={16} />
                </Link>
                <Link href="/workspace/impact" className="btn btn-secondary btn-lg">
                  <Sparkles size={16} /> Open Impact Studio
                </Link>
              </div>
              <p className="mt-6 text-[11.5px] text-slate-400">
                Harbor Renters 2026 is a synthetic product written for this build. Rider demonstrates implementation fidelity — it is not legal advice.
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* -------------------------------------------------------- Footer */}
      <footer className="border-t border-white/[0.07] bg-[#04070f]">
        <div className="landing-wrap flex flex-col gap-8 py-12 md:flex-row md:items-start md:justify-between">
          <div className="max-w-[330px]">
            <BrandLockup />
            <p className="mt-4 text-[12px] leading-relaxed text-slate-500">
              Policy compiler with proof. Built for the {SITE.hackathon}, December 2026. Original work; synthetic Harbor wording authored for this project.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-12 gap-y-7 text-[12.5px] sm:grid-cols-3">
            <div>
              <p className="eyebrow mb-3">Product</p>
              <ul className="space-y-2 font-medium text-slate-400">
                <li><Link href="/workspace" className="transition-colors hover:text-white">Workspace</Link></li>
                <li><Link href="/workspace/simulator" className="transition-colors hover:text-white">Claims simulator</Link></li>
                <li><Link href="/workspace/impact" className="transition-colors hover:text-white">Impact studio</Link></li>
                <li><Link href="/workspace/certificate" className="transition-colors hover:text-white">Certificate</Link></li>
              </ul>
            </div>
            <div>
              <p className="eyebrow mb-3">Proof</p>
              <ul className="space-y-2 font-medium text-slate-400">
                <li><Link href="/workspace/counterexamples" className="transition-colors hover:text-white">Counterexamples</Link></li>
                <li><Link href="/workspace/compile" className="transition-colors hover:text-white">Compile run</Link></li>
                <li><Link href="/workspace/decisions" className="transition-colors hover:text-white">Decision register</Link></li>
                <li><a href="/api/health" className="transition-colors hover:text-white">Health endpoint</a></li>
              </ul>
            </div>
            <div>
              <p className="eyebrow mb-3">Code &amp; docs</p>
              <ul className="space-y-2 font-medium text-slate-400">
                <li><a href={SITE.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 transition-colors hover:text-white">GitHub <ArrowUpRight size={12} /></a></li>
                <li><a href={`${SITE.github}#readme`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 transition-colors hover:text-white">Architecture <ArrowUpRight size={12} /></a></li>
                <li><a href={`${SITE.github}/blob/main/docs/SUBMISSION.md`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 transition-colors hover:text-white">Setup <ArrowUpRight size={12} /></a></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="landing-wrap flex flex-col gap-2 border-t border-white/[0.06] py-5 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Rider. Synthetic data only. Not an insurance product, not legal advice.</span>
          <span className="font-mono">v0.1 · {POLICY_DOCUMENTS.length} forms · {ALL_SECTIONS.length} sections · {operative} operative</span>
        </div>
      </footer>
    </div>
  );
}
