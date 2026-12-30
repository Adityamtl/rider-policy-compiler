import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  children,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0 max-w-[820px]">
        {eyebrow && <p className="eyebrow mb-2.5">{eyebrow}</p>}
        <h1 className="page-title">{title}</h1>
        {description && <div className="mt-3 max-w-[720px] text-[13.5px] leading-relaxed text-[var(--muted)]">{description}</div>}
        {children}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function StatCard({
  label,
  value,
  sub,
  tone = "neutral",
  icon,
  href,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: "neutral" | "amber" | "green" | "red";
  icon?: ReactNode;
  href?: string;
}) {
  const border = {
    neutral: "border-[var(--line)]",
    amber: "border-[var(--gold-line)]",
    green: "border-[var(--mint-line)]",
    red: "border-[var(--red-line)]",
  }[tone];
  const strip = {
    neutral: "bg-[var(--line-strong)]",
    amber: "bg-[var(--gold-2)]",
    green: "bg-[var(--green-2)]",
    red: "bg-[#c56b5a]",
  }[tone];
  const inner = (
    <div className={`relative h-full overflow-hidden rounded-2xl border ${border} bg-[var(--card)] p-4 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop)] sm:p-5`}>
      <span className={`absolute inset-y-0 left-0 w-[3px] ${strip}`} aria-hidden />
      <div className="flex items-start justify-between gap-3">
        <p className="text-[10.5px] font-extrabold uppercase tracking-[0.13em] text-[var(--muted)]">{label}</p>
        {icon && <span className="text-[var(--faint)]">{icon}</span>}
      </div>
      <p className="font-display mt-2.5 text-[34px] font-medium leading-none tracking-[-0.03em] text-[var(--ink)] tnum sm:text-[38px]">{value}</p>
      {sub && <p className="mt-2 text-[11.5px] leading-snug text-[var(--muted)]">{sub}</p>}
    </div>
  );
  return href ? (
    <a href={href} className="block h-full">
      {inner}
    </a>
  ) : (
    inner
  );
}

export function CardHead({
  title,
  sub,
  right,
}: {
  title: ReactNode;
  sub?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-[var(--line)] px-5 py-4">
      <div className="min-w-0 flex-1">
        <h2 className="card-title text-[var(--ink)]">{title}</h2>
        {sub && <p className="mt-0.5 text-[12px] leading-snug text-[var(--muted)]">{sub}</p>}
      </div>
      {right ? <div className="shrink-0">{right}</div> : null}
    </div>
  );
}
