import { describe, expect, it } from 'vitest';

import { validateRecurringExpenseTemplate } from '../validation';

const valid = {
  name: 'Rent',
  amount: '1500.00',
  recurrenceInterval: 'MONTHLY' as const,
  paydayDayOfMonth: 1,
  startDate: '2026-01-01',
  endDate: null,
};

describe('validateRecurringExpenseTemplate', () => {
  it('accepts a complete monthly template', () => {
    expect(validateRecurringExpenseTemplate(valid)).toEqual({});
  });

  it('requires a non-blank name', () => {
    expect(validateRecurringExpenseTemplate({ ...valid, name: '   ' }).name).toBe(
      'Name is required.',
    );
  });

  it.each(['', '   ', '0', '-5', 'abc', 'Infinity'])('rejects invalid amount %j', (amount) => {
    expect(validateRecurringExpenseTemplate({ ...valid, amount }).amount).toBe(
      'Enter an amount greater than 0.',
    );
  });

  it('requires a start date', () => {
    expect(validateRecurringExpenseTemplate({ ...valid, startDate: '' }).startDate).toBe(
      'Start date is required.',
    );
  });

  it.each([null, 0, 32, 1.5])('rejects monthly payday %j', (paydayDayOfMonth) => {
    expect(
      validateRecurringExpenseTemplate({
        ...valid,
        paydayDayOfMonth,
        recurrenceInterval: 'MONTHLY',
      }).paydayDayOfMonth,
    ).toBe('Enter a day between 1 and 31.');
  });

  it('allows 1 and 31 as monthly paydays', () => {
    expect(
      validateRecurringExpenseTemplate({
        ...valid,
        paydayDayOfMonth: 1,
        recurrenceInterval: 'MONTHLY',
      }).paydayDayOfMonth,
    ).toBeUndefined();
    expect(
      validateRecurringExpenseTemplate({
        ...valid,
        paydayDayOfMonth: 31,
        recurrenceInterval: 'MONTHLY',
      }).paydayDayOfMonth,
    ).toBeUndefined();
  });

  it('ignores payday for non-monthly schedules', () => {
    expect(
      validateRecurringExpenseTemplate({
        ...valid,
        paydayDayOfMonth: null,
        recurrenceInterval: 'WEEKLY',
      }).paydayDayOfMonth,
    ).toBeUndefined();
  });

  it('rejects an end date before the start date', () => {
    expect(validateRecurringExpenseTemplate({ ...valid, endDate: '2025-12-31' }).endDate).toBe(
      'End date must be on or after start date.',
    );
  });
});
