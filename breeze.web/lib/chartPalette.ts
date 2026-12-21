/**
 * The shared chart palette from `app/globals.css` (`--chart-1` … `--chart-11`).
 * Keep chart colors flowing through these variables instead of hardcoded values
 * so light and dark themes stay in sync.
 */
export const CHART_PALETTE = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--chart-6)',
  'var(--chart-7)',
  'var(--chart-8)',
  'var(--chart-9)',
  'var(--chart-10)',
  'var(--chart-11)',
] as const;

/** Stable palette color for the nth series/row. */
export const chartColorAt = (index: number): string => {
  const normalized =
    ((Math.trunc(index) % CHART_PALETTE.length) + CHART_PALETTE.length) % CHART_PALETTE.length;
  return CHART_PALETTE[normalized];
};
