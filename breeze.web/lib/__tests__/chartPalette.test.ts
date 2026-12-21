import { describe, expect, it } from 'vitest';
import { CHART_PALETTE, chartColorAt } from '../chartPalette';

describe('chartPalette', () => {
  it('cycles through the shared chart palette', () => {
    expect(chartColorAt(0)).toBe(CHART_PALETTE[0]);
    expect(chartColorAt(CHART_PALETTE.length)).toBe(CHART_PALETTE[0]);
    expect(chartColorAt(CHART_PALETTE.length + 2)).toBe(CHART_PALETTE[2]);
  });

  it('wraps negative indexes instead of returning undefined', () => {
    expect(chartColorAt(-1)).toBe(CHART_PALETTE[CHART_PALETTE.length - 1]);
  });
});
