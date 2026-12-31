import { ShieldCheck } from "lucide-react";

export function BrandMark({ size = 34 }: { size?: number; tone?: "light" | "dark" }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-emerald-300 via-emerald-400 to-cyan-400 text-[#03130f] shadow-[0_10px_28px_-12px_rgba(52,211,153,.85),inset_0_1px_0_rgba(255,255,255,.55)]"
      style={{ width: size, height: size }}
      aria-hidden
    >
      <ShieldCheck size={Math.round(size * 0.58)} strokeWidth={2.3} />
    </span>
  );
}

export function BrandLockup({ compact = false }: { tone?: "light" | "dark"; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <BrandMark size={compact ? 30 : 34} />
      <span className="leading-none">
        <span
          className="font-display block font-semibold tracking-[-0.03em] text-white"
          style={{ fontSize: compact ? 20 : 23 }}
        >
          Rider
        </span>
        {!compact && (
          <span className="mt-0.5 block text-[8.5px] font-bold uppercase tracking-[0.22em] text-slate-400">
            Policy compiler
          </span>
        )}
      </span>
    </span>
  );
}
