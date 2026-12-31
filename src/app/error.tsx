"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, RotateCcw } from "lucide-react";

export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Rider route error", error);
  }, [error]);

  return (
    <main className="paper-noise flex min-h-screen items-center justify-center px-5 py-12">
      <div className="card-flat relative w-full max-w-xl overflow-hidden px-6 py-9 sm:px-10">
        <div className="absolute inset-x-0 top-0 h-1 bg-[var(--red)]" />
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--red-bg)] text-[var(--red)] ring-1 ring-[var(--red-line)]">
          <AlertTriangle size={22} strokeWidth={1.9} />
        </div>
        <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[var(--red)]">Verification halted · client error</p>
        <h1 className="font-display mt-2 text-[36px] font-medium leading-[1.06] tracking-[-0.03em] text-[var(--ink)]">
          This view stopped before it could finish.
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-[var(--ink-2)]">
          Something went wrong while rendering this view. Your recorded decisions stay in this browser&apos;s local storage and are not
          lost. Retry the view, or return to the workspace overview.
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-[11px] text-[var(--muted)]">
            Error digest: <span className="font-bold text-[var(--ink-2)]">{error.digest}</span>
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={reset} className="btn btn-primary">
            <RotateCcw size={15} /> Try again
          </button>
          <Link href="/workspace" className="btn btn-secondary">
            <ArrowLeft size={15} /> Workspace overview
          </Link>
          <Link href="/" className="btn btn-ghost">
            Landing page
          </Link>
        </div>
        <p className="mt-6 border-t border-[var(--line)] pt-4 text-[11px] leading-relaxed text-[var(--muted)]">
          Claim evaluation is deterministic and runs locally, so a recoverable UI error never changes a payout. If the issue repeats, reset
          the demo from the sidebar or open the page in a fresh browser profile.
        </p>
      </div>
    </main>
  );
}
