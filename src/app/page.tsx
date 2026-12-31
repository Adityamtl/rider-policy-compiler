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
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { AGENTS } from "@/agents/types";
import { AMBIGUITIES, BASE_RULES } from "@/core/bundle";
import { GOLDEN_CASES } from "@/core/claims";
import { ALL_SECTIONS, POLICY_DOCUMENTS } from "@/core/policy";
import { runMutations } from "@/core/mutate";
import { checkCitations } from "@/core/verifyHelp";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

const AGENT_ICONS = [FileText, GitBranch, Braces, ShieldAlert, ShieldCheck, FileCheck2];
const AGENT_ACCENTS = [
  { bg: "#ecfdf5", fg: "#059669" },
  { bg: "#f0f9ff", fg: "#0284c7" },
  { bg: "#f5f3ff", fg: "#7c3aed" },
  { bg: "#fffbeb", fg: "#d97706" },
  { bg: "#ecfdf5", fg: "#059669" },
  { bg: "#f4f4f5", fg: "#52525b" },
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
    <div className="relative min-h-screen overflow-x-hidden bg-white text-zinc-950 antialiased">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA).replace(/</g, "\\u003c") }}
      />

      {/* ------------------------------------------------------------ Nav */}
      <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white/80 backdrop-blur-xl">
        <div className="landing-wrap landing-nav">
          <Link href="/" aria-label="Rider home">
            <BrandLockup />
          </Link>
          <nav className="hidden items-center gap-1 text-[13.5px] font-medium text-zinc-600 md:flex" aria-label="Sections">
            {[
              ["#why", "Why Rider"],
              ["#how", "How it works"],
              ["#agents", "Agents"],
              ["#architecture", "Architecture"],
            ].map(([href, label]) => (
              <a key={href} href={href} className="rounded-md px-3 py-1.5 transition-colors hover:bg-zinc-100 hover:text-zinc-950">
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
                className={buttonVariants({ variant: "ghost", size: "sm" })}
                aria-label="Rider on GitHub"
              >
                <GitFork size={14} /> GitHub
              </a>
            </span>
            <Link href="/workspace" className={buttonVariants({ size: "sm" }) + " sm:h-9 sm:px-4"}>
              Open workspace <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      {/* ----------------------------------------------------------- Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute inset-x-0 top-0 h-[560px] rule-grid opacity-70 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
          <div className="absolute -top-32 left-1/2 h-[420px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(5,150,105,0.10),transparent)]" />
        </div>
        <div className="landing-wrap relative grid grid-cols-[minmax(0,1fr)] items-center gap-14 pb-20 pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:pb-28 lg:pt-20">
          <div className="animate-rise">
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white py-1 pl-1 pr-3.5 text-[11px] font-medium text-zinc-600 shadow-sm sm:rounded-full">
              <span className="rounded-full bg-zinc-900 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-white">
                Zyrelyx Global AI Hackathon 2026
              </span>
              <span>Insurance infrastructure track</span>
            </div>

            <h1 className="hero-title mt-7">
              Insurance wording, compiled into rules a machine can <em>defend.</em>
            </h1>

            <p className="hero-sub mt-6">
              Rider&apos;s six-agent compiler turns policy forms, endorsements and state amendments into citation-locked executable rules, attacks them with counterexamples, and issues a reproducible certificate. Claims then run on a deterministic kernel —{" "}
              <strong className="font-semibold text-zinc-950">no model in the decision path.</strong>
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/workspace" className={buttonVariants({ size: "lg" })}>
                Open the live workspace <ArrowRight size={16} />
              </Link>
              <Link href="/workspace/certificate" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                <Award size={16} /> View a live certificate
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12.5px] font-medium text-zinc-500">
              <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-emerald-600" /> No sign-up</span>
              <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-emerald-600" /> Real kernel, not a video</span>
              <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-emerald-600" /> Synthetic demo policy</span>
            </div>
          </div>

          <div className="animate-rise [animation-delay:120ms]">
            <HeroDecision />
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------- Proof strip */}
      <section className="border-y border-zinc-200 bg-zinc-50">
        <div className="landing-wrap grid grid-cols-2 gap-y-8 py-10 sm:grid-cols-4">
          {[
            { value: `${GOLDEN_CASES.length}`, label: "golden claims passing", sub: "boundaries, precedence, ambiguity" },
            { value: `${mutation.killed}/${mutation.total}`, label: "seeded rule mutants killed", sub: "deductibles, limits, exclusions" },
            { value: `${citations.total}`, label: "verbatim citations locked", sub: `across ${allRules.length} compiled rules` },
            { value: "0", label: "LLM calls per claim", sub: "pure TypeScript kernel" },
          ].map((s, i) => (
            <Reveal key={s.label} delay={i * 0.06} className={`px-2 sm:px-6 ${i > 0 ? "sm:border-l sm:border-zinc-200" : ""}`}>
              <p className="font-display text-[38px] font-semibold leading-none tracking-[-0.03em] text-zinc-950 tnum">{s.value}</p>
              <p className="mt-2.5 text-[12.5px] font-semibold text-zinc-800">{s.label}</p>
              <p className="text-[11.5px] text-zinc-500">{s.sub}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ----------------------------------------------------------- Why */}
      <section id="why" className="landing-wrap scroll-mt-24 py-24 lg:py-28">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-20">
          <Reveal>
            <p className="eyebrow">The gap isn&apos;t intelligence. It&apos;s proof.</p>
            <h2 className="font-display mt-4 text-[38px] font-semibold leading-[1.06] tracking-[-0.03em] text-zinc-950 sm:text-[48px]">
              A policy is software. Most carriers still run it on <em className="not-italic text-emerald-600">assumptions.</em>
            </h2>
            <p className="hero-sub mt-6">
              A clause changes. A state amendment lands. Someone hard-codes &ldquo;$2,500 replaces $500&rdquo; into a legacy script, and a thousand claims quietly inherit that guess. Auditors see the payout; nobody can see the reading behind it.
            </p>
            <p className="hero-sub mt-4">
              Bolting a chatbot onto a policy PDF doesn&apos;t fix that. It adds a second source of uncertainty. Rider does the opposite: it compiles wording into rules that can be cited, attacked, versioned and — when the wording genuinely conflicts — escalated to a named human.
            </p>
            <Link href="/workspace/counterexamples" className={buttonVariants({ variant: "secondary" }) + " mt-8"}>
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
                <Card className="flex gap-5 p-6 transition-shadow hover:shadow-[0_8px_24px_-12px_rgba(16,24,40,0.18)]">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-emerald-100 bg-emerald-50 text-emerald-600">
                    <item.icon size={19} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-[10.5px] font-semibold text-zinc-400">{item.n}</span>
                      <h3 className="text-[14.5px] font-semibold tracking-[-0.01em] text-zinc-950">{item.title}</h3>
                    </div>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-600">{item.body}</p>
                  </div>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- How */}
      <section id="how" className="scroll-mt-20 border-y border-zinc-200 bg-zinc-50 py-24 lg:py-28">
        <div className="landing-wrap">
          <Reveal className="max-w-[760px]">
            <p className="eyebrow">One loop · three verbs</p>
            <h2 className="font-display mt-4 text-[38px] font-semibold leading-[1.06] tracking-[-0.03em] text-zinc-950 sm:text-[48px]">
              Compile. Counterexample. <em className="not-italic text-emerald-600">Certify.</em>
            </h2>
            <p className="hero-sub mt-5">
              Every clause becomes a typed rule with a verbatim quote. Every rule is mutated to see whether the test suite notices. Every open question is pre-compiled into bounded options and held for a human.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {/* Compile */}
            <Reveal delay={0}>
              <Card className="flex h-full flex-col overflow-hidden">
                <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-5 py-3.5">
                  <span className="inline-flex items-center gap-2.5 text-[12.5px] font-semibold text-zinc-950">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-100 font-mono text-[10px] font-semibold text-emerald-700">01</span>
                    Compile
                  </span>
                  <Badge variant="success">21/21 clauses</Badge>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[13px] leading-relaxed text-zinc-600">
                    Reader and Librarian read the forms. The deterministic Compiler lowers every operative clause into a typed grant, exclusion, limit or override — each one pinned to its source words.
                  </p>
                  <div className="mt-6 space-y-2.5">
                    <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="citation-chip">E3 · E3-I</span>
                        <span className="font-mono text-[10px] text-zinc-400">source</span>
                      </div>
                      <p className="font-display mt-2.5 text-[14px] italic leading-snug text-zinc-700">
                        &ldquo;This coverage <mark className="rider-mark">replaces Exclusion X2</mark> of the Base Form.&rdquo;
                      </p>
                    </div>
                    <div className="flex justify-center text-zinc-400"><ArrowRight size={14} className="rotate-90" /></div>
                    <div className="rounded-lg bg-zinc-950 p-4 font-mono text-[11px] leading-relaxed">
                      <p><span className="text-amber-300">rule</span> <span className="text-zinc-50">e3_water_backup</span> <span className="text-emerald-400">[grant]</span></p>
                      <p className="text-zinc-400">when has(&quot;E3&quot;) &amp;&amp; peril == &quot;water_backup&quot;</p>
                      <p className="text-zinc-400">limit $5,000 · deductible $500</p>
                      <p className="text-sky-400">neutralizes base_excl_water_backup</p>
                    </div>
                  </div>
                </div>
              </Card>
            </Reveal>

            {/* Counterexample */}
            <Reveal delay={0.08}>
              <Card className="flex h-full flex-col overflow-hidden">
                <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-5 py-3.5">
                  <span className="inline-flex items-center gap-2.5 text-[12.5px] font-semibold text-zinc-950">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-100 font-mono text-[10px] font-semibold text-amber-700">02</span>
                    Counterexample
                  </span>
                  <Badge variant="warning">2 open questions</Badge>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[13px] leading-relaxed text-zinc-600">
                    The Adversary mutates every rule and hunts for claims where the wording supports two answers. The kernel refuses to break the tie. A named reviewer records the reading, and it becomes versioned executable logic.
                  </p>
                  <div className="mt-6 rounded-lg border border-zinc-200 bg-zinc-50 p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-zinc-500">Witness · Scheduled camera stolen from car</p>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <div className="rounded-md border border-emerald-200 bg-emerald-50 p-2.5">
                        <p className="text-[10.5px] font-semibold text-emerald-700">E2 controls</p>
                        <p className="font-display mt-1 text-[26px] font-semibold leading-none text-zinc-950 tnum">$3,100</p>
                        <p className="mt-1 text-[10.5px] text-zinc-500">$3,200 − $100</p>
                      </div>
                      <div className="rounded-md border border-rose-200 bg-rose-50 p-2.5">
                        <p className="text-[10.5px] font-semibold text-rose-700">Exclusion X4 controls</p>
                        <p className="font-display mt-1 text-[26px] font-semibold leading-none text-zinc-950 tnum">$0</p>
                        <p className="mt-1 text-[10.5px] text-zinc-500">claim denied</p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-2 border-t border-zinc-200 pt-3 text-[11.5px] font-semibold text-amber-700">
                      <CircleDot size={13} /> Until decided: needs review, $0 paid.
                    </div>
                  </div>
                </div>
              </Card>
            </Reveal>

            {/* Certify */}
            <Reveal delay={0.16}>
              <Card className="flex h-full flex-col overflow-hidden">
                <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-5 py-3.5">
                  <span className="inline-flex items-center gap-2.5 text-[12.5px] font-semibold text-zinc-950">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-sky-100 font-mono text-[10px] font-semibold text-sky-700">03</span>
                    Certify
                  </span>
                  <Badge variant="success">6/6 gates</Badge>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[13px] leading-relaxed text-zinc-600">
                    The independent Verifier recomputes schema, citation lock, clause accounting, golden claims, mutation score and ambiguity routing. Scribe writes the memo. The certificate hashes the rules and decision record.
                  </p>
                  <div className="relative mt-6 overflow-hidden rounded-lg border border-amber-200 bg-amber-50 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-amber-700">Certificate of coverage logic</p>
                        <p className="font-display mt-1 text-[21px] font-semibold leading-tight text-zinc-950">Harbor Renters 2026</p>
                        <p className="mt-0.5 font-mono text-[10.5px] text-amber-700">bundle 1.4.0 · {allRules.length} rules</p>
                      </div>
                      <Award size={28} className="shrink-0 text-amber-600" />
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-amber-200 pt-3 text-[11px] font-medium text-zinc-700">
                      <span className="inline-flex items-center gap-1.5"><Check size={12} className="text-emerald-600" /> {citations.total} quotes verified</span>
                      <span className="inline-flex items-center gap-1.5"><Check size={12} className="text-emerald-600" /> {GOLDEN_CASES.length}/{GOLDEN_CASES.length} claims pass</span>
                      <span className="inline-flex items-center gap-1.5"><Check size={12} className="text-emerald-600" /> {mutation.total}/{mutation.total} mutants killed</span>
                      <span className="inline-flex items-center gap-1.5"><Check size={12} className="text-emerald-600" /> {openOptions} pre-built options</span>
                    </div>
                  </div>
                </div>
              </Card>
            </Reveal>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------- Agents */}
      <section id="agents" className="landing-wrap scroll-mt-24 py-24 lg:py-28">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <Reveal className="max-w-[720px]">
            <p className="eyebrow">Six agents · one boundary</p>
            <h2 className="font-display mt-4 text-[38px] font-semibold leading-[1.06] tracking-[-0.03em] text-zinc-950 sm:text-[48px]">
              Models read and challenge. <em className="not-italic text-emerald-600">Deterministic code proves.</em>
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3.5 text-[12.5px] leading-relaxed text-zinc-600 md:max-w-[290px]">
            <span className="font-semibold text-zinc-950">At claim time, none of these agents run.</span> The decision path is pure TypeScript with no network, randomness or wall-clock reads.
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
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-100" style={{ background: accent.bg, color: accent.fg }}>
                      <Icon size={18} />
                    </span>
                    <span className="font-mono text-[10px] text-zinc-400">0{i + 1}</span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <h3 className="font-display text-[23px] font-semibold leading-none tracking-[-0.02em] text-zinc-950">{agent.name}</h3>
                    <span className="text-[11px] font-medium text-zinc-500">{agent.role}</span>
                  </div>
                  <p className="mt-2.5 flex-1 text-[12.5px] leading-relaxed text-zinc-600">{agent.blurb}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-zinc-200 pt-3.5">
                    <Badge variant={agent.mode === "Tools only" ? "secondary" : "success"}>
                      {agent.mode === "Tools only" ? <Braces size={10} /> : <Sparkles size={10} />}
                      {agent.mode === "Tools only" ? "Deterministic" : agent.mode === "Hybrid" ? "LLM + deterministic tools" : "LLM + tools"}
                    </Badge>
                    {agent.tools.slice(0, 2).map((t) => (
                      <span key={t} className="font-mono text-[10px] text-zinc-400">{t}</span>
                    ))}
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* --------------------------------------------------- Architecture */}
      <section id="architecture" className="scroll-mt-20 px-4 pb-24 sm:px-6 lg:pb-28">
        <Reveal className="mx-auto max-w-[1160px]">
          <Card className="relative overflow-hidden rounded-2xl p-7 shadow-[0_24px_60px_-32px_rgba(16,24,40,0.25)] sm:p-10 lg:p-14">
            <div className="relative grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
              <div>
                <p className="eyebrow">Architecture for audit</p>
                <h2 className="font-display mt-4 text-[36px] font-semibold leading-[1.06] tracking-[-0.03em] text-zinc-950 sm:text-[46px]">
                  Every payout comes with its <em className="not-italic text-emerald-600">receipts.</em>
                </h2>
                <p className="mt-5 max-w-[480px] text-[14px] leading-relaxed text-zinc-600">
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
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-100 bg-emerald-50 text-emerald-600">
                        <item.icon size={16} />
                      </span>
                      <div>
                        <h3 className="text-[13.5px] font-semibold text-zinc-950">{item.title}</h3>
                        <p className="mt-1 text-[12.5px] leading-relaxed text-zinc-600">{item.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="min-w-0 space-y-4">
                <div className="min-w-0 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 shadow-sm">
                  <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                    <span className="inline-flex items-center gap-2 font-mono text-[10.5px] text-zinc-400"><Terminal size={12} className="text-emerald-400" /> POST /api/evaluate</span>
                    <Badge variant="secondary" className="border-zinc-700 bg-zinc-800 text-zinc-100">llmCalls: 0</Badge>
                  </div>
                  <pre className="code-block !rounded-none !border-0 !bg-transparent !p-4 text-[11px]">{`{
  "claim": {
    "state": "CA", "dwellingType": "apartment", "stories": 2,
    "endorsements": ["E3"], "peril": "water_backup",
    "amount": 400000
  }
}`}</pre>
                  <div className="border-t border-white/10 px-4 py-3.5">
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
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Before Rider</p>
                    <div className="mt-3 space-y-2 text-[12px] text-zinc-600">
                      <p className="flex gap-2"><X size={13} className="mt-0.5 shrink-0 text-rose-600" /> Legacy script ignores CA-1 and pays $4,500</p>
                      <p className="flex gap-2"><X size={13} className="mt-0.5 shrink-0 text-rose-600" /> Assumption is invisible in the payout</p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-700">With Rider</p>
                    <div className="mt-3 space-y-2 text-[12px] text-zinc-800">
                      <p className="flex gap-2"><Check size={13} className="mt-0.5 shrink-0 text-emerald-600" /> State amendment compiles as a cap rule</p>
                      <p className="flex gap-2"><Check size={13} className="mt-0.5 shrink-0 text-emerald-600" /> Every dollar traced to CA-1 ¶3 and E3 ¶2–3</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-[11px] font-medium text-zinc-500">
                  <span className="inline-flex items-center gap-1.5"><Bot size={12} /> Groq compile agents</span>
                  <span className="inline-flex items-center gap-1.5"><Braces size={12} /> TypeScript kernel</span>
                  <span className="inline-flex items-center gap-1.5"><GitFork size={12} /> Next.js on Vercel</span>
                  <span className="inline-flex items-center gap-1.5"><LockKeyhole size={12} /> Optional Turso checkpoints</span>
                </div>
              </div>
            </div>
          </Card>
        </Reveal>
      </section>

      {/* --------------------------------------------------------- CTA */}
      <section className="landing-wrap pb-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-[linear-gradient(180deg,#ffffff_0%,#ecfdf5_130%)] px-7 py-14 text-center shadow-sm sm:px-12">
            <div className="pointer-events-none absolute inset-0 rule-grid opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" aria-hidden />
            <div className="relative mx-auto max-w-[680px]">
              <div className="flex justify-center"><BrandMark size={46} /></div>
              <h2 className="font-display mt-6 text-[36px] font-semibold leading-[1.06] tracking-[-0.03em] text-zinc-950 sm:text-[48px]">
                Try the claim that breaks a <em className="not-italic text-emerald-600">legacy script.</em>
              </h2>
              <p className="mx-auto mt-4 max-w-[540px] text-[14.5px] leading-relaxed text-zinc-600">
                Open the workspace, pick a witness claim, and step through the rule trace, the open decision, and the state amendment that changes the payout. Then move a lever and watch all 120 claims re-price instantly.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link href="/workspace" className={buttonVariants({ variant: "emerald", size: "lg" })}>
                  Open the live workspace <ArrowRight size={16} />
                </Link>
                <Link href="/workspace/impact" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                  <Sparkles size={16} /> Open Impact Studio
                </Link>
              </div>
              <p className="mt-6 text-[11.5px] text-zinc-500">
                Harbor Renters 2026 is a synthetic product written for this build. Rider demonstrates implementation fidelity — it is not legal advice.
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* -------------------------------------------------------- Footer */}
      <footer className="border-t border-zinc-200 bg-white">
        <div className="landing-wrap flex flex-col gap-8 py-12 md:flex-row md:items-start md:justify-between">
          <div className="max-w-[330px]">
            <BrandLockup />
            <p className="mt-4 text-[12px] leading-relaxed text-zinc-500">
              Policy compiler with proof. Built for the {SITE.hackathon}, December 2026. Original work; synthetic Harbor wording authored for this project.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-12 gap-y-7 text-[12.5px] sm:grid-cols-3">
            <div>
              <p className="eyebrow mb-3">Product</p>
              <ul className="space-y-2 font-medium text-zinc-600">
                <li><Link href="/workspace" className="transition-colors hover:text-zinc-950">Workspace</Link></li>
                <li><Link href="/workspace/simulator" className="transition-colors hover:text-zinc-950">Claims simulator</Link></li>
                <li><Link href="/workspace/impact" className="transition-colors hover:text-zinc-950">Impact studio</Link></li>
                <li><Link href="/workspace/certificate" className="transition-colors hover:text-zinc-950">Certificate</Link></li>
              </ul>
            </div>
            <div>
              <p className="eyebrow mb-3">Proof</p>
              <ul className="space-y-2 font-medium text-zinc-600">
                <li><Link href="/workspace/counterexamples" className="transition-colors hover:text-zinc-950">Counterexamples</Link></li>
                <li><Link href="/workspace/compile" className="transition-colors hover:text-zinc-950">Compile run</Link></li>
                <li><Link href="/workspace/decisions" className="transition-colors hover:text-zinc-950">Decision register</Link></li>
                <li><a href="/api/health" className="transition-colors hover:text-zinc-950">Health endpoint</a></li>
              </ul>
            </div>
            <div>
              <p className="eyebrow mb-3">Code &amp; docs</p>
              <ul className="space-y-2 font-medium text-zinc-600">
                <li><a href={SITE.github} target="_blank" rel="noreferrer" className={cn("inline-flex items-center gap-1 transition-colors hover:text-zinc-950")}>GitHub <ArrowUpRight size={12} /></a></li>
                <li><a href={`${SITE.github}/blob/main/docs/ARCHITECTURE.md`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 transition-colors hover:text-zinc-950">Architecture <ArrowUpRight size={12} /></a></li>
                <li><a href={`${SITE.github}#getting-started`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 transition-colors hover:text-zinc-950">Setup <ArrowUpRight size={12} /></a></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="landing-wrap flex flex-col gap-2 border-t border-zinc-200 py-5 text-[11px] text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Rider. Synthetic data only. Not an insurance product, not legal advice.</span>
          <span className="font-mono">v0.1 · {POLICY_DOCUMENTS.length} forms · {ALL_SECTIONS.length} sections · {operative} operative</span>
        </div>
      </footer>
    </div>
  );
}
