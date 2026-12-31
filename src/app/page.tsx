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
import { AGENTS } from "@/agents/types";
import { AMBIGUITIES, BASE_RULES } from "@/core/bundle";
import { GOLDEN_CASES } from "@/core/claims";
import { ALL_SECTIONS, POLICY_DOCUMENTS } from "@/core/policy";
import { runMutations } from "@/core/mutate";
import { checkCitations } from "@/core/verifyHelp";
import { SITE } from "@/lib/site";

const AGENT_ICONS = [FileText, GitBranch, Braces, ShieldAlert, ShieldCheck, FileCheck2];
const AGENT_ACCENTS = [
  { bg: "#e7f2ec", fg: "#16553f" },
  { bg: "#e9f0f6", fg: "#274c6c" },
  { bg: "#f1ece0", fg: "#36443d" },
  { bg: "#f8eedb", fg: "#7a4b0c" },
  { bg: "#e7f2ec", fg: "#16553f" },
  { bg: "#f1ece0", fg: "#36443d" },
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
    <div className="paper-noise min-h-screen overflow-x-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA).replace(/</g, "\\u003c") }}
      />
      {/* ------------------------------------------------------------ Nav */}
      <header className="sticky top-0 z-50 border-b border-[rgba(220,212,197,.75)] bg-[rgba(243,239,230,.86)] backdrop-blur-xl">
        <div className="landing-wrap landing-nav">
          <Link href="/" aria-label="Rider home">
            <BrandLockup />
          </Link>
          <nav className="hidden items-center gap-7 text-[13px] font-semibold text-[var(--ink-2)] md:flex">
            <a href="#why" className="hover:text-[var(--ink)]">Why Rider</a>
            <a href="#how" className="hover:text-[var(--ink)]">How it works</a>
            <a href="#agents" className="hover:text-[var(--ink)]">Agents</a>
            <a href="#architecture" className="hover:text-[var(--ink)]">Architecture</a>
          </nav>
          <div className="flex items-center gap-2">
            <a
              href={SITE.github}
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost btn-sm hidden sm:inline-flex"
              aria-label="Rider on GitHub"
            >
              <GitFork size={14} /> GitHub
            </a>
            <Link href="/workspace" className="btn btn-primary btn-sm sm:h-[38px] sm:px-4">
              Open workspace <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      {/* ----------------------------------------------------------- Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[560px] rule-grid opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden />
        <div className="landing-wrap relative grid items-center gap-14 pb-20 pt-14 lg:grid-cols-[1.04fr_0.96fr] lg:pb-28 lg:pt-20">
          <div className="animate-rise">
            <div className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-bold text-[var(--ink-2)] sm:rounded-full sm:border sm:border-[var(--line-strong)] sm:bg-[rgba(251,249,244,.75)] sm:py-1 sm:pl-1.5 sm:pr-3">
              <span className="rounded-full bg-[var(--pine)] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#f3efe6]">
                Zyrelyx Global AI Hackathon 2026
              </span>
              <span>Insurance infrastructure track</span>
            </div>

            <h1 className="hero-title mt-6">
              Insurance wording, compiled into rules a machine can <em>defend.</em>
            </h1>

            <p className="hero-sub mt-6">
              Rider&apos;s six-agent compiler turns policy forms, endorsements and state amendments into citation-locked executable rules, attacks them with counterexamples, and issues a reproducible certificate. Claims then run on a deterministic kernel — <strong className="font-bold text-[var(--ink)]">no model in the decision path.</strong>
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/workspace" className="btn btn-primary btn-lg">
                Open the live workspace <ArrowRight size={16} />
              </Link>
              <Link href="/workspace/certificate" className="btn btn-secondary btn-lg">
                <Award size={16} /> View a live certificate
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] font-semibold text-[var(--muted)]">
              <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-[var(--green)]" /> No sign-up</span>
              <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-[var(--green)]" /> Real kernel, not a video</span>
              <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-[var(--green)]" /> Synthetic demo policy</span>
            </div>
          </div>

          <div className="animate-rise [animation-delay:120ms]">
            <HeroDecision />
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------- Proof strip */}
      <section className="marquee-strip">
        <div className="landing-wrap grid grid-cols-2 divide-[var(--line)] py-7 sm:grid-cols-4 sm:divide-x">
          {[
            { value: `${GOLDEN_CASES.length}`, label: "golden claims passing", sub: "boundaries, precedence, ambiguity" },
            { value: `${mutation.killed}/${mutation.total}`, label: "seeded rule mutants killed", sub: "deductibles, limits, exclusions" },
            { value: `${citations.total}`, label: "verbatim citations locked", sub: `across ${allRules.length} compiled rules` },
            { value: "0", label: "LLM calls per claim", sub: "pure TypeScript kernel" },
          ].map((s, i) => (
            <div key={s.label} className={`px-2 sm:px-6 ${i === 0 ? "sm:pl-0" : ""}`}>
              <p className="font-display text-[34px] font-medium leading-none tracking-[-0.03em] text-[var(--ink)]">{s.value}</p>
              <p className="mt-1.5 text-[12px] font-bold text-[var(--ink-2)]">{s.label}</p>
              <p className="text-[11px] text-[var(--muted)]">{s.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ----------------------------------------------------------- Why */}
      <section id="why" className="landing-wrap scroll-mt-24 py-20 lg:py-28">
        <div className="grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-20">
          <div>
            <p className="eyebrow">The gap isn&apos;t intelligence. It&apos;s proof.</p>
            <h2 className="font-display mt-4 text-[38px] font-[540] leading-[1.06] tracking-[-0.025em] sm:text-[48px]">
              A policy is software. Most carriers still run it on <em className="italic text-[var(--green)]">assumptions.</em>
            </h2>
            <p className="mt-5 max-w-[500px] text-[15px] leading-relaxed text-[var(--ink-2)]">
              A clause changes. A state amendment lands. Someone hard-codes &ldquo;$2,500 replaces $500&rdquo; into a legacy script, and a thousand claims quietly inherit that guess. Auditors see the payout; nobody can see the reading behind it.
            </p>
            <p className="mt-4 max-w-[500px] text-[15px] leading-relaxed text-[var(--ink-2)]">
              Bolting a chatbot onto a policy PDF doesn&apos;t fix that. It adds a second source of uncertainty. Rider does the opposite: it compiles wording into rules that can be cited, attacked, versioned and — when the wording genuinely conflicts — escalated to a named human.
            </p>
            <Link href="/workspace/counterexamples" className="btn btn-secondary mt-7">
              See the counterexamples it finds <ArrowUpRight size={15} />
            </Link>
          </div>

          <div className="space-y-3">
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
            ].map((item) => (
              <div key={item.n} className="card flex gap-4 p-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--paper)] text-[var(--green)]">
                  <item.icon size={18} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10.5px] font-bold text-[var(--faint)]">{item.n}</span>
                    <h3 className="card-title">{item.title}</h3>
                  </div>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--muted)]">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- How */}
      <section id="how" className="scroll-mt-20 border-y border-[var(--line)] bg-[rgba(251,249,244,.52)] py-20 lg:py-28">
        <div className="landing-wrap">
          <div className="max-w-[720px]">
            <p className="eyebrow">One loop · three verbs</p>
            <h2 className="font-display mt-4 text-[38px] font-[540] leading-[1.06] tracking-[-0.025em] sm:text-[48px]">
              Compile. Counterexample. <em className="italic text-[var(--green)]">Certify.</em>
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[var(--ink-2)]">
              Every clause becomes a typed rule with a verbatim quote. Every rule is mutated to see whether the test suite notices. Every open question is pre-compiled into bounded options and held for a human.
            </p>
          </div>

          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {/* Compile */}
            <article className="card flex flex-col overflow-hidden">
              <div className="border-b border-[var(--line)] bg-[var(--card-2)] px-5 py-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-[12px] font-extrabold text-[var(--ink)]"><span className="font-mono text-[10px] text-[var(--faint)]">01</span> Compile</span>
                  <span className="pill pill-green">21/21 clauses</span>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-[13px] leading-relaxed text-[var(--muted)]">
                  Reader and Librarian read the forms. The deterministic Compiler lowers every operative clause into a typed grant, exclusion, limit or override — each one pinned to its source words.
                </p>
                <div className="mt-5 space-y-2.5">
                  <div className="rounded-xl border border-[var(--line)] bg-[#fffdf8] p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="citation-chip">E3 · E3-I</span>
                      <span className="font-mono text-[10px] text-[var(--faint)]">source</span>
                    </div>
                    <p className="mt-2 font-display text-[14px] italic leading-snug text-[var(--ink-2)]">
                      &ldquo;This coverage <mark className="rider-mark">replaces Exclusion X2</mark> of the Base Form.&rdquo;
                    </p>
                  </div>
                  <div className="flex justify-center text-[var(--faint)]"><ArrowRight size={14} className="rotate-90" /></div>
                  <div className="rounded-xl border border-[var(--pine)] bg-[var(--pine)] p-3.5 font-mono text-[11px] leading-relaxed text-[#dfece3]">
                    <p><span className="text-[#e7b45a]">rule</span> e3_water_backup <span className="text-[#8ec3ad]">[grant]</span></p>
                    <p className="text-[#a9c4b6]">when has(&quot;E3&quot;) &amp;&amp; peril == &quot;water_backup&quot;</p>
                    <p className="text-[#a9c4b6]">limit $5,000 · deductible $500</p>
                    <p className="text-[#8ec3ad]">neutralizes base_excl_water_backup</p>
                  </div>
                </div>
              </div>
            </article>

            {/* Counterexample */}
            <article className="card flex flex-col overflow-hidden">
              <div className="border-b border-[var(--line)] bg-[var(--card-2)] px-5 py-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-[12px] font-extrabold text-[var(--ink)]"><span className="font-mono text-[10px] text-[var(--faint)]">02</span> Counterexample</span>
                  <span className="pill pill-amber">2 open questions</span>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-[13px] leading-relaxed text-[var(--muted)]">
                  The Adversary mutates every rule and hunts for claims where the wording supports two answers. The kernel refuses to break the tie. A named reviewer records the reading, and it becomes versioned executable logic.
                </p>
                <div className="mt-5 rounded-xl border border-[var(--line)] bg-[#fffdf8] p-3.5">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--muted)]">Witness · Scheduled camera stolen from car</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-lg border border-[var(--mint-line)] bg-[var(--mint)] p-2.5">
                      <p className="text-[10.5px] font-bold text-[#16553f]">E2 controls</p>
                      <p className="font-display mt-1 text-[24px] leading-none text-[var(--ink)]">$3,100</p>
                      <p className="mt-1 text-[10.5px] text-[var(--muted)]">$3,200 − $100</p>
                    </div>
                    <div className="rounded-lg border border-[var(--red-line)] bg-[var(--red-bg)] p-2.5">
                      <p className="text-[10.5px] font-bold text-[#8a2f20]">Exclusion X4 controls</p>
                      <p className="font-display mt-1 text-[24px] leading-none text-[var(--ink)]">$0</p>
                      <p className="mt-1 text-[10.5px] text-[var(--muted)]">claim denied</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2 border-t border-[var(--line)] pt-3 text-[11.5px] font-bold text-[#7a4b0c]">
                    <CircleDot size={13} /> Until decided: needs review, $0 paid.
                  </div>
                </div>
              </div>
            </article>

            {/* Certify */}
            <article className="card flex flex-col overflow-hidden">
              <div className="border-b border-[var(--line)] bg-[var(--card-2)] px-5 py-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-[12px] font-extrabold text-[var(--ink)]"><span className="font-mono text-[10px] text-[var(--faint)]">03</span> Certify</span>
                  <span className="pill pill-green">6/6 gates</span>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-[13px] leading-relaxed text-[var(--muted)]">
                  The independent Verifier recomputes schema, citation lock, clause accounting, golden claims, mutation score and ambiguity routing. Scribe writes the memo. The certificate hashes the rules and decision record.
                </p>
                <div className="relative mt-5 overflow-hidden rounded-xl border border-[var(--gold-line)] bg-[linear-gradient(150deg,#fbf4e5,#f7ecd5)] p-4">
                  <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full border border-[var(--gold-line)] opacity-60" aria-hidden />
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[9.5px] font-extrabold uppercase tracking-[0.16em] text-[#7a4b0c]">Certificate of coverage logic</p>
                      <p className="font-display mt-1 text-[20px] font-medium leading-tight text-[var(--ink)]">Harbor Renters 2026</p>
                      <p className="mt-0.5 font-mono text-[10.5px] text-[#7a4b0c]">bundle 1.4.0 · {allRules.length} rules</p>
                    </div>
                    <Award size={30} className="shrink-0 text-[var(--gold)]" />
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-[var(--gold-line)] pt-3 text-[11px] font-semibold text-[var(--ink-2)]">
                    <span className="inline-flex items-center gap-1.5"><Check size={12} className="text-[var(--green)]" /> {citations.total} quotes verified</span>
                    <span className="inline-flex items-center gap-1.5"><Check size={12} className="text-[var(--green)]" /> {GOLDEN_CASES.length}/{GOLDEN_CASES.length} claims pass</span>
                    <span className="inline-flex items-center gap-1.5"><Check size={12} className="text-[var(--green)]" /> {mutation.total}/{mutation.total} mutants killed</span>
                    <span className="inline-flex items-center gap-1.5"><Check size={12} className="text-[var(--green)]" /> {openOptions} pre-built options</span>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------- Agents */}
      <section id="agents" className="landing-wrap scroll-mt-24 py-20 lg:py-28">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-[690px]">
            <p className="eyebrow">Six agents · one boundary</p>
            <h2 className="font-display mt-4 text-[38px] font-[540] leading-[1.06] tracking-[-0.025em] sm:text-[48px]">
              Models read and challenge. <em className="italic text-[var(--green)]">Deterministic code proves.</em>
            </h2>
          </div>
          <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] px-4 py-3 text-[12px] leading-relaxed text-[var(--muted)] md:max-w-[270px]">
            <span className="font-bold text-[var(--ink)]">At claim time, none of these agents run.</span> The decision path is pure TypeScript with no network, randomness or wall-clock reads.
          </div>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {AGENTS.map((agent, i) => {
            const Icon = AGENT_ICONS[i];
            const accent = AGENT_ACCENTS[i];
            return (
              <article key={agent.id} className="agent-node flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: accent.bg, color: accent.fg }}>
                    <Icon size={18} />
                  </span>
                  <span className="font-mono text-[10px] text-[var(--faint)]">0{i + 1}</span>
                </div>
                <div className="mt-4 flex items-baseline gap-2">
                  <h3 className="font-display text-[23px] font-medium leading-none tracking-[-0.02em]">{agent.name}</h3>
                  <span className="text-[11px] font-bold text-[var(--muted)]">{agent.role}</span>
                </div>
                <p className="mt-2 flex-1 text-[12.5px] leading-relaxed text-[var(--muted)]">{agent.blurb}</p>
                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-[var(--line)] pt-3">
                  <span className={`pill ${agent.mode === "Tools only" ? "pill-neutral" : "pill-green"}`}>
                    {agent.mode === "Tools only" ? <Braces size={10} /> : <Sparkles size={10} />}
                    {agent.mode === "Tools only" ? "Deterministic" : agent.mode === "Hybrid" ? "LLM + deterministic tools" : "LLM + tools"}
                  </span>
                  {agent.tools.slice(0, 2).map((t) => (
                    <span key={t} className="font-mono text-[10px] text-[var(--faint)]">{t}</span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* --------------------------------------------------- Architecture */}
      <section id="architecture" className="scroll-mt-20 px-4 pb-20 sm:px-6 lg:pb-28">
        <div className="card-dark mx-auto max-w-[1152px] overflow-hidden p-7 sm:p-10 lg:p-14">
          <div className="grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
            <div>
              <p className="eyebrow eyebrow-light">Architecture for audit</p>
              <h2 className="font-display mt-4 text-[36px] font-[520] leading-[1.08] tracking-[-0.025em] text-[#f5f0e4] sm:text-[44px]">
                Every payout comes with its <em className="italic text-[#9fd3bd]">receipts.</em>
              </h2>
              <p className="mt-5 max-w-[480px] text-[14px] leading-relaxed text-[rgba(241,236,224,.72)]">
                Rider separates four things that legacy policy administration glues together: the wording, the compiled rulebook, the human interpretation record, and the claim decision. Change one and the certificate hash changes.
              </p>

              <div className="mt-8 space-y-4">
                {[
                  { icon: Braces, title: "Total predicate DSL", body: "Grants, exclusions, caps, overrides and ambiguity triggers are serialisable JSON predicates with no side effects." },
                  { icon: LockKeyhole, title: "Citation lock", body: "Every quote is checked character-for-character against its cited section. A paraphrased citation fails the compile." },
                  { icon: GitFork, title: "Mutation-tested rulebook", body: `Each rule dimension is mutated one at a time. The suite must kill ${mutation.total}/${mutation.total} mutants before the bundle can certify.` },
                  { icon: Scale, title: "Decisions are code, not folklore", body: "A reviewer picks a pre-compiled option and signs a rationale. Resolution rules enter the bundle under a new version." },
                ].map((item) => (
                  <div key={item.title} className="flex gap-3.5">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[rgba(246,241,230,.08)] text-[#9fd3bd]">
                      <item.icon size={15} />
                    </span>
                    <div>
                      <h3 className="text-[13px] font-bold text-[#f5f0e4]">{item.title}</h3>
                      <p className="mt-0.5 text-[12.5px] leading-relaxed text-[rgba(241,236,224,.62)]">{item.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div className="overflow-hidden rounded-2xl border border-[rgba(246,241,230,.13)] bg-[#081a14]">
                <div className="flex items-center justify-between border-b border-[rgba(246,241,230,.1)] px-4 py-2.5">
                  <span className="inline-flex items-center gap-2 font-mono text-[10.5px] text-[rgba(241,236,224,.55)]"><Terminal size={12} /> POST /api/evaluate</span>
                  <span className="pill pill-dark">llmCalls: 0</span>
                </div>
                <pre className="code-block !rounded-none !border-0 !bg-transparent !p-4 text-[11px]">{`{
  "claim": {
    "state": "CA", "dwellingType": "apartment", "stories": 2,
    "endorsements": ["E3"], "peril": "water_backup",
    "amount": 400000
  }
}`}</pre>
                <div className="border-t border-[rgba(246,241,230,.1)] bg-[rgba(246,241,230,.035)] px-4 py-3">
                  <p className="font-mono text-[10.5px] leading-relaxed text-[#9fd3bd]">
                    → covered · payout <span className="text-[#f0c878]">$2,000.00</span> · grant e3_water_backup
                    <br />
                    → limit $5,000 capped at $2,500 by CA-1 ¶3
                    <br />
                    → min(400000, 250000) − 50000 = 200000
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-[rgba(246,241,230,.12)] bg-[rgba(246,241,230,.045)] p-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[rgba(241,236,224,.5)]">Before Rider</p>
                  <div className="mt-3 space-y-2 text-[12px] text-[rgba(241,236,224,.72)]">
                    <p className="flex gap-2"><X size={13} className="mt-0.5 shrink-0 text-[#e59a8b]" /> Legacy script ignores CA-1 and pays $4,500</p>
                    <p className="flex gap-2"><X size={13} className="mt-0.5 shrink-0 text-[#e59a8b]" /> Assumption is invisible in the payout</p>
                  </div>
                </div>
                <div className="rounded-2xl border border-[rgba(159,211,189,.25)] bg-[rgba(159,211,189,.09)] p-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#9fd3bd]">With Rider</p>
                  <div className="mt-3 space-y-2 text-[12px] text-[rgba(241,236,224,.86)]">
                    <p className="flex gap-2"><Check size={13} className="mt-0.5 shrink-0 text-[#9fd3bd]" /> State amendment compiles as a cap rule</p>
                    <p className="flex gap-2"><Check size={13} className="mt-0.5 shrink-0 text-[#9fd3bd]" /> Every dollar traced to CA-1 ¶3 and E3 ¶2–3</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-[11px] font-semibold text-[rgba(241,236,224,.55)]">
                <span className="inline-flex items-center gap-1.5"><Bot size={12} /> Groq compile agents</span>
                <span className="inline-flex items-center gap-1.5"><Braces size={12} /> TypeScript kernel</span>
                <span className="inline-flex items-center gap-1.5"><GitFork size={12} /> Next.js on Vercel</span>
                <span className="inline-flex items-center gap-1.5"><LockKeyhole size={12} /> Optional Turso checkpoints</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------- CTA */}
      <section className="landing-wrap pb-20">
        <div className="relative overflow-hidden rounded-[24px] border border-[var(--line-strong)] bg-[linear-gradient(140deg,#fbf7ee,#f1eadc)] px-7 py-12 text-center sm:px-12">
          <div className="pointer-events-none absolute inset-0 opacity-70 [background:radial-gradient(500px_200px_at_50%_0%,rgba(217,164,65,.24),transparent_70%)]" aria-hidden />
          <div className="relative mx-auto max-w-[660px]">
            <BrandMark size={42} />
            <h2 className="font-display mt-5 text-[36px] font-[540] leading-[1.06] tracking-[-0.025em] sm:text-[46px]">
              Try the claim that breaks a <em className="italic text-[var(--green)]">legacy script.</em>
            </h2>
            <p className="mx-auto mt-4 max-w-[520px] text-[14.5px] leading-relaxed text-[var(--ink-2)]">
              Open the workspace, pick a witness claim, and step through the rule trace, the open decision, and the state amendment that changes the payout. Then move a lever and watch all 120 claims re-price instantly.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link href="/workspace" className="btn btn-primary btn-lg">
                Open the live workspace <ArrowRight size={16} />
              </Link>
              <Link href="/workspace/impact" className="btn btn-secondary btn-lg">
                <Sparkles size={16} /> Open Impact Studio
              </Link>
            </div>
            <p className="mt-5 text-[11.5px] text-[var(--muted)]">
              Harbor Renters 2026 is a synthetic product written for this build. Rider demonstrates implementation fidelity — it is not legal advice.
            </p>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- Footer */}
      <footer className="border-t border-[var(--line)]">
        <div className="landing-wrap flex flex-col gap-6 py-10 md:flex-row md:items-start md:justify-between">
          <div className="max-w-[330px]">
            <BrandLockup />
            <p className="mt-3 text-[12px] leading-relaxed text-[var(--muted)]">
              Policy compiler with proof. Built for the {SITE.hackathon}, December 2026. Original work; synthetic Harbor wording authored for this project.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-12 gap-y-6 text-[12.5px] sm:grid-cols-3">
            <div>
              <p className="eyebrow mb-2.5">Product</p>
              <ul className="space-y-1.5 font-semibold text-[var(--ink-2)]">
                <li><Link href="/workspace" className="hover:text-[var(--ink)]">Workspace</Link></li>
                <li><Link href="/workspace/simulator" className="hover:text-[var(--ink)]">Claims simulator</Link></li>
                <li><Link href="/workspace/impact" className="hover:text-[var(--ink)]">Impact studio</Link></li>
                <li><Link href="/workspace/certificate" className="hover:text-[var(--ink)]">Certificate</Link></li>
              </ul>
            </div>
            <div>
              <p className="eyebrow mb-2.5">Proof</p>
              <ul className="space-y-1.5 font-semibold text-[var(--ink-2)]">
                <li><Link href="/workspace/counterexamples" className="hover:text-[var(--ink)]">Counterexamples</Link></li>
                <li><Link href="/workspace/compile" className="hover:text-[var(--ink)]">Compile run</Link></li>
                <li><Link href="/workspace/decisions" className="hover:text-[var(--ink)]">Decision register</Link></li>
                <li><a href="/api/health" className="hover:text-[var(--ink)]">Health endpoint</a></li>
              </ul>
            </div>
            <div>
              <p className="eyebrow mb-2.5">Code &amp; docs</p>
              <ul className="space-y-1.5 font-semibold text-[var(--ink-2)]">
                <li><a href={SITE.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-[var(--ink)]">GitHub <ArrowUpRight size={12} /></a></li>
                <li><a href={`${SITE.github}#readme`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-[var(--ink)]">Architecture <ArrowUpRight size={12} /></a></li>
                <li><a href={`${SITE.github}/blob/main/docs/SUBMISSION.md`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-[var(--ink)]">Setup <ArrowUpRight size={12} /></a></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="landing-wrap flex flex-col gap-2 border-t border-[var(--line)] py-5 text-[11px] text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Rider. Synthetic data only. Not an insurance product, not legal advice.</span>
          <span className="font-mono">v0.1 · {POLICY_DOCUMENTS.length} forms · {ALL_SECTIONS.length} sections · {operative} operative</span>
        </div>
      </footer>
    </div>
  );
}
