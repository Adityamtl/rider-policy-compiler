export function usd(cents: number, opts: { cents?: boolean } = {}): string {
  const dollars = cents / 100;
  const showCents = opts.cents ?? !Number.isInteger(dollars);
  return dollars.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: showCents ? 2 : 0,
    maximumFractionDigits: showCents ? 2 : 0,
  });
}

export function usdCompact(cents: number): string {
  const d = Math.round(cents / 100);
  if (Math.abs(d) >= 1000) return `$${(d / 1000).toFixed(d % 1000 === 0 ? 0 : 1)}k`;
  return `$${d.toLocaleString("en-US")}`;
}

export function pct(n: number, digits = 0): string {
  return `${(n * 100).toFixed(digits)}%`;
}
