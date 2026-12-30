import { ShieldCheck } from "lucide-react";

export function BrandMark({ size = 34, tone = "light" }: { size?: number; tone?: "light" | "dark" }) {
  const bg = tone === "light" ? "#F7F3E9" : "#1E6B52";
  const fg = tone === "light" ? "#0E2A21" : "#F7F3E9";
  return (
    <span
      className="inline-flex items-center justify-center rounded-[10px] shrink-0"
      style={{ width: size, height: size, background: bg, color: fg, boxShadow: "inset 0 0 0 1px rgba(14,42,33,.08)" }}
      aria-hidden
    >
      <ShieldCheck size={Math.round(size * 0.58)} strokeWidth={2.2} />
    </span>
  );
}

export function BrandLockup({ tone = "dark", compact = false }: { tone?: "light" | "dark"; compact?: boolean }) {
  const text = tone === "light" ? "#F7F3E9" : "#0E2A21";
  const sub = tone === "light" ? "rgba(247,243,233,.52)" : "#6B766E";
  return (
    <span className="inline-flex items-center gap-2.5">
      <BrandMark size={compact ? 30 : 34} tone={tone} />
      <span className="leading-none">
        <span className="block font-display font-semibold tracking-[-0.02em]" style={{ color: text, fontSize: compact ? 20 : 23 }}>
          Rider
        </span>
        {!compact && (
          <span className="block mt-0.5 text-[8.5px] font-extrabold tracking-[0.2em] uppercase" style={{ color: sub }}>
            Policy compiler
          </span>
        )}
      </span>
    </span>
  );
}
