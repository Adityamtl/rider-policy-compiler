export default function WorkspaceLoading() {
  return (
    <div className="page-wrap" role="status" aria-live="polite" aria-label="Loading workspace view">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="w-full max-w-xl space-y-3">
          <div className="animate-pulse rounded-md bg-[var(--paper-deep)] h-3 w-36" />
          <div className="animate-pulse rounded-md bg-[var(--paper-deep)] h-9 w-[min(100%,28rem)]" />
          <div className="animate-pulse rounded-md bg-[var(--paper-deep)] h-3 w-full" />
          <div className="animate-pulse rounded-md bg-[var(--paper-deep)] h-3 w-4/5" />
        </div>
        <div className="animate-pulse rounded-md bg-[var(--paper-deep)] hidden h-9 w-36 sm:block" />
      </div>
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card-flat space-y-3 p-4">
            <div className="animate-pulse rounded-md bg-[var(--paper-deep)] h-2.5 w-24" />
            <div className="animate-pulse rounded-md bg-[var(--paper-deep)] h-8 w-20" />
            <div className="animate-pulse rounded-md bg-[var(--paper-deep)] h-2.5 w-32" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.35fr_.9fr]">
        <div className="card-flat space-y-4 p-5">
          <div className="animate-pulse rounded-md bg-[var(--paper-deep)] h-4 w-44" />
          <div className="animate-pulse rounded-md bg-[var(--paper-deep)] h-3 w-full" />
          <div className="animate-pulse rounded-md bg-[var(--paper-deep)] h-3 w-11/12" />
          <div className="animate-pulse rounded-md bg-[var(--paper-deep)] h-28 w-full" />
          <div className="animate-pulse rounded-md bg-[var(--paper-deep)] h-3 w-2/3" />
        </div>
        <div className="card-flat space-y-4 p-5">
          <div className="animate-pulse rounded-md bg-[var(--paper-deep)] h-4 w-36" />
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center justify-between gap-3">
              <div className="animate-pulse rounded-md bg-[var(--paper-deep)] h-3 w-32" />
              <div className="animate-pulse rounded-md bg-[var(--paper-deep)] h-3 w-10" />
            </div>
          ))}
        </div>
      </div>
      <span className="sr-only">Loading workspace view…</span>
    </div>
  );
}
