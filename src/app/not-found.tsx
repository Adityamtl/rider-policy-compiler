import Link from "next/link";
import { ArrowLeft, ArrowRight, FileQuestion, PlayCircle, ShieldCheck } from "lucide-react";
import { BrandLockup } from "@/components/Brand";

const SUGGESTIONS = [
  { href: "/workspace", label: "Workspace overview", detail: "Proof at a glance, gates and open decisions" },
  { href: "/workspace/simulator", label: "Claims simulator", detail: "Change facts and watch the kernel answer" },
  { href: "/workspace/certificate", label: "Implementation certificate", detail: "Digest, decisions and scope" },
];

export default function NotFound() {
  return (
    <main className="paper-noise flex min-h-screen flex-col px-5 py-6 sm:px-8">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link href="/" aria-label="Rider home">
          <BrandLockup />
        </Link>
        <Link href="/workspace" className="btn btn-ghost btn-sm">
          Open workspace <ArrowRight size={13} />
        </Link>
      </header>

      <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center py-14 text-center">
        <div className="card-flat relative w-full max-w-3xl overflow-hidden px-6 py-10 sm:px-12 sm:py-14">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-1"
            style={{ background: "linear-gradient(90deg, var(--green), var(--gold-2), var(--red))" }}
          />
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--gold-bg)] text-[var(--gold)] ring-1 ring-[var(--gold-line)]">
            <FileQuestion size={26} strokeWidth={1.8} />
          </div>
          <p className="mt-5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[var(--gold)]">404 · Route not in the wording</p>
          <h1 className="font-display mx-auto mt-3 max-w-2xl text-[42px] font-medium leading-[1.04] tracking-[-0.035em] text-[var(--ink)] sm:text-[56px]">
            This clause isn&apos;t in the policy.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-[var(--ink-2)]">
            The page you asked for doesn&apos;t exist — and unlike a legacy script, Rider won&apos;t quietly invent an answer. Pick a real
            route below, or head back to the workspace.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/" className="btn btn-primary">
              <ArrowLeft size={15} /> Back to landing
            </Link>
            <Link href="/workspace" className="btn btn-secondary">
              <ShieldCheck size={15} /> Open the live workspace
            </Link>
            <Link href="/workspace/simulator?preset=ca-two-story" className="btn btn-ghost">
              <PlayCircle size={15} /> Try a claim
            </Link>
          </div>

          <div className="mt-10 grid gap-2 border-t border-[var(--line)] pt-6 text-left sm:grid-cols-3">
            {SUGGESTIONS.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                className="group rounded-xl border border-[var(--line)] bg-[var(--card-2)] px-4 py-3 transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--card)]"
              >
                <span className="flex items-center justify-between gap-2 text-[12.5px] font-extrabold text-[var(--ink)]">
                  {s.label}
                  <ArrowRight size={13} className="text-[var(--muted)] transition-transform group-hover:translate-x-0.5" />
                </span>
                <span className="mt-1 block text-[11.5px] leading-snug text-[var(--muted)]">{s.detail}</span>
              </Link>
            ))}
          </div>
        </div>
        <p className="mt-6 max-w-xl text-[11.5px] leading-relaxed text-[var(--muted)]">
          Harbor Renters 2026 is a synthetic demo policy. Rider certifies implementation fidelity to that wording; it is not an insurance
          product or legal advice.
        </p>
      </section>
    </main>
  );
}
