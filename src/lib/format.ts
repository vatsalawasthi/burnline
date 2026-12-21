export function formatUsd(amount: number, decimals?: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const digits =
    decimals !== undefined ? decimals : safe >= 1000 ? 0 : safe >= 100 ? 0 : 2;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(safe);
}

export function formatCompactUsd(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (safe >= 1_000_000) return `$${(safe / 1_000_000).toFixed(1)}M`;
  if (safe >= 10_000) return `$${(safe / 1_000).toFixed(1)}k`;
  return formatUsd(safe, safe >= 100 ? 0 : 2);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

export function formatCompactNumber(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1)}k`;
  return String(Math.round(value));
}

export function formatPct(value: number): string {
  const clamped = Math.max(0, Math.min(100, value));
  return `${clamped >= 10 ? Math.round(clamped) : clamped.toFixed(1)}%`;
}
