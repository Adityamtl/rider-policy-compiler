import { ShieldCheck } from "lucide-react";

export function BrandMark({ size = 34 }: { size?: number; tone?: "light" | "dark" }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-[9px] bg-zinc-900 text-white shadow-sm"
      style={{ width: size, height: size }}
      aria-hidden
    >
      <ShieldCheck size={Math.round(size * 0.56)} strokeWidth={2.2} />
    </span>
  );
}

export function BrandLockup({ compact = false }: { tone?: "light" | "dark"; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <BrandMark size={compact ? 30 : 34} />
      <span className="leading-none">
        <span
          className="font-display block font-semibold tracking-[-0.02em] text-zinc-950"
          style={{ fontSize: compact ? 20 : 23 }}
        >
          Rider
        </span>
        {!compact && (
          <span className="mt-1 block text-[8.5px] font-semibold uppercase tracking-[0.22em] text-zinc-500">
            Policy compiler
          </span>
        )}
      </span>
    </span>
  );
}
