import { describe, expect, it } from 'vitest';

import { formatDate, formatMonthYear, formatTimestampDate, toISODate, todayISO } from '../dates';

describe('dates', () => {
  it('formats a local calendar date without a UTC shift', () => {
    const localLateEvening = new Date(2026, 0, 2, 23, 30);
    expect(toISODate(localLateEvening)).toBe('2026-01-02');
    expect(todayISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('uses the calendar date from API date timestamps', () => {
    expect(toISODate('2026-09-15T00:00:00Z')).toBe('2026-09-15');
    expect(formatDate('2026-09-15T00:00:00Z')).toBe('Sep 15, 2026');
  });

  it('formats date-only strings for display', () => {
    expect(formatDate('2026-09-15')).toBe('Sep 15, 2026');
  });

  it('rejects invalid calendar dates and returns the original string', () => {
    expect(toISODate('2026-02-31')).toBe('');
    expect(formatDate('not-a-date')).toBe('not-a-date');
  });

  it('formats month and year labels', () => {
    expect(formatMonthYear('2026-09-15')).toBe('September 2026');
    expect(formatMonthYear('not-a-date')).toBe('not-a-date');
  });

  it('formats instant timestamps in local time', () => {
    const timestamp = new Date(2026, 8, 15, 12, 0).toISOString();
    expect(formatTimestampDate(timestamp)).toBe('Sep 15, 2026');
  });
});
