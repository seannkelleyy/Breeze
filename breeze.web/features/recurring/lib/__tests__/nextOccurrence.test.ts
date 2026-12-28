import { describe, expect, it } from 'vitest';

import { getNextOccurrence, type RecurringScheduleFields } from '../nextOccurrence';

const schedule = (
  overrides: Partial<RecurringScheduleFields> &
    Pick<RecurringScheduleFields, 'startDate' | 'recurrenceInterval'>,
): RecurringScheduleFields => ({
  paydayDayOfMonth: 1,
  ...overrides,
});

describe('getNextOccurrence', () => {
  it('steps weekly from the start date and honors a future start date', () => {
    const weekly = schedule({ startDate: '2026-01-05', recurrenceInterval: 'WEEKLY' });
    expect(getNextOccurrence(weekly, '2026-01-12')).toBe('2026-01-12');
    expect(getNextOccurrence(weekly, '2026-01-13')).toBe('2026-01-19');
    expect(
      getNextOccurrence(
        schedule({ startDate: '2026-02-01', recurrenceInterval: 'WEEKLY' }),
        '2026-01-15',
      ),
    ).toBe('2026-02-01');
  });

  it('keeps biweekly parity from the start date', () => {
    const biweekly = schedule({
      startDate: '2026-01-05',
      recurrenceInterval: 'BIWEEKLY',
      paydayDayOfMonth: null,
    });
    expect(getNextOccurrence(biweekly, '2026-01-12')).toBe('2026-01-19');
    expect(getNextOccurrence(biweekly, '2026-01-19')).toBe('2026-01-19');
    expect(getNextOccurrence(biweekly, '2026-01-20')).toBe('2026-02-02');
    expect(
      getNextOccurrence(
        schedule({
          startDate: '2026-03-01',
          recurrenceInterval: 'BIWEEKLY',
          paydayDayOfMonth: null,
        }),
        '2026-02-01',
      ),
    ).toBe('2026-03-01');
  });

  it('uses the payday day of month and never returns a date before startDate', () => {
    const monthly = schedule({
      startDate: '2026-01-20',
      recurrenceInterval: 'MONTHLY',
      paydayDayOfMonth: 15,
    });
    expect(getNextOccurrence(monthly, '2026-01-10')).toBe('2026-02-15');
    expect(getNextOccurrence(monthly, '2026-02-10')).toBe('2026-02-15');

    const future = schedule({
      startDate: '2026-06-10',
      recurrenceInterval: 'MONTHLY',
      paydayDayOfMonth: 15,
    });
    expect(getNextOccurrence(future, '2026-01-01')).toBe('2026-06-15');
  });

  it('skips months without the requested day', () => {
    const monthly31 = schedule({
      startDate: '2026-01-01',
      recurrenceInterval: 'MONTHLY',
      paydayDayOfMonth: 31,
    });
    expect(getNextOccurrence(monthly31, '2026-04-01')).toBe('2026-05-31');
  });

  it('uses day 1 of calendar-quarter months, matching the API', () => {
    const quarterly = schedule({
      startDate: '2026-04-01',
      recurrenceInterval: 'QUARTERLY',
      paydayDayOfMonth: 15,
    });
    expect(getNextOccurrence(quarterly, '2026-04-10')).toBe('2026-07-01');
    expect(getNextOccurrence(quarterly, '2026-06-20')).toBe('2026-07-01');

    const ongoing = schedule({
      startDate: '2026-01-01',
      recurrenceInterval: 'QUARTERLY',
    });
    expect(getNextOccurrence(ongoing, '2026-04-10')).toBe('2026-07-01');
  });

  it('uses the calendar date from API timestamps without a UTC shift', () => {
    const monthly = schedule({
      startDate: '2026-01-15T00:00:00Z',
      recurrenceInterval: 'MONTHLY',
      paydayDayOfMonth: 15,
    });
    expect(getNextOccurrence(monthly, '2026-04-01')).toBe('2026-04-15');
  });

  it('steps yearly from the start month and day', () => {
    const yearly = schedule({
      startDate: '2020-06-15',
      recurrenceInterval: 'YEARLY',
    });
    expect(getNextOccurrence(yearly, '2026-01-01')).toBe('2026-06-15');
    expect(getNextOccurrence(yearly, '2026-07-01')).toBe('2027-06-15');
  });

  it('honors the end date, including the final occurrence', () => {
    const monthly = schedule({
      startDate: '2026-01-15',
      recurrenceInterval: 'MONTHLY',
      paydayDayOfMonth: 15,
      endDate: '2026-03-15',
    });
    expect(getNextOccurrence(monthly, '2026-03-01')).toBe('2026-03-15');
    expect(getNextOccurrence(monthly, '2026-03-16')).toBeNull();

    const weekly = schedule({
      startDate: '2026-01-01',
      recurrenceInterval: 'WEEKLY',
      endDate: '2026-01-10',
    });
    expect(getNextOccurrence(weekly, '2026-01-08')).toBe('2026-01-08');
    expect(getNextOccurrence(weekly, '2026-01-09')).toBeNull();
  });

  it('handles one-time schedules', () => {
    const once = schedule({ startDate: '2026-05-01', recurrenceInterval: 'NONE' });
    expect(getNextOccurrence(once, '2026-04-01')).toBe('2026-05-01');
    expect(getNextOccurrence(once, '2026-05-02')).toBeNull();
  });
});
