import type { Dayjs } from 'dayjs';

import { ISO_DATE_FORMAT, parseLocalDate } from '@/lib/dates';
import type { ScheduleType } from '@/features/recurring/hooks/recurringTemplateServices';

export interface RecurringScheduleFields {
  startDate: string;
  endDate?: string | null;
  recurrenceInterval: ScheduleType;
  paydayDayOfMonth?: number | null;
}

function toLocalDay(value: string | Date): Dayjs | null {
  return parseLocalDate(value);
}

function normalizePayday(day: number | null | undefined): number {
  if (!day || day < 1) return 1;
  return Math.min(31, Math.floor(day));
}

/** First occurrence on or after `from` for a schedule repeating every N days. */
function nextDaysOccurrence(start: Dayjs, intervalDays: number, from: Dayjs): Dayjs {
  let candidate = start;
  while (candidate.isBefore(from, 'day')) {
    candidate = candidate.add(intervalDays, 'day');
  }
  return candidate;
}

/** First occurrence on or after `from` for a monthly payday schedule. */
function nextMonthlyOccurrence(start: Dayjs, from: Dayjs, day: number): Dayjs | null {
  let month = start.startOf('month');
  const fromMonth = from.startOf('month');
  if (fromMonth.isAfter(month)) month = fromMonth;

  // Every valid day (1–31) occurs within two consecutive calendar months.
  for (let i = 0; i < 24; i += 1) {
    if (day <= month.daysInMonth()) {
      const candidate = month.date(day).startOf('day');
      if (!candidate.isBefore(start, 'day') && !candidate.isBefore(from, 'day')) {
        return candidate;
      }
    }
    month = month.add(1, 'month');
  }
  return null;
}

/**
 * First occurrence on or after `from` for a calendar-quarter schedule.
 * Matches the API: quarterly templates always land on day 1 of Jan/Apr/Jul/Oct.
 */
function nextQuarterlyOccurrence(start: Dayjs, from: Dayjs): Dayjs | null {
  let month = start.startOf('month');
  const fromMonth = from.startOf('month');
  if (fromMonth.isAfter(month)) month = fromMonth;

  for (let i = 0; i < 120; i += 1) {
    if (month.month() % 3 === 0) {
      const candidate = month.startOf('month');
      if (!candidate.isBefore(start, 'day') && !candidate.isBefore(from, 'day')) {
        return candidate;
      }
    }
    month = month.add(1, 'month');
  }
  return null;
}

/** First occurrence on or after `from` for a yearly schedule anchored to startDate. */
function nextYearlyOccurrence(start: Dayjs, from: Dayjs): Dayjs {
  const year = Math.max(start.year(), from.year());
  let candidate = start.year(year);
  if (candidate.isBefore(from, 'day')) candidate = start.year(year + 1);
  return candidate;
}

/**
 * Next date a recurring expense will occur on or after `from`, as YYYY-MM-DD.
 * Steps from the template's startDate, respects endDate, and returns null when
 * the schedule has ended.
 */
export function getNextOccurrence(
  template: RecurringScheduleFields,
  from: string | Date = new Date(),
): string | null {
  const start = toLocalDay(template.startDate);
  const fromDay = toLocalDay(from);
  if (!start || !fromDay) return null;

  const end = template.endDate ? toLocalDay(template.endDate) : null;
  if (end && end.isBefore(fromDay, 'day')) return null;

  const payday = normalizePayday(template.paydayDayOfMonth);
  let candidate: Dayjs | null;

  switch (template.recurrenceInterval) {
    case 'WEEKLY':
      candidate = nextDaysOccurrence(start, 7, fromDay);
      break;
    case 'BIWEEKLY':
      candidate = nextDaysOccurrence(start, 14, fromDay);
      break;
    case 'MONTHLY':
      candidate = nextMonthlyOccurrence(start, fromDay, payday);
      break;
    case 'QUARTERLY':
      candidate = nextQuarterlyOccurrence(start, fromDay);
      break;
    case 'YEARLY':
      candidate = nextYearlyOccurrence(start, fromDay);
      break;
    default:
      candidate = start.isBefore(fromDay, 'day') ? null : start;
  }

  if (!candidate || candidate.isBefore(start, 'day')) return null;
  if (end && candidate.isAfter(end, 'day')) return null;
  return candidate.format(ISO_DATE_FORMAT);
}
