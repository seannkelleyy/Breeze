import type { ScheduleType } from '@/features/recurring/hooks/recurringTemplateServices';

export interface RecurringExpenseFormValues {
  name: string;
  amount: string;
  recurrenceInterval: ScheduleType;
  paydayDayOfMonth?: number | null;
  startDate: string;
  endDate?: string | null;
}

export interface RecurringExpenseTemplateErrors {
  name?: string;
  amount?: string;
  paydayDayOfMonth?: string;
  startDate?: string;
  endDate?: string;
}

export function validateRecurringExpenseTemplate(
  template: RecurringExpenseFormValues,
): RecurringExpenseTemplateErrors {
  const errors: RecurringExpenseTemplateErrors = {};

  if (!template.name.trim()) {
    errors.name = 'Name is required.';
  }

  const amount = Number(template.amount);
  if (template.amount.trim() === '' || !Number.isFinite(amount) || amount <= 0) {
    errors.amount = 'Enter an amount greater than 0.';
  }

  if (!template.startDate) {
    errors.startDate = 'Start date is required.';
  }

  if (template.recurrenceInterval === 'MONTHLY') {
    const day = template.paydayDayOfMonth;
    if (day == null || !Number.isInteger(day) || day < 1 || day > 31) {
      errors.paydayDayOfMonth = 'Enter a day between 1 and 31.';
    }
  }

  if (template.startDate && template.endDate && template.endDate < template.startDate) {
    errors.endDate = 'End date must be on or after start date.';
  }

  return errors;
}
